import { AlertTriangle } from 'lucide-react';

interface WidgetErrorStateProps {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
  testId?: string;
}

/** Shared error tile for widgets whose data failed to load. */
export function WidgetErrorState({
  message,
  onRetry,
  retrying = false,
  testId,
}: WidgetErrorStateProps) {
  return (
    <div
      role="alert"
      data-testid={testId}
      className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-sm"
    >
      <AlertTriangle className="h-5 w-5 text-status-warning" aria-hidden="true" />
      <p className="text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="rounded-md border border-border px-3 py-1 text-xs font-medium text-foreground transition-transform duration-150 ease-out hover:bg-muted active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {retrying ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  );
}
