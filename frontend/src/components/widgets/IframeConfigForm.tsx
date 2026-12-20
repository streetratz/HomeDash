// T028: IframeConfigForm — URL input with validation (#33: embed options removed)

import { Label } from '../ui/label.js';
import { Input } from '../ui/input.js';
import type { WidgetConfigFormProps } from './registry.js';
import type { IframeConfig } from '../../state/dashboards.js';

export function IframeConfigForm({ config, onChange }: WidgetConfigFormProps) {
  const cfg = (config ?? {}) as Partial<IframeConfig>;
  const url = cfg.url ?? '';

  const isValidUrl = !url.trim() || /^https?:\/\//i.test(url);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="iframe-url">URL</Label>
        <Input
          id="iframe-url"
          type="url"
          value={url}
          onChange={(e) => onChange({ ...cfg, url: e.target.value })}
          placeholder="https://example.com"
        />
        {!isValidUrl && (
          <p className="text-xs text-status-danger">URL must start with http:// or https://</p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Embedding other sites is blocked for security, so this tile opens the URL in a new tab.
      </p>
    </div>
  );
}
