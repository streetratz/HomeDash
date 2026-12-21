// #33: Embedding is blocked by the CSP (`frame-src 'none'`), so existing
// Iframe tiles render as a link card that opens the page in a new tab.

import { ExternalLink as ExternalLinkIcon, Globe } from 'lucide-react';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import type { IframeConfig } from '../../state/dashboards.js';
import { ExternalLink } from '../ui/external-link.js';

function safeHttpUrl(raw: string): URL | null {
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function IframeWidget({ widget }: WidgetDisplayProps) {
  const config = (widget.config ?? {}) as Partial<IframeConfig>;
  const url = safeHttpUrl(config.url ?? '');

  if (!url) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={Globe}
        message="No link set up"
        detail="Open widget settings to add a URL."
        testId="iframe-widget-empty"
      />
    );
  }

  return (
    <ExternalLink
      href={url.href}
      showIcon={false}
      srHint={false}
      data-testid="iframe-widget"
      className="group flex h-full w-full flex-col items-center justify-center gap-2 rounded-md p-3 text-center transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Globe className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
      <span className="max-w-full truncate text-sm font-medium text-foreground">{url.hostname}</span>
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        Open in new tab
        <ExternalLinkIcon className="h-3 w-3" aria-hidden="true" />
      </span>
    </ExternalLink>
  );
}
