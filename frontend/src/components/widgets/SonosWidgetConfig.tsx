/**
 * SonosWidgetConfig — Configuration form for the Sonos Music widget.
 * Shows connection status and display options.
 */

import { Speaker, Loader2, CheckCircle2 } from 'lucide-react';
import { Label } from '../ui/label.js';
import { Switch } from '../ui/switch.js';
import type { WidgetConfigFormProps } from './registry.js';
import { useSonosStatus } from '../../hooks/useSonos.js';

interface SonosFormConfig {
  showGrouping?: boolean;
  compactMode?: boolean;
}

export function SonosWidgetConfig({ config, onChange }: WidgetConfigFormProps) {
  const cfg = (config ?? {}) as SonosFormConfig;
  const { data: status, isLoading } = useSonosStatus();

  const update = (patch: Partial<SonosFormConfig>) => {
    onChange({ ...cfg, ...patch });
  };

  return (
    <div className="space-y-4">
      {/* Connection status */}
      <div className="rounded-lg border border-border bg-muted/40 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Speaker className="h-4 w-4 text-warning-fg" />
            <span className="text-sm font-medium">Sonos Speakers</span>
          </div>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          ) : status?.connected ? (
            <div className="flex items-center gap-1.5 text-xs text-success-fg">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {`${status.speakerCount ?? 0} speaker${(status.speakerCount ?? 0) !== 1 ? 's' : ''} found`}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-warning-fg">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Discovering speakers…
            </div>
          )}
        </div>

        {!isLoading && !status?.connected && (
          <p className="mt-2 text-[10px] text-muted-foreground">
            Speakers are discovered automatically via UPnP on your local network.
          </p>
        )}
      </div>

      {/* Settings link */}
      <p className="text-[10px] text-muted-foreground">
        Manage Sonos speakers and account labels in{' '}
        <a href="/settings#integrations" className="text-info-fg hover:text-info-fg/80 underline">
          Settings → Integrations
        </a>
      </p>

      {/* Display options */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Display Options
        </h4>

        <div className="flex items-center justify-between">
          <Label htmlFor="sonos-grouping" className="text-sm">
            Show room grouping
          </Label>
          <Switch
            id="sonos-grouping"
            checked={cfg.showGrouping !== false}
            onCheckedChange={(v) => update({ showGrouping: v })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label htmlFor="sonos-compact" className="text-sm">
            Compact mode
          </Label>
          <Switch
            id="sonos-compact"
            checked={cfg.compactMode ?? false}
            onCheckedChange={(v) => update({ compactMode: v })}
          />
        </div>
      </div>

      {/* Info */}
      <p className="text-[10px] text-muted-foreground">
        Controls any music service playing through Sonos — Spotify, Apple Music,
        Amazon Music, radio, and more.
      </p>
    </div>
  );
}
