import { AlertCircle, RotateCw } from 'lucide-react';
import { Button } from '../ui/button.js';

export function SettingsLoadingState({ label = 'Loading settings…' }: { label?: string }) {
  return (
    <div className="min-h-32 w-full" role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="grid gap-3 py-2 motion-safe:animate-in motion-safe:fade-in motion-safe:fill-mode-backwards motion-safe:[animation-delay:200ms]">
        <div className="h-5 w-1/3 rounded bg-muted" />
        <div className="h-11 rounded bg-muted" />
        <div className="h-11 rounded bg-muted" />
      </div>
    </div>
  );
}

export function SettingsErrorState({
  message = 'Settings could not be loaded.',
  onRetry,
  retryLabel = 'Retry',
}: {
  message?: string;
  onRetry: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center"
      role="alert"
    >
      <AlertCircle className="h-6 w-6 text-danger-fg" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button type="button" variant="outline" className="min-h-11" onClick={onRetry}>
        <RotateCw className="mr-2 h-4 w-4" aria-hidden="true" />
        {retryLabel}
      </Button>
    </div>
  );
}
