import { useRef, useState } from 'react';
import { SettingsDraft } from './SettingsDraft.js';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '../../lib/apiClient.js';
import { useOverlayParam } from '../../lib/useOverlayParam.js';
import { calendarKeys, useOAuthAccounts, type OAuthAccount } from '../../state/calendarHooks.js';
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

interface Choice {
  id: string;
  label: string;
  isDefault: boolean;
  name: string;
  enabled: boolean;
}

function Picker({ accountId, close, cancelClose }: {
  accountId: string;
  close: () => void;
  cancelClose: () => void;
}) {
  const url = `/api/admin/calendar/microsoft/${accountId}`;
  const client = useQueryClient();
  const saved = useRef(false);
  const [edits, setEdits] = useState<Record<string, Partial<Pick<Choice, 'enabled' | 'name'>>>>({});
  const calendars = useQuery({
    queryKey: ['microsoft-calendars', accountId],
    queryFn: () => apiClient.get<Choice[]>(url),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const save = useMutation({
    mutationFn: (rows: Pick<Choice, 'id' | 'enabled' | 'name'>[]) =>
      apiClient.put<{ failed: number } | undefined>(url, rows),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: calendarKeys.sources });
      void client.invalidateQueries({ queryKey: ['calendar-events'] });
      if (result?.failed) {
        toast.error('Calendars saved, but some events could not load. Use Sync on the affected calendars.');
        return;
      }
      toast.success('Calendars saved. Choose which to display in Calendar widget settings.');
    },
  });
  if (calendars.isPending) return <p role="status">Loading Microsoft calendars…</p>;
  if (calendars.isError)
    return (
      <div role="alert">
        <p>Could not load calendars. Retry or reconnect Microsoft under Accounts.</p>
        <Button
          variant="outline"
          className="mt-2 min-h-11"
          onClick={() => void calendars.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  if (!calendars.data.length) return <p>No calendars found for this account.</p>;
  const choices = calendars.data.map((row) => ({ ...row, ...edits[row.id] }));
  const changes = choices.flatMap(({ id, enabled, name }, index) => {
    const original = calendars.data[index]!;
    if (enabled === original.enabled && (!enabled || name === original.name)) return [];
    return [{ id, enabled, name: enabled ? name.trim() : original.name }];
  });
  return (
    <>
      <fieldset disabled={save.isPending} className="min-h-0 min-w-0 divide-y overflow-y-auto px-1">
        {choices.map(({ id, enabled, label, name, isDefault }) => (
          <div key={id} className="pb-2">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-primary"
                checked={enabled}
                onChange={(e) =>
                  setEdits({ ...edits, [id]: { ...edits[id], enabled: e.target.checked } })
                }
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {label}
                {isDefault && ' (default)'}
              </span>
            </label>
            {enabled && (
              <label className="ml-8 block text-xs text-muted-foreground">
                HomeDash name
                <Input
                  aria-label={`HomeDash name for ${label}`}
                  className="mt-1 min-h-11 text-base text-foreground"
                  maxLength={100}
                  value={name}
                  onChange={(e) =>
                    setEdits({ ...edits, [id]: { ...edits[id], name: e.target.value } })
                  }
                />
                {!name.trim() && <span role="alert">Enter a calendar name.</span>}
              </label>
            )}
          </div>
        ))}
      </fieldset>
      {save.isError && (
        <p role="alert">Could not save. Retry or reopen to refresh the calendar list.</p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {changes.length > 0 && (
          <SettingsDraft overlay="microsoftCalendars" reset={() => setEdits({})} saved={() => saved.current} keep={cancelClose} />
        )}
        <Button variant="outline" className="min-h-11" onClick={close}>
          Cancel
        </Button>
        <Button
          className="min-h-11"
          disabled={!changes.length || save.isPending || changes.some((c) => !c.name)}
          onClick={() => save.mutate(changes, {
            onSuccess: () => {
              saved.current = true;
              close();
            },
          })}
        >
          {save.isPending ? 'Saving…' : 'Save calendars'}
        </Button>
      </div>
    </>
  );
}

function AccountPicker({ account }: { account: OAuthAccount }) {
  const dialog = useOverlayParam('microsoftCalendars');
  const open = dialog.value === account.id;
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? dialog.open(account.id) : dialog.close())}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 break-all text-sm">
          {account.email ?? account.displayName ?? 'Microsoft'}
        </span>
        <DialogTrigger asChild>
          <Button variant="outline" className="min-h-11">
            Choose Microsoft calendars
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent className="flex max-h-[85dvh] flex-col">
        <DialogHeader>
          <DialogTitle>Microsoft calendars</DialogTitle>
          <DialogDescription>
            Choose calendars to sync. Names only change in HomeDash. Unchecking hides events from
            all widgets.
          </DialogDescription>
        </DialogHeader>
        {open && <Picker accountId={account.id} close={dialog.close} cancelClose={dialog.cancelClose} />}
      </DialogContent>
    </Dialog>
  );
}

export function MicrosoftCalendars() {
  const accounts = useOAuthAccounts();
  return (
    accounts.data
      ?.filter((a) => a.provider === 'microsoft')
      .map((account) => <AccountPicker key={account.id} account={account} />) ?? null
  );
}
