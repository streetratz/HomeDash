/**
 * T034 (US7): SystemStatusWidget — displays service health check results
 * with colored status indicators and response times.
 */

import type { WidgetDisplayProps } from './registry.js';
import type { SystemStatusConfig, StatusCheckResult } from '../../state/dashboards.js';
import { useStatusCheck } from '../../hooks/useStatusCheck.js';
import { formatRelativeTime } from '../../lib/format.js';

const STATUS_COLORS: Record<string, string> = {
  up: 'bg-success',
  down: 'bg-danger',
  unknown: 'bg-muted-foreground',
};

function StatusDot({ status }: { status: string }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${STATUS_COLORS[status] ?? STATUS_COLORS['unknown']}`}
      aria-label={status}
    />
  );
}

export function SystemStatusWidget({ widget }: WidgetDisplayProps) {
  const config = (widget.config ?? {}) as Partial<SystemStatusConfig>;
  const services = config.services ?? [];
  const pollInterval = config.pollIntervalSeconds ?? 60;

  const { data, isLoading, isError, refetch, isFetching } = useStatusCheck(services, pollInterval);

  if (services.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground text-sm" data-testid="status-widget-empty">
        No services configured
      </div>
    );
  }

  if (isError && !data) {
    return (
      <div
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-2 text-sm"
        data-testid="status-widget-error"
      >
        <p className="text-muted-foreground">Couldn&apos;t check services</p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="rounded-md border border-border px-3 py-1 text-xs font-medium text-foreground transition-transform duration-150 ease-out hover:bg-muted active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {isFetching ? 'Retrying…' : 'Retry'}
        </button>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground text-sm animate-pulse" data-testid="status-widget-loading">
        Checking…
      </div>
    );
  }

  const results: StatusCheckResult[] = data.results;

  return (
    <div className="h-full overflow-y-auto p-2 space-y-1" data-testid="status-widget">
      {results.map((r) => (
        <div key={r.name} className="flex items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2 min-w-0">
            <StatusDot status={r.status} />
            <span className="truncate font-medium">{r.name}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground text-xs shrink-0">
            {r.responseTimeMs != null && (
              <span>{r.responseTimeMs}ms</span>
            )}
            <span>{formatRelativeTime(r.checkedAt)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
