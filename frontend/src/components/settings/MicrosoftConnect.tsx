import { useEffect } from 'react';
import { useOverlayParam } from '../../lib/useOverlayParam.js';
import { toast } from 'sonner';
import { useMicrosoftDevice } from '../../state/microsoftDevice.js';
import { Button } from '../ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog.js';

const messages = {
  declined: 'You declined access. Start again if you want to connect.',
  expired: 'This code expired. Start again for a new code.',
  failed:
    'Sign-in failed. Check the app permissions and use the original account when reconnecting.',
  cancelled: 'Sign-in cancelled.',
};

export function MicrosoftConnect({ accountId, label }: { accountId?: string; label: string }) {
  const dialog = useOverlayParam('microsoft');
  const target = accountId ?? 'connect';
  const open = dialog.value === target;
  const { start, poll } = useMicrosoftDevice(accountId);
  const challenge = start.data;
  const result = poll.data;
  const check = poll.mutate;
  const resetStart = start.reset;
  const close = dialog.close;
  const waiting = !result || result.status === 'pending';
  const retryMs = result?.status === 'pending' ? result.retryMs : challenge?.retryMs;

  useEffect(() => {
    if (!open || !challenge || !waiting || poll.isPending || poll.isError || !retryMs) return;
    const timer = window.setTimeout(
      () =>
        check(
          { id: challenge.id },
          {
            onSuccess: (response) => {
              if (response.status === 'connected') {
                close();
                toast.success('Microsoft connected for Calendar and To Do');
              }
            },
          },
        ),
      retryMs,
    );
    return () => window.clearTimeout(timer);
  }, [open, challenge, waiting, poll.isPending, poll.isError, retryMs, check, result, close]);

  useEffect(() => {
    if (open || !challenge) return;
    if (waiting) {
      check({ id: challenge.id, cancel: true });
      toast.info(messages.cancelled);
    }
    resetStart();
  }, [open, challenge, waiting, check, resetStart]);

  function change(next: boolean) {
    if (next) {
      dialog.open(target);
      poll.reset();
      start.mutate();
    } else {
      close();
    }
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button variant="outline" className="min-h-11">
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Connect Microsoft</DialogTitle>
          <DialogDescription>
            Sign in with a personal Microsoft account to approve Calendar and To Do read/write access.
            {accountId &&
              ' Choose the same Microsoft account to keep your linked calendars and lists.'}
          </DialogDescription>
        </DialogHeader>
        {start.isError ? (
          <p role="alert">
            Cannot start sign-in. Check the client ID, public client setting and network.
          </p>
        ) : poll.isError ? (
          <p role="alert">Connection interrupted. Close this window and start again.</p>
        ) : result && result.status !== 'pending' && result.status !== 'connected' ? (
          <p role="alert">{messages[result.status]}</p>
        ) : challenge ? (
          <>
            <p>
              Enter this code at <strong>{challenge.verificationUri}</strong>. Never share it.
            </p>
            <strong className="select-all text-center font-mono text-2xl">
              {challenge.userCode}
            </strong>
            <Button asChild className="min-h-11">
              <a href={challenge.verificationUri} target="_blank" rel="noopener noreferrer">
                Open Microsoft in a new tab
              </a>
            </Button>
            <p role="status" className="text-sm text-muted-foreground">
              Waiting for approval until {new Date(challenge.expiresAt).toLocaleTimeString()}. Keep
              this window open.
            </p>
          </>
        ) : start.isPending ? (
          <p role="status">Requesting a code…</p>
        ) : (
          <Button onClick={() => change(true)}>Request a new code</Button>
        )}
        <Button variant="outline" className="min-h-11" onClick={() => change(false)}>
          {waiting && !start.isError && !poll.isError ? 'Cancel' : 'Done'}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
