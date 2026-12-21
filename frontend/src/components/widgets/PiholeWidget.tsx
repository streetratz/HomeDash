/**
 * PiholeWidget — Pi-hole DNS Controls display widget.
 *
 * Two-list layout:
 * 1. Query Stats — total queries, blocked, percent blocked, clients, blocklist
 * 2. System Stats — CPU, memory, temperature, load, uptime
 * Plus blocking status banner with admin toggle.
 */

import { useState, useRef, useEffect } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Shield,
  X,
  Loader2,
  Cpu,
  HardDrive,
  Thermometer,
  Clock,
  AlertTriangle,
  Search,
  Ban,
  Percent,
  Users,
  ListFilter,
  Gauge,
} from 'lucide-react';
import { Button } from '../ui/button.js';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import { ApiRequestError } from '../../lib/apiClient.js';
import {
  usePiholeConfig,
  usePiholeStats,
  usePiholeSystemHealth,
  usePiholeSetBlocking,
} from '../../state/piholeHooks.js';
import { useBootstrap } from '../../state/bootstrap.js';
import { cdnIconUrl } from '../../lib/iconKeys.js';
import type { PiholeStats, PiholeSystemHealth } from '../../state/piholeHooks.js';
import { useIsPublicView } from '../../state/publicView.js';
import { usePublicWidgetSnapshot } from '../../state/publicWidgets.js';
import { formatClock, formatUptime } from '../../lib/format.js';

// ─── Config shape (from configJson) ─────────────────────────────────────────

/** Valid section identifiers */
type PiholeSection = 'controls' | 'system' | 'queries';

type PiholeStatsLayout = 'auto' | 'stacked' | 'side-by-side';

interface PiholeDisplayConfig {
  /** Which sections to render. Defaults to all three for backwards compat. */
  sections?: PiholeSection[];
  /** Stats panel layout: auto (responsive), stacked, or side-by-side. */
  statsLayout?: PiholeStatsLayout;
  // Legacy fields — ignored when sections is set
  showSystemHealth?: boolean;
  showBlocklistCount?: boolean;
  displayMode?: string;
}

/** Resolve active sections, supporting legacy configs. */
function resolveSections(cfg: PiholeDisplayConfig): Set<PiholeSection> {
  if (cfg.sections && cfg.sections.length > 0) return new Set(cfg.sections);
  // Legacy migration
  const s = new Set<PiholeSection>(['queries']);
  if (cfg.displayMode === 'controls') return new Set<PiholeSection>(['controls']);
  if (cfg.displayMode === 'stats') {
    if (cfg.showSystemHealth !== false) s.add('system');
    return s;
  }
  // 'all' or undefined
  s.add('controls');
  if (cfg.showSystemHealth !== false) s.add('system');
  return s;
}

// ─── Duration options ───────────────────────────────────────────────────────

const DISABLE_DURATIONS = [
  { label: '5 min', seconds: 300 },
  { label: '15 min', seconds: 900 },
  { label: '30 min', seconds: 1800 },
  { label: 'Indefinite', seconds: 0 },
] as const;

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Short count: `950`, `12.3K`, `4.5M`, `1.2B`. Rounds up to the next unit rather than showing `1000.0K`. */
function formatNumber(n: number): string {
  if (n >= 999_950_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 999_950) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function formatLoad(load: [number, number, number]): string {
  return load.map((v) => v.toFixed(2)).join(' / ');
}

// ─── Stat row component ─────────────────────────────────────────────────────

function StatRow({
  icon: Icon,
  label,
  value,
  sub,
  iconColor,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  iconColor?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 py-1">
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor ?? 'text-muted-foreground'}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-xs text-foreground" title={label}>{label}</span>
      <span className="shrink-0 whitespace-nowrap text-xs font-semibold tabular-nums text-foreground">{value}</span>
      {sub && <span className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}

// ─── Compact stat row for small cells ───────────────────────────────────────

function CompactStatRow({
  icon: Icon,
  value,
  iconColor,
}: {
  icon: LucideIcon;
  value: string;
  iconColor?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 py-0.5">
      <Icon className={`h-3 w-3 shrink-0 ${iconColor ?? 'text-muted-foreground'}`} />
      <span className="truncate text-xs font-semibold tabular-nums text-foreground">{value}</span>
    </div>
  );
}

// ─── Controls-only panel ────────────────────────────────────────────────────

function ControlsPanel({
  stats,
  isAdmin,
  showDurations,
  onShowDurations,
  onDisable,
  widgetId,
}: {
  stats: { blocking: 'enabled' | 'disabled'; timer: number | null };
  isAdmin: boolean;
  showDurations: boolean;
  onShowDurations: (show: boolean) => void;
  onDisable: (seconds: number) => void;
  widgetId: string;
}) {
  const setBlocking = usePiholeSetBlocking();
  const isBlocking = stats.blocking === 'enabled';

  const handleEnable = () => {
    setBlocking.mutate({ widgetId, action: 'enable' });
    onShowDurations(false);
  };

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      {/* Pi-hole logo */}
      <img src={cdnIconUrl('pi-hole')} alt="Pi-hole" className="h-20 w-20 rounded object-contain" />

      {/* Status + action side by side */}
      <div className="flex items-center gap-2.5">
        <span className="relative flex h-3 w-3 shrink-0">
          {isBlocking && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success-fg opacity-50" />
          )}
          <span className={`relative inline-flex h-3 w-3 rounded-full ${isBlocking ? 'bg-success-fg' : 'bg-danger-fg'}`} />
        </span>
        <span className={`text-sm font-semibold ${isBlocking ? 'text-success-fg' : 'text-danger-fg'}`}>
          {isBlocking ? 'Active' : 'Disabled'}
        </span>

        {isAdmin && !showDurations && (
          <>
            {setBlocking.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            ) : isBlocking ? (
              <Button size="sm" variant="ghost" className="h-6 px-2.5 text-xs text-danger-fg hover:bg-danger/10 hover:text-danger-fg" onClick={() => onShowDurations(true)}>Disable</Button>
            ) : (
              <Button size="sm" variant="ghost" className="h-6 px-2.5 text-xs text-success-fg hover:bg-success/10 hover:text-success-fg" onClick={handleEnable}>Enable</Button>
            )}
          </>
        )}
      </div>

      {/* Timer when disabled */}
      {!isBlocking && stats.timer != null && stats.timer > 0 && (
        <span className="text-xs tabular-nums text-muted-foreground">{formatClock(Math.round(stats.timer))}</span>
      )}

      {/* Duration picker */}
      {isAdmin && showDurations && (
        <div role="group" aria-label="Disable blocking for" className="flex flex-wrap items-center justify-center gap-1.5">
          {DISABLE_DURATIONS.map((d) => (
            <Button key={d.label} size="sm" variant="outline" className="touch-target h-auto px-2 border-border-strong text-xs text-foreground hover:bg-accent" onClick={() => onDisable(d.seconds)}>{d.label}</Button>
          ))}
          <Button size="sm" variant="ghost" aria-label="Cancel" className="touch-target h-auto px-1.5 text-muted-foreground hover:text-foreground" onClick={() => onShowDurations(false)}><X className="h-3.5 w-3.5" aria-hidden="true" /></Button>
        </div>
      )}
    </div>
  );
}

export function PiholeWidget({ widget }: WidgetDisplayProps) {
  const isPublicView = useIsPublicView();
  const displayConfig = (widget.config ?? {}) as PiholeDisplayConfig;
  const sections = resolveSections(displayConfig);
  const hasControls = sections.has('controls') && !isPublicView;
  const hasSystem = sections.has('system');
  const hasQueries =
    sections.has('queries') ||
    (isPublicView && sections.has('controls') && !sections.has('system'));
  const statsLayout = displayConfig.statsLayout ?? 'auto';
  const widgetId = widget.id;
  const [showDurations, setShowDurations] = useState(false);

  // Compact mode detection via container width
  const containerRef = useRef<HTMLDivElement>(null);
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setIsCompact(entry.contentRect.width <= 200);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const configQuery = usePiholeConfig(isPublicView ? '' : widgetId);
  const piConfig = configQuery.data;
  const pollInterval = piConfig?.pollIntervalSec ?? 30;
  // Stats and system data are requested only once the instance is configured.
  const statsWidgetId = !isPublicView && piConfig ? widgetId : '';
  const privateStats = usePiholeStats(statsWidgetId, pollInterval);
  const privateHealth = usePiholeSystemHealth(statsWidgetId, hasSystem ? pollInterval : 0);
  const configMissing =
    configQuery.error instanceof ApiRequestError && configQuery.error.status === 404;
  const publicQuery = usePublicWidgetSnapshot<{
    stats: PiholeStats;
    system: PiholeSystemHealth;
  }>(widgetId, widget.type, isPublicView);
  const stats = isPublicView ? publicQuery.data?.data.stats : privateStats.data;
  const health = isPublicView ? publicQuery.data?.data.system : privateHealth.data;
  const isLoading = isPublicView ? publicQuery.isLoading : privateStats.isLoading;
  const isError = isPublicView ? publicQuery.isError : privateStats.isError;
  const { user } = useBootstrap();
  const isAdmin = !isPublicView && user?.role === 'admin';
  const setBlocking = usePiholeSetBlocking();

  const isStale = isError && !!stats;

  const handleDisable = (seconds: number) => {
    const payload: { widgetId: string; action: 'enable' | 'disable'; duration?: number } = {
      widgetId,
      action: 'disable',
    };
    if (seconds) payload.duration = seconds;
    setBlocking.mutate(payload);
    setShowDurations(false);
  };

  if (!isPublicView && configQuery.isLoading) {
    return (
      <div ref={containerRef} className="h-full">
        <WidgetState kind="loading" message="Loading Pi-hole…" />
      </div>
    );
  }

  if (!isPublicView && configQuery.isError && !configMissing) {
    return (
      <div ref={containerRef} className="h-full">
        <WidgetState
          kind="error"
          message="Couldn’t load Pi-hole settings"
          onRetry={() => void configQuery.refetch()}
          retrying={configQuery.isFetching}
        />
      </div>
    );
  }

  // Not configured
  if (!isPublicView && !piConfig) {
    return (
      <div ref={containerRef} className="h-full">
        <WidgetState
          kind="unconfigured"
          icon={Shield}
          message="No Pi-hole set up"
          detail="Open widget settings to connect one."
        />
      </div>
    );
  }

  // Error
  if (isError && !stats) {
    return (
      <div ref={containerRef} className="h-full">
        <WidgetState
          kind="error"
          message="Couldn’t reach Pi-hole"
          onRetry={() => void (isPublicView ? publicQuery.refetch() : privateStats.refetch())}
          retrying={isPublicView ? publicQuery.isFetching : privateStats.isFetching}
        />
      </div>
    );
  }

  if (isLoading && !stats) {
    return (
      <div ref={containerRef} className="h-full">
        <WidgetState kind="loading" message="Loading Pi-hole stats…" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div ref={containerRef} className="h-full">
        <WidgetState kind="empty" icon={Shield} message="No Pi-hole stats yet" />
      </div>
    );
  }

  const panelCount =
    Number(hasControls) + Number(hasSystem && !!health) + Number(hasQueries);

  // ── Compact layout for small cells (≤200px) ────────────────────────────────
  if (isCompact) {
    const isBlocking = stats.blocking === 'enabled';
    return (
      <div ref={containerRef} className="flex h-full flex-col gap-1 p-1.5 overflow-hidden">
        {/* Compact controls: logo + status inline */}
        {hasControls && (
          <div className="flex items-center gap-1.5">
            <img src={cdnIconUrl('pi-hole')} alt="Pi-hole" className="h-14 w-14 rounded object-contain shrink-0" />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`inline-flex h-2.5 w-2.5 rounded-full ${isBlocking ? 'bg-success-fg' : 'bg-danger-fg'}`} />
                <span className={`text-xs font-semibold ${isBlocking ? 'text-success-fg' : 'text-danger-fg'}`}>
                  {isBlocking ? 'Active' : 'Off'}
                </span>
              </div>
              {isAdmin && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="touch-target h-auto px-1.5 text-xs w-fit mt-0.5"
                  onClick={() => {
                    if (isBlocking) {
                      setShowDurations(true);
                    } else {
                      setBlocking.mutate({ widgetId, action: 'enable' });
                    }
                  }}
                >
                  {isBlocking ? 'Disable' : 'Enable'}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Compact query stats */}
        {hasQueries && (
          <div className="flex flex-col min-w-0">
            <CompactStatRow icon={Ban} value={`${formatNumber(stats.blockedQueries)} (${stats.percentBlocked.toFixed(0)}%)`} iconColor="text-danger-fg" />
            <CompactStatRow icon={Search} value={formatNumber(stats.totalQueries)} iconColor="text-info-fg" />
            <CompactStatRow icon={Users} value={stats.uniqueClients.toString()} iconColor="text-muted-foreground" />
          </div>
        )}

        {/* Compact system stats */}
        {hasSystem && health && (
          <div className="flex flex-col min-w-0">
            {health.cpu !== null && (
              <CompactStatRow icon={Cpu} value={`${health.cpu.toFixed(0)}%`} iconColor="text-warning-fg" />
            )}
            {health.memory !== null && (
              <CompactStatRow icon={HardDrive} value={`${health.memory.toFixed(0)}%`} iconColor="text-muted-foreground" />
            )}
            {health.temp !== null && (
              <CompactStatRow icon={Thermometer} value={`${health.temp.toFixed(0)}°C`} iconColor="text-muted-foreground" />
            )}
          </div>
        )}

        {/* Compact duration picker */}
        {showDurations && (
          <div role="group" aria-label="Disable blocking for" className="flex flex-wrap gap-1">
            {DISABLE_DURATIONS.map((d) => (
              <Button key={d.label} size="sm" variant="outline" className="touch-target h-auto px-1.5 text-xs border-border-strong" onClick={() => handleDisable(d.seconds)}>{d.label}</Button>
            ))}
            <Button size="sm" variant="ghost" aria-label="Cancel" className="touch-target h-auto px-1 text-muted-foreground" onClick={() => setShowDurations(false)}><X className="h-3.5 w-3.5" aria-hidden="true" /></Button>
          </div>
        )}
      </div>
    );
  }

  // ── Standard layout ─────────────────────────────────────────────────────────
  return (
    <div ref={containerRef} className="pihole-widget flex h-full flex-col gap-2 p-2">
      {/* Staleness indicator */}
      {isStale && (
        <div className="flex items-center gap-1.5 rounded-md bg-warning/10 px-3 py-1.5 text-xs text-warning-fg">
          <AlertTriangle className="h-3.5 w-3.5" />
          Data may be stale — Pi-hole not responding
        </div>
      )}

      {/* ── All section panels ───────────────────────────────────── */}
      <div
        className="pihole-panels flex flex-1 flex-col gap-2"
        data-layout={statsLayout}
        data-panels={panelCount}
      >
        {/* Controls panel */}
        {hasControls && (
          <div className="pihole-panel widget-panel flex flex-1 flex-col items-center justify-center rounded-lg border px-3.5 py-2.5">
            <ControlsPanel
              stats={stats}
              isAdmin={isAdmin}
              showDurations={showDurations}
              onShowDurations={setShowDurations}
              onDisable={handleDisable}
              widgetId={widgetId}
            />
          </div>
        )}

        {/* System panel */}
        {hasSystem && health && (
          <div className="pihole-panel pihole-stat-panel widget-panel flex-1 rounded-lg border px-3.5 py-2.5">
            <p className="mb-1.5 truncate text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              System
            </p>
            <div className="pihole-stats">
              {health.cpu !== null && (
                <StatRow icon={Cpu} label="CPU" value={`${health.cpu.toFixed(1)}%`} iconColor="text-warning-fg" />
              )}
              {health.memory !== null && (
                <StatRow icon={HardDrive} label="Memory" value={`${health.memory.toFixed(1)}%`} iconColor="text-muted-foreground" />
              )}
              {health.temp !== null && (
                <StatRow icon={Thermometer} label="Temp" value={`${health.temp.toFixed(1)}°C`} iconColor="text-muted-foreground" />
              )}
              {health.load !== null && (
                <StatRow icon={Gauge} label="Load" value={formatLoad(health.load)} iconColor="text-muted-foreground" />
              )}
              {health.uptime !== null && (
                <StatRow icon={Clock} label="Uptime" value={formatUptime(health.uptime)} iconColor="text-success-fg" />
              )}
            </div>
          </div>
        )}

        {/* Query Stats panel */}
        {hasQueries && (
          <div className="pihole-panel pihole-stat-panel widget-panel flex-1 rounded-lg border px-3.5 py-2.5">
            <p className="mb-1.5 truncate text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Query Stats
            </p>
            <div className="pihole-stats">
              <StatRow icon={Search} label="Total Queries" value={formatNumber(stats.totalQueries)} iconColor="text-info-fg" />
              <StatRow icon={Ban} label="Blocked" value={formatNumber(stats.blockedQueries)} iconColor="text-danger-fg" />
              <StatRow icon={Percent} label="Blocked %" value={`${stats.percentBlocked.toFixed(1)}%`} iconColor="text-warning-fg" />
              <StatRow icon={Users} label="Clients" value={stats.uniqueClients.toString()} iconColor="text-muted-foreground" />
              {displayConfig.showBlocklistCount !== false && (
                <StatRow icon={ListFilter} label="Blocklist" value={formatNumber(stats.domainsOnBlocklist)} iconColor="text-muted-foreground" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
