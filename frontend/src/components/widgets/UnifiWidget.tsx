/**
 * UniFi Network Controller Widget — displays network stats from UniFi OS.
 * Two primary sections: Device (gateway info) and WAN (ISP, IPs, usage, throughput).
 */

import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import { useUnifiStats, useUnifiConfig } from '../../state/unifiHooks.js';
import type { UnifiWan, UnifiGateway } from '../../state/unifiHooks.js';
import { Wifi, Router, Globe, ArrowDown, ArrowUp, Cable, Shield, Network } from 'lucide-react';
import type { UnifiStats } from '../../state/unifiHooks.js';
import { useIsPublicView } from '../../state/publicView.js';
import { usePublicWidgetSnapshot } from '../../state/publicWidgets.js';
import { formatBytes, formatRate, formatUptime } from '../../lib/format.js';
import { ExternalLink } from '../ui/external-link.js';

// ─── Display config interface ──────────────────────────────────────────────

interface UnifiDisplayConfig {
  showDevice?: boolean;
  showWan?: boolean;
  showNetwork?: boolean;
  showClients?: boolean;
  showDevices?: boolean;
  showWifi?: boolean;
  showIps?: boolean;
  showHealth?: boolean;
  layout?: 'stacked' | 'grid';
  sectionOrder?: string[];
  ispDomain?: string;
}

// ─── Device Section (Gateway) ──────────────────────────────────────────────

function DeviceSection({ gateway, consoleUrl }: { gateway: UnifiGateway; consoleUrl?: string | undefined }) {
  return (
    <div className="rounded-lg border border-border/50 bg-muted/30 widget-panel p-3">
      {/* Header: device name + console link */}
      <div className="flex items-center gap-2 mb-2">
        <Router className="h-4 w-4 text-muted-foreground" />
        <span className="font-semibold text-sm">{gateway.name}</span>
        {consoleUrl && (
          <ExternalLink
            href={consoleUrl}
            srHint={false}
            aria-label={`Open ${gateway.name} console (opens in a new tab)`}
            title="Open console"
            className="-m-2 ml-auto inline-flex min-h-8 min-w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            iconClassName="h-3.5 w-3.5"
          />
        )}
      </div>

      {/* Client counts */}
      <div className="flex items-center gap-4 mb-2 text-[11px]">
        <span className="flex items-center gap-1 text-muted-foreground">
          <Wifi className="h-3 w-3" /> {gateway.wirelessClients} wireless
        </span>
        <span className="flex items-center gap-1 text-muted-foreground">
          <Cable className="h-3 w-3" /> {gateway.wiredClients} wired
        </span>
        <span className="text-muted-foreground ml-auto">{gateway.totalClients} total</span>
      </div>

      {/* Device details grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[11px]">
        <div className="flex gap-1.5">
          <span className="text-muted-foreground whitespace-nowrap">Gateway</span>
          <span className="font-mono ml-auto text-right">{gateway.lanIp || '—'}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-muted-foreground">Uptime</span>
          <span className="ml-auto text-right">{formatUptime(gateway.uptime)}</span>
        </div>
        <div className="flex gap-1.5">
          <span className="text-muted-foreground">Network</span>
          <span className="ml-auto text-right">v{gateway.version}</span>
        </div>
        {gateway.osVersion && (
          <div className="flex gap-1.5">
            <span className="text-muted-foreground">UniFi OS</span>
            <span className="ml-auto text-right">v{gateway.osVersion}</span>
          </div>
        )}
      </div>

      {/* CPU / Mem / IDPS — compact footer */}
      <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-2 pt-2 border-t border-border/30 text-[10px] text-muted-foreground">
        {gateway.cpu != null && <span>CPU {Math.round(gateway.cpu)}%</span>}
        {gateway.mem != null && <span>MEM {Math.round(gateway.mem)}%</span>}
        {gateway.temp != null && <span>{Math.round(gateway.temp)}°C</span>}
        {gateway.idps && (
          <span className="flex items-center gap-1">
            <Shield className="h-3 w-3 text-warning-fg" />
            IDPS: {gateway.idps.blocked} blocked
          </span>
        )}
      </div>

    </div>
  );
}

// ─── Network Section (WiFi + VPN) ──────────────────────────────────────────

function NetworkSection({ gateway }: { gateway: UnifiGateway }) {
  if (gateway.wifiNetworks.length === 0 && gateway.vpnSubnets.length === 0) return null;
  return (
    <div className="rounded-lg border border-border/50 bg-muted/30 widget-panel p-3">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <Network className="h-4 w-4 text-muted-foreground" />
        <span className="font-semibold text-sm">Networks</span>
        <span className="ml-auto text-muted-foreground text-[10px]">
          {gateway.wifiNetworks.length + gateway.vpnSubnets.length} configured
        </span>
      </div>
      <div className="flex flex-col gap-0.5 text-[11px]">
        {gateway.wifiNetworks.map((w) => (
          <div key={w.name} className="flex items-center gap-1.5">
            <Wifi className="h-3 w-3 text-muted-foreground shrink-0" />
            <span className="truncate">{w.name}</span>
            <span className="text-muted-foreground text-[10px]">({w.bands})</span>
            <span className="text-muted-foreground">· {w.clients}</span>
            <span className="ml-auto text-muted-foreground font-mono text-[10px]">{w.subnet || ''}</span>
          </div>
        ))}
        {gateway.vpnSubnets.map((v) => (
          <div key={v.name} className="flex items-center gap-1.5">
            <Shield className="h-3 w-3 text-success-fg shrink-0" />
            <span>{v.type}</span>
            <span className="ml-auto text-muted-foreground font-mono text-[10px]">{v.subnet || ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── WAN Section ───────────────────────────────────────────────────────────

function WanSection({ wan, ispDomainOverride }: { wan: UnifiWan; ispDomainOverride?: string | undefined }) {
  const domain = ispDomainOverride || wan.ispDomain;
  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${domain}&sz=32`
    : null;

  return (
    <div className="rounded-lg border border-border/50 bg-muted/30 widget-panel p-3">
      {/* ISP header with logo */}
      <div className="flex items-center gap-2 mb-2">
        {faviconUrl ? (
          <img src={faviconUrl} alt="" className="h-4 w-4 rounded-sm" />
        ) : (
          <Globe className="h-4 w-4 text-muted-foreground" />
        )}
        <span className="font-semibold text-sm">{wan.isp || 'WAN'}</span>
        <span className="ml-auto flex items-center gap-1 text-success-fg text-[10px]">
          <span className="h-1.5 w-1.5 rounded-full bg-success-fg" />
          Connected
        </span>
      </div>

      {/* IPs */}
      <div className="flex flex-col gap-0.5 mb-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground w-8 shrink-0">IPv4</span>
          <span className="font-mono font-semibold">{wan.ip || '—'}</span>
        </div>
        {wan.ipv6.map((addr, i) => (
          <div key={i} className="flex items-center gap-2 overflow-hidden">
            <span className="text-muted-foreground w-8 shrink-0">{i === 0 ? 'IPv6' : ''}</span>
            <span className="font-mono text-[10px] truncate">{addr}</span>
          </div>
        ))}
      </div>

      {/* Monthly Data Usage — only show if data available */}
      {(wan.monthlyRx > 0 || wan.monthlyTx > 0) && (
        <div className="mb-2 p-2 rounded bg-muted/50 border border-border/30">
          <div className="text-[10px] text-muted-foreground mb-1">Monthly Usage</div>
          <div className="flex gap-4 text-[11px]">
            <span className="flex items-center gap-1">
              <ArrowDown className="h-3 w-3 text-info-fg" />
              {formatBytes(wan.monthlyRx)}
            </span>
            <span className="flex items-center gap-1">
              <ArrowUp className="h-3 w-3 text-warning-fg" />
              {formatBytes(wan.monthlyTx)}
            </span>
            <span className="ml-auto text-muted-foreground">
              {formatBytes(wan.monthlyRx + wan.monthlyTx)} total
            </span>
          </div>
        </div>
      )}

      {/* Throughput */}
      <div className="flex gap-4 text-[11px]">
        <span className="flex items-center gap-1">
          <ArrowDown className="h-3 w-3 text-info-fg" />
          {formatRate(wan.rxRate)}
        </span>
        <span className="flex items-center gap-1">
          <ArrowUp className="h-3 w-3 text-warning-fg" />
          {formatRate(wan.txRate)}
        </span>
        <span className="ml-auto text-muted-foreground text-[10px]">
          Up {formatUptime(wan.uptime)}
        </span>
      </div>
    </div>
  );
}

// ─── Main Widget ───────────────────────────────────────────────────────────

export function UnifiWidget({ widget }: WidgetDisplayProps) {
  const isPublicView = useIsPublicView();
  const { data: config } = useUnifiConfig(isPublicView ? undefined : widget.id);
  const privateQuery = useUnifiStats(
    !isPublicView && config?.configured ? widget.id : undefined,
    config?.pollIntervalSec,
  );
  const publicQuery = usePublicWidgetSnapshot<UnifiStats>(
    widget.id,
    widget.type,
    isPublicView,
  );
  const stats = isPublicView ? publicQuery.data?.data : privateQuery.data;
  const isLoading = isPublicView ? publicQuery.isLoading : privateQuery.isLoading;
  const isError = isPublicView ? publicQuery.isError : privateQuery.isError;
  const activeQuery = isPublicView ? publicQuery : privateQuery;

  const displayConfig = (widget.config ?? {}) as UnifiDisplayConfig;
  const showDevice = displayConfig.showDevice !== false;
  const showWan = displayConfig.showWan !== false;
  const showNetwork = displayConfig.showNetwork !== false;
  const layout = displayConfig.layout ?? 'stacked';
  const sectionOrder = displayConfig.sectionOrder ?? ['device', 'wan', 'network'];

  if (!isPublicView && !config?.configured) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={Router}
        message="No UniFi controller set up"
        detail="Open widget settings to connect one."
      />
    );
  }

  if (isError && !stats) {
    return (
      <WidgetState
        kind="error"
        message="Couldn’t reach the UniFi controller"
        onRetry={() => void activeQuery.refetch()}
        retrying={activeQuery.isFetching}
      />
    );
  }

  if (isLoading && !stats) {
    return <WidgetState kind="loading" message="Loading network data…" />;
  }

  if (!stats) {
    return <WidgetState kind="empty" icon={Router} message="No network data yet" />;
  }

  const consoleUrl = isPublicView ? undefined : config?.baseUrl;
  const isGrid = layout === 'grid';

  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto scrollbar-hide p-3 text-xs">
      <div className={`flex-1 ${isGrid ? 'grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2 place-content-center' : 'flex flex-col justify-center gap-2'}`}>
        {sectionOrder.map((section) => {
          if (section === 'device' && showDevice && stats.gateway) {
            return <DeviceSection key="device" gateway={stats.gateway} consoleUrl={consoleUrl} />;
          }
          if (section === 'wan' && showWan && stats.wan) {
            return <WanSection key="wan" wan={stats.wan} ispDomainOverride={displayConfig.ispDomain} />;
          }
          if (section === 'network' && showNetwork && stats.gateway) {
            return <NetworkSection key="network" gateway={stats.gateway} />;
          }
          return null;
        })}
      </div>
    </div>
  );
}
