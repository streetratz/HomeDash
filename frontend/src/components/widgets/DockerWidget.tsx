/**
 * DockerWidget — displays Docker container status with color-coded indicators.
 *
 * Features:
 * - Container name, image, status, uptime, ports
 * - Color-coded state indicators (green=running, yellow=paused, red=stopped)
 * - Admin controls: start/stop/restart (when allowControls is true)
 * - Auto-refresh via polling
 * - With several hosts, each host is a collapsible group with counts in its header (#27)
 */

import { useCallback, useId, useState } from 'react';
import { ChevronDown, Container, Play, RotateCcw, Server, Square } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button.js';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import type { DockerConfig } from '../../state/dashboards.js';
import { WidgetSkeleton } from './WidgetSkeleton.js';
import {
  useDockerContainers,
  useDockerAction,
  useDockerHosts,
  classifyDockerError,
  type DockerContainer,
  type DockerErrorKind,
  type DockerHost,
} from '../../hooks/useDocker.js';
import { useBootstrap } from '../../state/bootstrap.js';
import { formatUptimeSince } from '../../lib/format.js';

const STATE_COLORS: Record<string, string> = {
  running: 'bg-success-fg',
  paused: 'bg-warning-fg',
  restarting: 'bg-warning-fg',
  created: 'bg-info-fg',
  exited: 'bg-danger-fg',
  dead: 'bg-danger-fg',
  removing: 'bg-warning-fg',
};

function formatPorts(container: DockerContainer): string {
  return container.ports
    .filter((p) => p.publicPort)
    .map((p) => `${p.publicPort}→${p.privatePort}`)
    .slice(0, 3)
    .join(', ');
}

function ContainerRow({
  container,
  showControls,
  widgetInstanceId,
  connectionId,
  hostName,
}: {
  container: DockerContainer;
  showControls: boolean;
  widgetInstanceId: string;
  connectionId: string;
  hostName: string;
}) {
  const action = useDockerAction(widgetInstanceId, connectionId);
  const isRunning = container.state === 'running';
  const isBusy = action.isPending;

  function handleAction(act: 'start' | 'stop' | 'restart') {
    action.mutate(
      { containerId: container.id, action: act },
      {
        onSuccess: () => toast.success(`${act} sent to ${container.name} on ${hostName}`),
        onError: (err) => toast.error(`Failed: ${err instanceof Error ? err.message : 'Unknown'}`),
      },
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-accent/30">
      {/* Status dot */}
      <div
        className={`h-2 w-2 shrink-0 rounded-full ${STATE_COLORS[container.state] ?? 'bg-muted-foreground'}`}
        title={container.state}
      />

      {/* Name + image */}
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-foreground">{container.name}</div>
        <div className="truncate text-xs text-muted-foreground">{container.image}</div>
      </div>

      {/* Ports */}
      {formatPorts(container) && (
        <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
          {formatPorts(container)}
        </span>
      )}

      {/* Uptime/status */}
      <span className="shrink-0 min-w-8 whitespace-nowrap text-right text-xs text-muted-foreground">
        {isRunning ? formatUptimeSince(container.created) : container.state}
      </span>

      {/* Admin controls */}
      {showControls && (
        <div className="flex shrink-0 gap-0.5">
          {!isRunning && (
            <Button
              variant="ghost"
              size="icon"
              className="touch-target h-6 w-6"
              onClick={() => handleAction('start')}
              disabled={isBusy}
              title="Start"
              aria-label={`Start ${container.name} on ${hostName}`}
            >
              <Play className="h-3 w-3 text-success-fg" />
            </Button>
          )}
          {isRunning && (
            <Button
              variant="ghost"
              size="icon"
              className="touch-target h-6 w-6"
              onClick={() => handleAction('stop')}
              disabled={isBusy}
              title="Stop"
              aria-label={`Stop ${container.name} on ${hostName}`}
            >
              <Square className="h-3 w-3 text-danger-fg" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="touch-target h-6 w-6"
            onClick={() => handleAction('restart')}
            disabled={isBusy}
            title="Restart"
            aria-label={`Restart ${container.name} on ${hostName}`}
          >
            <RotateCcw className="h-3 w-3 text-muted-foreground" />
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Headline + remedy per failure category (FR-010, FR-011).
 *
 * The headline says what is wrong; the detail is the server's own message,
 * which names the endpoint. A widget in any of these states shows *no*
 * container data — there is no local daemon to fall back to.
 */
const ERROR_COPY: Record<DockerErrorKind, { title: string; hint: string }> = {
  not_configured: {
    title: 'No Docker connection',
    hint: 'Link this widget to a Docker connection in Settings → Integrations.',
  },
  invalid_endpoint: {
    title: 'Invalid Docker endpoint',
    hint: 'Edit the connection and re-enter the address.',
  },
  unreachable: {
    title: 'Docker host unreachable',
    hint: 'The address is valid but the daemon did not answer.',
  },
  ssh_auth: {
    title: 'SSH authentication failed',
    hint: 'The host refused the key. Check the key is authorised for that user.',
  },
  ssh_host_key: {
    title: 'SSH host key not verified',
    hint: 'Add the host to known_hosts on the server.',
  },
  ssh_client_missing: {
    title: 'SSH client unavailable',
    hint: 'This HomeDash image has no ssh binary; ssh:// endpoints cannot be used.',
  },
  api_version: {
    title: 'Incompatible Docker API',
    hint: 'The daemon does not support an API version HomeDash can speak.',
  },
  unauthorized: {
    title: 'Sign in required',
    hint: 'Your session has expired. Sign in again.',
  },
  unknown: { title: 'Docker unavailable', hint: '' },
};

function DockerWidgetError({
  error,
  fill = true,
  onRetry,
  retrying,
}: {
  error: unknown;
  fill?: boolean;
  onRetry: () => void;
  retrying: boolean;
}) {
  const { kind, message } = classifyDockerError(error);
  const copy = ERROR_COPY[kind] ?? ERROR_COPY.unknown;

  return (
    <WidgetState
      kind="error"
      message={copy.title}
      detail={
        <>
          {copy.hint && <span className="block">{copy.hint}</span>}
          <span className="mt-1 block text-xs">{message}</span>
        </>
      }
      fill={fill}
      onRetry={onRetry}
      retrying={retrying}
    />
  );
}

const COLLAPSED_STORAGE_PREFIX = 'homedash.docker.collapsed.';

function readCollapsed(widgetInstanceId: string): string[] {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(COLLAPSED_STORAGE_PREFIX + widgetInstanceId) ?? '[]',
    );
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** Collapsed host groups, remembered per widget on this device (#27). */
function useCollapsedHosts(widgetInstanceId: string) {
  const [collapsed, setCollapsed] = useState(() => new Set(readCollapsed(widgetInstanceId)));

  const toggle = useCallback(
    (connectionId: string) => {
      setCollapsed((previous) => {
        const next = new Set(previous);
        if (!next.delete(connectionId)) next.add(connectionId);
        try {
          const key = COLLAPSED_STORAGE_PREFIX + widgetInstanceId;
          if (next.size === 0) window.localStorage.removeItem(key);
          else window.localStorage.setItem(key, JSON.stringify([...next]));
        } catch {
          // Storage can be unavailable (private mode); the state still applies for this visit.
        }
        return next;
      });
    },
    [widgetInstanceId],
  );

  return { collapsed, toggle };
}

function DockerHostSection({
  host,
  widgetInstanceId,
  pollIntervalSeconds,
  maxContainers,
  showControls,
  showHostHeader,
  collapsed = false,
  onToggle,
}: {
  host: DockerHost;
  widgetInstanceId: string;
  pollIntervalSeconds: number;
  maxContainers: number;
  showControls: boolean;
  showHostHeader: boolean;
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  const panelId = useId();
  const { data, isLoading, error, refetch, isFetching } = useDockerContainers(
    widgetInstanceId,
    host.connectionId,
    pollIntervalSeconds,
  );
  const containers = data?.containers ?? [];
  const runningCount = containers.filter((container) => container.state === 'running').length;
  const stoppedCount = containers.length - runningCount;
  const failed = !!error && !data;

  // Sort before capping so the limit keeps running containers (#45).
  const displayed = [...containers]
    .sort((a, b) => {
      if (a.state === 'running' && b.state !== 'running') return -1;
      if (a.state !== 'running' && b.state === 'running') return 1;
      return a.name.localeCompare(b.name);
    })
    .slice(0, maxContainers);

  const sectionClass = showHostHeader
    ? 'border-b border-border/60 last:border-b-0'
    : 'flex h-full flex-col overflow-hidden';
  const listClass = showHostHeader ? '' : 'flex-1 overflow-y-auto';

  return (
    <section className={sectionClass} aria-label={`Docker host ${host.name}`}>
      {showHostHeader && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-controls={panelId}
          className="sticky top-0 z-10 flex min-h-11 w-full items-center gap-2 border-b border-border/50 bg-card/95 px-3 py-2 text-left backdrop-blur transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out motion-reduce:transition-none ${collapsed ? '-rotate-90' : ''}`}
            aria-hidden="true"
          />
          <Server className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-xs font-semibold">{host.name}</span>
          {failed ? (
            <span className="shrink-0 text-xs text-danger-fg">Unavailable</span>
          ) : data ? (
            <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs tabular-nums text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-success-fg" aria-hidden="true" />
                {runningCount} running
              </span>
              {stoppedCount > 0 && (
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-danger-fg" aria-hidden="true" />
                  {stoppedCount} stopped
                </span>
              )}
            </span>
          ) : null}
        </button>
      )}

      <div id={panelId} hidden={collapsed} className={showHostHeader ? undefined : 'contents'}>
        {failed ? (
          <DockerWidgetError
            error={error}
            fill={!showHostHeader}
            onRetry={() => void refetch()}
            retrying={isFetching}
          />
        ) : isLoading ? (
          <WidgetSkeleton variant="list" rows={showHostHeader ? 2 : 4} />
        ) : displayed.length === 0 ? (
          <WidgetState
            kind="empty"
            icon={Container}
            message="No containers found"
            fill={!showHostHeader}
          />
        ) : (
          <>
            {!showHostHeader && (
              <div className="flex items-center gap-2 border-b border-border/50 px-3 py-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-success-fg" />
                  {runningCount} running
                </span>
                {stoppedCount > 0 && (
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-danger-fg" />
                    {stoppedCount} stopped
                  </span>
                )}
                <span className="ml-auto">{containers.length} total</span>
              </div>
            )}

            <div className={listClass}>
              {displayed.map((container) => (
                <ContainerRow
                  key={container.id}
                  container={container}
                  showControls={showControls}
                  widgetInstanceId={widgetInstanceId}
                  connectionId={host.connectionId}
                  hostName={host.name}
                />
              ))}
              {containers.length > maxContainers && (
                <div className="py-1.5 text-center text-xs text-muted-foreground">
                  +{containers.length - maxContainers} more
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function DockerWidget({ widget }: WidgetDisplayProps) {
  const config = (widget.config ?? {}) as Partial<DockerConfig>;
  const { user } = useBootstrap();
  const isAdmin = user?.role === 'admin';
  const showControls = (config.allowControls ?? false) && isAdmin;
  const hostsQuery = useDockerHosts(widget.id, !!widget.id);
  const { collapsed, toggle } = useCollapsedHosts(widget.id);

  if (hostsQuery.error && !hostsQuery.data) {
    return (
      <DockerWidgetError
        error={hostsQuery.error}
        onRetry={() => void hostsQuery.refetch()}
        retrying={hostsQuery.isFetching}
      />
    );
  }

  if (hostsQuery.isLoading) {
    return <WidgetSkeleton variant="list" rows={4} />;
  }

  const hosts = hostsQuery.data?.hosts ?? [];
  if (hosts.length === 0) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={Server}
        message="No Docker connection"
        detail="Link this widget to a Docker connection in Settings → Integrations."
        action={{ label: 'Open Settings', href: '/settings?tab=integrations' }}
      />
    );
  }

  const sectionProps = {
    widgetInstanceId: widget.id,
    pollIntervalSeconds: config.pollIntervalSeconds ?? 30,
    maxContainers: config.maxContainers ?? 25,
    showControls,
  };

  if (hosts.length === 1) {
    return <DockerHostSection host={hosts[0]!} {...sectionProps} showHostHeader={false} />;
  }

  return (
    <div className="h-full overflow-y-auto">
      {hosts.map((host) => (
        <DockerHostSection
          key={host.connectionId}
          host={host}
          {...sectionProps}
          showHostHeader
          collapsed={collapsed.has(host.connectionId)}
          onToggle={() => toggle(host.connectionId)}
        />
      ))}
    </div>
  );
}
