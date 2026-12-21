/**
 * T034 (US7): SystemStatusWidget — displays service health check results
 * with colored status indicators and response times.
 */

import { Activity } from 'lucide-react';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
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
      <WidgetState
        kind="unconfigured"
        icon={Activity}
        message="No services set up"
        detail="Open widget settings to add services to check."
        testId="status-widget-empty"
      />
    );
  }

  if (isError && !data) {
    return (
      <WidgetState
        kind="error"
        message="Couldn’t check services"
        onRetry={() => void refetch()}
        retrying={isFetching}
        testId="status-widget-error"
      />
    );
  }

  if (isLoading || !data) {
    return <WidgetState kind="loading" message="Checking services…" testId="status-widget-loading" />;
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
