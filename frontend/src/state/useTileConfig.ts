/**
 * #20: edit one tile's widgets and styling outside layout edit mode.
 *
 * Holds a single-placeholder draft and saves it with
 * PUT /api/admin/dashboards/:id/placeholders/:stableKey/config, which never
 * changes geometry and rejects stale saves with 409.
 */

import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient, ApiRequestError } from '../lib/apiClient.js';
import { bootstrapKeys } from './bootstrap.js';
import { dashboardKeys, type DashboardView, type PlaceholderView } from './dashboards.js';
import type { PlaceholderDraft, WidgetDraft } from './useEditMode.js';
import type { PublicVisibility } from './widgetVisibility.js';
import {
  addWidgetDraft,
  removeWidgetDraft,
  reorderWidgetDrafts,
  setWidgetDraftConfig,
  setWidgetDraftVisibility,
  toPlaceholderDraft,
  toWidgetPayload,
} from './widgetDraftOps.js';

export type TileStyleUpdates = Pick<
  PlaceholderDraft,
  | 'title'
  | 'borderColor'
  | 'borderSize'
  | 'opacity'
  | 'backgroundStyle'
  | 'backgroundColor'
  | 'showBorder'
  | 'showTitle'
  | 'titleStyle'
  | 'childLayout'
>;

interface Session {
  draft: PlaceholderDraft;
  expectedUpdatedAt: string;
}

export function isStaleSave(err: unknown): boolean {
  return err instanceof ApiRequestError && err.status === 409;
}

export function useTileConfig(dashboardId: string | null) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);

  const begin = useCallback((placeholder: PlaceholderView) => {
    if (!placeholder.updatedAt) return;
    setSession({ draft: toPlaceholderDraft(placeholder), expectedUpdatedAt: placeholder.updatedAt });
  }, []);

  const mapWidgets = useCallback((fn: (widgets: WidgetDraft[]) => WidgetDraft[]) => {
    setSession((s) => (s ? { ...s, draft: { ...s.draft, widgets: fn(s.draft.widgets) } } : s));
  }, []);

  const restore = useCallback((snapshot: PlaceholderDraft) => {
    setSession((s) => (s ? { ...s, draft: snapshot } : s));
  }, []);

  const save = useCallback(
    async (style: TileStyleUpdates): Promise<void> => {
      if (!dashboardId || !session) throw new Error('Nothing to save');
      const { draft, expectedUpdatedAt } = session;
      try {
        const view = await apiClient.put<DashboardView>(
          `/api/admin/dashboards/${dashboardId}/placeholders/${draft.stableKey}/config`,
          { ...style, expectedUpdatedAt, widgets: toWidgetPayload(draft.widgets) },
        );
        queryClient.setQueryData(dashboardKeys.detail(dashboardId), view);
        toast.success('Widget saved');
      } catch (err) {
        if (isStaleSave(err)) {
          toast.error('This tile was changed elsewhere. Reopen it to see the latest settings.');
        } else {
          toast.error(`Save failed: ${err instanceof Error ? err.message : 'unknown error'}`);
        }
        throw err;
      } finally {
        void queryClient.invalidateQueries({ queryKey: dashboardKeys.detail(dashboardId) });
        void queryClient.invalidateQueries({ queryKey: bootstrapKeys.public });
      }
    },
    [dashboardId, queryClient, session],
  );

  const end = useCallback(() => setSession(null), []);

  return {
    draft: session?.draft ?? null,
    end,
    begin,
    restore,
    save,
    addWidget: (type: string, config: Record<string, unknown>) =>
      mapWidgets((w) => addWidgetDraft(w, type, config)),
    removeWidget: (draftId: string) => mapWidgets((w) => removeWidgetDraft(w, draftId)),
    reorderWidgets: (ids: string[]) => mapWidgets((w) => reorderWidgetDrafts(w, ids)),
    updateWidgetConfig: (draftId: string, config: Record<string, unknown>) =>
      mapWidgets((w) => setWidgetDraftConfig(w, draftId, config)),
    updateWidgetVisibility: (draftId: string, visibility: PublicVisibility) =>
      mapWidgets((w) => setWidgetDraftVisibility(w, draftId, visibility)),
  };
}
