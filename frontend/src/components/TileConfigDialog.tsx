/**
 * #20: Configure one tile without entering layout edit mode.
 *
 * Shared by the live dashboard tiles and Settings → Widgets. Loads the dialog
 * chunk on first use and saves through the tile config endpoint.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import type { PlaceholderView } from '../state/dashboards.js';
import { isStaleSave, useTileConfig } from '../state/useTileConfig.js';
import { ChunkErrorBoundary } from './ChunkErrorBoundary.js';

const PlaceholderConfigDialog = lazy(() =>
  import('./PlaceholderConfigDialog.js').then((m) => ({ default: m.PlaceholderConfigDialog })),
);

interface TileConfigDialogProps {
  dashboardId: string | null;
  /** The tile to configure; `null` closes the dialog. */
  placeholder: PlaceholderView | null;
  onClose: () => void;
}

export function TileConfigDialog({ dashboardId, placeholder, onClose }: TileConfigDialogProps) {
  const tile = useTileConfig(dashboardId);
  const { begin, end } = tile;
  const open = placeholder !== null && tile.draft !== null;
  // Stay mounted after the first open so the close animation can run.
  const [mounted, setMounted] = useState(false);
  if (placeholder && !mounted) setMounted(true);

  const key = placeholder?.stableKey ?? null;
  useEffect(() => {
    if (placeholder) begin(placeholder);
    else end();
    // Start a session per opened tile, not on every refetch of the same tile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, begin, end]);

  if (!mounted) return null;

  return (
    <ChunkErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <PlaceholderConfigDialog
          mode="live"
          placeholder={tile.draft}
          open={open}
          onOpenChange={(next) => {
            if (!next) onClose();
          }}
          dashboardDirty={false}
          onSave={async (_stableKey, style) => {
            try {
              await tile.save(style);
            } catch (err) {
              if (isStaleSave(err)) onClose();
              throw err;
            }
          }}
          onRestorePlaceholder={(_key, snapshot) => tile.restore(snapshot)}
          onAddWidget={tile.addWidget}
          onRemoveWidget={tile.removeWidget}
          onReorderWidgets={tile.reorderWidgets}
          onUpdateWidgetConfig={tile.updateWidgetConfig}
          onUpdateWidgetVisibility={tile.updateWidgetVisibility}
        />
      </Suspense>
    </ChunkErrorBoundary>
  );
}
