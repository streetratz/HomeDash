import { createContext, useContext, useRef, useState, type ReactNode } from 'react';
import { useMatch } from 'react-router-dom';
import { useOverlayParam } from '../../lib/useOverlayParam.js';
import { addCollectionDays } from '../../lib/collectionDates.js';
import { toLocalDateKey } from '../../lib/calendarDates.js';
import { useMutation, useQueries, useQueryClient } from '@tanstack/react-query';
import { Plus, Video } from 'lucide-react';
import { toast } from 'sonner';
import { ApiRequestError, apiClient } from '../../lib/apiClient.js';
import { generateUUID } from '../../lib/uuid.js';
import type { CalendarEvent, CalendarSource } from '../../state/calendarHooks.js';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog.js';

function webLink(value: string) {
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

function invitationLines(value?: string | null) {
  return (value ?? '')
    .replace(/&nbsp;|&#160;|&#xa0;|\u00a0/gi, ' ')
    .replace(/&amp;/gi, '&')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^[_─-]{5,}$/.test(line));
}

function linkedText(line: string) {
  return line.split(/(https?:\/\/[^\s<>"']+)/gi).map((part, index) => {
    const destination = part
      .replace(/[.,;!?]+$/, '')
      .replace(/\)$/, (end) => (part.includes('(') ? end : ''));
    const url = webLink(destination);
    if (!url) return part;
    return (
      <span key={index}>
        <a
          href={url.href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-primary underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {destination}
        </a>
        {part.slice(destination.length)}
      </span>
    );
  });
}

function Invitation({ event, name }: { event: CalendarEvent; name?: string | undefined }) {
  const lines = invitationLines(event.description);
  const location = invitationLines(event.location).join(' ');
  const join = [location, ...lines]
    .flatMap((line) => line.match(/https:\/\/[^\s<>"']+/gi) ?? [])
    .find((link) => {
      const url = webLink(link);
      return (
        url &&
        ['teams.microsoft.com', 'teams.live.com'].includes(url.hostname) &&
        /^\/(meet|l\/meetup-join)\//i.test(url.pathname)
      );
    });
  const notes = lines
    .map((line) => (join ? line.replaceAll(join, '').trim() : line))
    .filter(
      (line) =>
        line &&
        (!join || !/^(join:?|join (the )?meeting( now)?|microsoft teams meeting)$/i.test(line)),
    );
  return (
    <>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        {name && (
          <>
            <dt className="text-muted-foreground">Calendar</dt>
            <dd>{name}</dd>
          </>
        )}
        {location && location !== join && (
          <>
            <dt className="text-muted-foreground">Location</dt>
            <dd>{linkedText(location)}</dd>
          </>
        )}
      </dl>
      {join && (
        <Button asChild className="min-h-11">
          <a href={join} target="_blank" rel="noopener noreferrer">
            <Video aria-hidden />
            Join Teams meeting
          </a>
        </Button>
      )}
      {notes.length > 0 && (
        <section className="min-w-0 space-y-1.5 border-t pt-3 text-sm leading-relaxed">
          <h3 className="font-semibold">Details</h3>
          {notes.map((line, index) => (
            <p key={index}>{linkedText(line)}</p>
          ))}
        </section>
      )}
    </>
  );
}

type Draft = Pick<
  CalendarEvent,
  'title' | 'description' | 'location' | 'startAt' | 'endAt' | 'isAllDay' | 'recurring'
> & { version: string };
type Selection =
  | { date: string }
  | { event: CalendarEvent; name?: string | undefined }
  | { collection: string; day: string };
const Actions = createContext<{
  open: (selection: Selection) => void;
  canAdd: boolean;
  needsConsent: boolean;
} | null>(null);

export function EventDetails(props: { event: CalendarEvent; name?: string | undefined }) {
  const actions = useContext(Actions);
  if (!actions) return null;
  return (
    <button
      type="button"
      aria-label={`Open event: ${props.event.title}`}
      className="absolute inset-0 min-h-11 rounded-[inherit] transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      onClick={() => actions.open(props)}
    />
  );
}

export function AddCalendarEvent({ date }: { date: string }) {
  const actions = useContext(Actions);
  if (actions?.needsConsent)
    return (
      <p className="text-xs text-muted-foreground">
        Reconnect Microsoft under Accounts in Settings to change events.
      </p>
    );
  if (!actions?.canAdd) return null;
  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-11 w-11 shrink-0"
      title="Add event"
      aria-label="Add event"
      onClick={() => actions.open({ date })}
    >
      <Plus aria-hidden />
    </Button>
  );
}

export function CollectionDetails({ collection, day }: { collection: string; day: string }) {
  const actions = useContext(Actions);
  if (!actions) return null;
  return (
    <button
      type="button"
      aria-label={`Open event: ${collection}`}
      className="absolute inset-0 rounded-[inherit] hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      onClick={() => actions.open({ collection, day })}
    />
  );
}

export function CalendarActions({
  widgetId,
  sources,
  children,
}: {
  widgetId: string;
  sources: CalendarSource[];
  children: ReactNode;
}) {
  const overlay = useOverlayParam('calendarEvent');
  const kiosk = useMatch('/kiosk');
  const accounts = kiosk ? [] : [...new Set(sources.map((s) => s.oauthAccountId!))];
  const permissions = useQueries({
    queries: accounts.map((id) => ({
      queryKey: ['microsoft-calendars', id],
      queryFn: () =>
        apiClient.get<
          { sourceId?: string; canEdit: boolean; enabled: boolean; needsConsent?: boolean }[]
        >(`/api/admin/calendar/microsoft/${id}`),
      retry: false,
      staleTime: 60000,
      gcTime: 0,
      refetchOnWindowFocus: false,
    })),
  });
  const writable = sources.filter((s) =>
    permissions.some(
      (query) =>
        query.isSuccess && query.data.some((c) => c.sourceId === s.id && c.enabled && c.canEdit),
    ),
  );
  const [selection, setSelection] = useState<Selection>();
  const opener = useRef<HTMLElement | null>(null);
  const open = (next: Selection) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelection(next);
    overlay.open(widgetId);
  };
  const active = overlay.value === widgetId && !!selection;
  return (
    <Actions.Provider
      value={{
        open,
        canAdd: writable.length > 0 && !permissions.some((p) => p.isPending),
        needsConsent:
          !writable.length && permissions.some((q) => q.data?.some((c) => c.needsConsent)),
      }}
    >
      {children}
      <Dialog
        open={active}
        onOpenChange={(value) => {
          if (!value) overlay.close();
        }}
      >
        <DialogContent
          className="max-h-[90dvh] grid-cols-1 overflow-y-auto [overflow-wrap:anywhere] [&>button]:size-11"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
        >
          {active &&
            ('collection' in selection ? (
              <DialogHeader>
                <DialogTitle>{selection.collection}</DialogTitle>
                <DialogDescription>
                  {selection.day} · All day. Collection dates are read-only here.
                </DialogDescription>
              </DialogHeader>
            ) : 'event' in selection ? (
              <Details
                {...selection}
                close={overlay.close}
                allowed={writable.some((s) => s.id === selection.event.sourceId)}
              />
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle>Add event</DialogTitle>
                  <DialogDescription>
                    Save to Microsoft. Times use {Intl.DateTimeFormat().resolvedOptions().timeZone}.
                  </DialogDescription>
                </DialogHeader>
                <EventForm sources={writable} date={selection.date} close={overlay.close} />
              </>
            ))}
        </DialogContent>
      </Dialog>
    </Actions.Provider>
  );
}

function eventPath(sourceId: string, id?: string) {
  return (
    '/api/admin/calendar/sources/' +
    encodeURIComponent(sourceId) +
    '/events' +
    (id ? '/' + encodeURIComponent(id) : '')
  );
}

function problem(error: unknown) {
  return error instanceof ApiRequestError && error.status < 500
    ? error.message
    : 'Request not confirmed. Check Outlook before retrying.';
}

function Details({
  event,
  name,
  allowed,
  close,
}: {
  event: CalendarEvent;
  name?: string | undefined;
  allowed: boolean;
  close: () => void;
}) {
  const client = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const path = eventPath(event.sourceId, event.id);
  const load = useMutation({ mutationFn: () => apiClient.get<Draft>(path), gcTime: 0 });
  const [draft, setDraft] = useState<Draft>();
  const edit = () => load.mutate(undefined, { onSuccess: setDraft });
  const remove = useMutation({
    mutationFn: () => apiClient.delete(path, { headers: { 'If-Match': event.version! } }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['calendar-events'] });
      toast.success('Event deleted');
    },
  });
  const editable = allowed && event.canEdit && event.version;
  if (editable && draft)
    return (
      <>
        <DialogHeader>
          <DialogTitle>Edit event</DialogTitle>
          <DialogDescription>
            {draft.recurring && 'Only this occurrence will change. '}Times use{' '}
            {Intl.DateTimeFormat().resolvedOptions().timeZone}.
          </DialogDescription>
        </DialogHeader>
        <EventForm
          key={draft.version}
          date={draft.startAt.slice(0, 10)}
          sources={[]}
          close={close}
          existing={{ draft, path, reload: edit, loading: load.isPending }}
        />
        {load.isError && <p role="alert">{problem(load.error)}</p>}
      </>
    );
  return (
    <>
      <DialogHeader className="text-left">
        <DialogTitle className="pr-6 leading-snug">{event.title}</DialogTitle>
        <DialogDescription>
          {event.isAllDay
            ? event.startAt.slice(0, 10) + ' · All day'
            : new Intl.DateTimeFormat(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).formatRange(new Date(event.startAt), new Date(event.endAt))}
        </DialogDescription>
      </DialogHeader>
      <Invitation event={event} name={name} />
      {!editable ? (
        <p className="text-sm text-muted-foreground">
          {event.readOnlyReason ?? 'Read-only in this calendar view.'}
        </p>
      ) : confirm ? (
        <>
          <p role="alert">
            Delete this event from Outlook?{' '}
            {event.recurring && 'Only this occurrence will be deleted.'}
          </p>
          <div className="flex flex-wrap justify-between gap-3">
            <Button
              autoFocus
              className="min-h-11"
              variant="outline"
              disabled={remove.isPending}
              onClick={() => {
                setConfirm(false);
                remove.reset();
              }}
            >
              Cancel
            </Button>
            <Button
              className="min-h-11"
              variant="destructive"
              disabled={remove.isPending || load.isPending}
              onClick={() => remove.mutate(undefined, { onSuccess: close })}
            >
              {remove.isPending ? 'Deleting…' : 'Delete event'}
            </Button>
          </div>
          {remove.isError && <Failure error={remove.error} reload={edit} />}
        </>
      ) : (
        <div className="flex flex-wrap justify-between gap-3">
          <Button
            className="min-h-11 text-danger-fg"
            variant="ghost"
            disabled={load.isPending}
            onClick={() => setConfirm(true)}
          >
            Delete
          </Button>
          <Button className="min-h-11" disabled={load.isPending} onClick={edit}>
            {load.isPending ? 'Loading…' : 'Edit'}
          </Button>
        </div>
      )}
      {load.isError && <p role="alert">{problem(load.error)}</p>}
    </>
  );
}

function Failure({ error, reload }: { error: unknown; reload?: (() => void) | undefined }) {
  return (
    <>
      <p role="alert" className="text-danger-fg">
        {problem(error)}
      </p>
      {reload && error instanceof ApiRequestError && error.status === 409 && (
        <Button type="button" variant="outline" className="min-h-11" onClick={reload}>
          Reload event
        </Button>
      )}
    </>
  );
}

function localTime(value: Date) {
  return toLocalDateKey(value) + 'T' + value.toTimeString().slice(0, 5);
}

function EventForm({
  sources,
  date,
  existing,
  close,
}: {
  sources: CalendarSource[];
  date: string;
  close: () => void;
  existing?: { path: string; draft: Draft; reload: () => void; loading: boolean };
}) {
  const client = useQueryClient();
  const original = existing?.draft;
  const [selected, setSelected] = useState('');
  const sourceId = selected || (sources.length === 1 ? sources[0]!.id : '');
  const initial = {
    start: original
      ? original.isAllDay
        ? date
        : localTime(new Date(original.startAt))
      : date + 'T09:00',
    end: original
      ? original.isAllDay
        ? addCollectionDays(original.endAt.slice(0, 10), -1)
        : localTime(new Date(original.endAt))
      : date + 'T10:00',
  };
  const [allDay, setAllDay] = useState(original?.isAllDay ?? false);
  const [times, setTimes] = useState(initial);
  const [error, setError] = useState('');
  const [transactionId, setTransactionId] = useState(generateUUID);
  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      existing
        ? apiClient.patch(existing.path, data, { headers: { 'If-Match': existing.draft.version } })
        : apiClient.post(eventPath(sourceId), data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['calendar-events'] });
      toast.success(existing ? 'Event updated' : 'Event added to Microsoft calendar');
    },
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (save.isPending || (!existing && !sources.some((s) => s.id === sourceId))) return;
    const form = new FormData(e.currentTarget);
    const field = (name: string) => {
      const value = form.get(name);
      return typeof value === 'string' ? value : '';
    };
    const title = field('title');
    const location = field('location');
    const description = field('description');
    if (!title.trim() && title !== original?.title) return setError('Enter an event title.');
    const start = new Date(times.start + (allDay ? 'T00:00:00Z' : ''));
    const end = new Date(times.end + (allDay ? 'T00:00:00Z' : ''));
    if (allDay) end.setUTCDate(end.getUTCDate() + 1);
    const whenChanged =
      !original ||
      original.isAllDay !== allDay ||
      times.start !== initial.start ||
      times.end !== initial.end;
    if (whenChanged && !(end > start))
      return setError(
        allDay ? 'End date must not precede start.' : 'Choose an end time after the start.',
      );
    if (
      whenChanged &&
      !allDay &&
      (localTime(start) !== times.start || localTime(end) !== times.end)
    )
      return setError('That time does not exist in your time zone. Choose another time.');
    const data: Record<string, unknown> = {};
    if (!original || title !== original.title) data['title'] = title.trim();
    if (!original || location !== (original.location ?? '')) data['location'] = location;
    if (!original || description !== (original.description ?? '').replace(/\r\n?/g, '\n'))
      data['description'] = description;
    if (whenChanged) {
      const when = {
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        isAllDay: allDay,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
      if (existing) data['when'] = when;
      else Object.assign(data, when, { transactionId });
    }
    if (!Object.keys(data).length) return close();
    setError('');
    save.mutate(data, { onSuccess: close });
  }

  return (
    <form
      onSubmit={submit}
      onChange={() => {
        setTransactionId(generateUUID());
        setError('');
      }}
    >
      <fieldset
        disabled={save.isPending || existing?.loading}
        className="grid min-w-0 grid-cols-1 gap-3 text-sm"
      >
        {!existing && sources.length > 1 && (
          <label>
            Calendar
            <select
              required
              className="mt-1 h-11 w-full rounded-md border bg-background px-2 text-base"
              value={sourceId}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="" disabled>
                Choose a calendar
              </option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Title
          <Input
            autoFocus
            className="mt-1 min-h-11 text-base"
            name="title"
            required
            maxLength={255}
            defaultValue={original?.title}
          />
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={allDay}
            onChange={(e) => {
              const next = e.target.checked;
              setAllDay(next);
              setTimes({
                start: times.start.slice(0, 10) + (next ? '' : 'T09:00'),
                end: times.end.slice(0, 10) + (next ? '' : 'T10:00'),
              });
            }}
          />
          All day
        </label>
        {(['start', 'end'] as const).map((key) => (
          <label key={key} className="min-w-0">
            {key === 'start' ? 'Start' : 'End'}
            <Input
              name={key}
              type={allDay ? 'date' : 'datetime-local'}
              required
              className="mt-1 min-h-11 min-w-0 text-base"
              value={times[key]}
              onChange={(e) => setTimes({ ...times, [key]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Location
          <Input
            name="location"
            className="mt-1 min-h-11 text-base"
            maxLength={255}
            defaultValue={original?.location ?? ''}
          />
        </label>
        <label>
          Notes
          <textarea
            name="description"
            defaultValue={original?.description ?? ''}
            maxLength={1000000}
            className="mt-1 block w-full rounded-md border bg-background p-2 text-base"
          />
        </label>
        {existing && (
          <p className="text-muted-foreground">
            Changing notes replaces Outlook formatting with plain text.
          </p>
        )}
        {error && (
          <p role="alert" className="text-danger-fg">
            {error}
          </p>
        )}
        {save.isError && <Failure error={save.error} reload={existing?.reload} />}
        <Button type="submit" className="min-h-11" disabled={!existing && !sourceId}>
          {save.isPending ? 'Saving…' : 'Save event'}
        </Button>
      </fieldset>
    </form>
  );
}
