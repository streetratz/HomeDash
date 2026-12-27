import { useState } from 'react';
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
  DialogTrigger,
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

export function EventDetails({ event, name }: { event: CalendarEvent; name?: string | undefined }) {
  if (!invitationLines(event.description).length && !invitationLines(event.location).length) {
    return null;
  }
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Open event: ${event.title}`}
          className="absolute inset-0 rounded-[inherit] transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        />
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] grid-cols-1 overflow-y-auto [overflow-wrap:anywhere]">
        <DialogHeader className="text-left">
          <DialogTitle className="pr-6 leading-snug">{event.title}</DialogTitle>
          <DialogDescription>
            {event.isAllDay
              ? `${event.startAt.slice(0, 10)} · All day`
              : new Intl.DateTimeFormat(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).formatRange(start, end)}
          </DialogDescription>
        </DialogHeader>
        <Invitation event={event} name={name} />
      </DialogContent>
    </Dialog>
  );
}

interface AddProps {
  sources: CalendarSource[];
  date: string;
}

function EventForm({ sources, date, close }: AddProps & { close: () => void }) {
  const client = useQueryClient();
  const accounts = [...new Set(sources.map((s) => s.oauthAccountId!))];
  const permissions = useQueries({
    queries: accounts.map((id) => ({
      queryKey: ['microsoft-calendars', id],
      queryFn: () =>
        apiClient.get<{ sourceId?: string; canEdit: boolean; enabled: boolean }[]>(
          `/api/admin/calendar/microsoft/${id}`,
        ),
      retry: false,
      gcTime: 0,
      refetchOnWindowFocus: false,
    })),
  });
  const writable = sources.filter((s) =>
    permissions.some((query) =>
      query.data?.some((c) => c.sourceId === s.id && c.enabled && c.canEdit),
    ),
  );
  const [selected, setSelected] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [error, setError] = useState('');
  const [transactionId, setTransactionId] = useState(generateUUID);
  const sourceId =
    selected ||
    (writable.length === 1 && permissions.every((q) => q.isSuccess) ? writable[0]!.id : '');
  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiClient.post(`/api/admin/calendar/sources/${sourceId}/events`, data),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['calendar-events'] });
      toast.success('Event added to Microsoft calendar');
    },
  });

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (save.isPending || !writable.some((s) => s.id === sourceId)) return;
    const form = new FormData(e.currentTarget);
    const field = (key: string) => {
      const value = form.get(key);
      return typeof value === 'string' ? value.trim() : '';
    };
    const start = new Date(field('start') + (allDay ? 'T00:00:00Z' : ''));
    const end = new Date(field('end') + (allDay ? 'T00:00:00Z' : ''));
    if (allDay) end.setUTCDate(end.getUTCDate() + 1);
    if (!field('title')) return setError('Enter an event title.');
    if (!(end > start))
      return setError(
        allDay ? 'End date must not precede start.' : 'Choose an end time after the start.',
      );
    setError('');
    save.mutate(
      {
        transactionId,
        title: field('title'),
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        location: field('location'),
        description: field('description'),
        isAllDay: allDay,
      },
      { onSuccess: close },
    );
  }

  if (permissions.some((q) => q.isPending)) return <p role="status">Checking calendar access…</p>;
  if (!writable.length)
    return (
      <p role="alert">
        No writable calendars available. Check Microsoft access in Settings → Integrations →
        Calendars.
      </p>
    );
  return (
    <form
      onSubmit={submit}
      onChange={() => {
        setTransactionId(generateUUID());
        setError('');
      }}
    >
      <fieldset disabled={save.isPending} className="grid min-w-0 gap-3 text-sm">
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
            {writable.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {permissions.some((q) => q.isError) && (
          <p role="alert">Some calendars could not be loaded. Reopen to retry.</p>
        )}
        <label>
          Title
          <Input className="mt-1 min-h-11 text-base" name="title" required maxLength={255} />
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
          All day
        </label>
        {['start', 'end'].map((key) => (
          <label key={key} className="min-w-0">
            {key === 'start' ? 'Start' : 'End'}
            <Input
              key={String(allDay)}
              name={key}
              type={allDay ? 'date' : 'datetime-local'}
              required
              className="mt-1 min-h-11 min-w-0 text-base"
              defaultValue={date + (allDay ? '' : key === 'start' ? 'T09:00' : 'T10:00')}
            />
          </label>
        ))}
        <label>
          Location
          <Input name="location" className="mt-1 min-h-11 text-base" maxLength={255} />
        </label>
        <label>
          Details
          <textarea
            name="description"
            maxLength={10000}
            className="mt-1 block w-full rounded-md border bg-background p-2 text-base"
          />
        </label>
        {(error || save.isError) && (
          <p role="alert" className="text-danger-fg">
            {error ||
              (save.error instanceof ApiRequestError && save.error.status < 500
                ? save.error.message
                : 'Save not confirmed. Check Outlook before retrying.')}
          </p>
        )}
        <Button type="submit" className="min-h-11" disabled={!sourceId}>
          {save.isPending ? 'Saving…' : 'Save event'}
        </Button>
      </fieldset>
    </form>
  );
}

export function AddCalendarEvent({ sources, date }: AddProps) {
  const [open, setOpen] = useState(false);
  if (!sources.length) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 shrink-0"
          title="Add event"
          aria-label="Add event"
        >
          <Plus aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add event</DialogTitle>
          <DialogDescription>
            Save to Microsoft. Times use {Intl.DateTimeFormat().resolvedOptions().timeZone}.
          </DialogDescription>
        </DialogHeader>
        {open && <EventForm sources={sources} date={date} close={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
