/**
 * 002: Widget type discriminator — resolves widget type via registry.
 *
 * FR-027: System supports multiple widget types via extensible registry.
 */

import { Suspense } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { WidgetView } from '../state/dashboards.js';
import { widgetRegistry } from './widgets/registry.js';
import { WidgetErrorBoundary } from './WidgetErrorBoundary.js';
import { Skeleton } from './ui/skeleton.js';

interface WidgetRendererProps {
  widget: WidgetView;
}

export function WidgetRenderer({ widget }: WidgetRendererProps) {
  const definition = widgetRegistry.get(widget.type);

  if (!definition) {
    return (
      <div className="flex items-center gap-2 p-2 text-xs text-muted-foreground">
        <AlertTriangle className="h-4 w-4 text-status-warning" />
        <span>Unknown widget type: {widget.type}</span>
      </div>
    );
  }

  const { DisplayComponent } = definition;
  return (
    <WidgetErrorBoundary widgetLabel={definition.displayName} resetKey={configKey(widget.config)}>
      {/* Widget code is a per-type chunk; a failed fetch lands in the boundary. */}
      <Suspense fallback={<WidgetTileSkeleton />}>
        <DisplayComponent widget={widget} />
      </Suspense>
    </WidgetErrorBoundary>
  );
}

function WidgetTileSkeleton() {
  return (
    <div className="h-full min-h-16 w-full p-1" data-testid="widget-skeleton" aria-hidden>
      <Skeleton className="h-full min-h-14 w-full rounded-md" />
    </div>
  );
}

function configKey(config: unknown): string {
  try {
    return JSON.stringify(config) ?? '';
  } catch {
    return '';
  }
}
