/**
 * T034 (US7): SystemStatusWidget — displays service health check results
 * with an icon and text status, response time and last check.
 */

import { Activity, CircleCheck, CircleHelp, CircleX } from 'lucide-react';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import type { SystemStatusConfig, StatusCheckResult } from '../../state/dashboards.js';
import { useStatusCheck } from '../../hooks/useStatusCheck.js';
import { formatRelativeTime } from '../../lib/format.js';

const STATUS_DISPLAY = {
  up: { label: 'Up', icon: CircleCheck, className: 'text-success-fg' },
  down: { label: 'Down', icon: CircleX, className: 'text-danger-fg' },
  unknown: { label: 'Unknown', icon: CircleHelp, className: 'text-muted-foreground' },
} as const;

/** Icon plus a text label, so status never relies on colour alone. */
function StatusLabel({ status }: { status: string }) {
  const display = STATUS_DISPLAY[status as keyof typeof STATUS_DISPLAY] ?? STATUS_DISPLAY.unknown;
  const Icon = display.icon;
  return (
    <span className={`inline-flex items-center gap-1 font-medium ${display.className}`}>
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {display.label}
    </span>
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
          <span className="truncate font-medium min-w-0">{r.name}</span>
          <div className="flex items-center gap-2 text-muted-foreground text-xs shrink-0">
            <StatusLabel status={r.status} />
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
