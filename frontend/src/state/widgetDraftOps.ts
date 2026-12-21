/**
 * Pure draft helpers shared by layout edit mode and the live tile editor (#20).
 */

import { generateUUID } from '../lib/uuid.js';
import type { PlaceholderView } from './dashboards.js';
import type { PlaceholderDraft, WidgetDraft } from './useEditMode.js';
import type { PublicVisibility } from './widgetVisibility.js';

export function toPlaceholderDraft(ph: PlaceholderView): PlaceholderDraft {
  return {
    persistedId: ph.id,
    stableKey: ph.stableKey,
    x: ph.x,
    y: ph.y,
    w: ph.w,
    h: ph.h,
    borderColor: ph.borderColor,
    borderSize: ph.borderSize,
    showBorder: ph.showBorder,
    title: ph.title,
    showTitle: ph.showTitle,
    titleStyle: ph.titleStyle ?? 'header',
    childLayout: ph.childLayout ?? 'stacked',
    opacity: ph.opacity,
    backgroundStyle: ph.backgroundStyle ?? 'solid',
    backgroundColor: ph.backgroundColor ?? null,
    widgets: ph.widgets.map((w) => ({
      persistedId: w.id,
      draftId: w.id,
      type: w.type,
      orderIndex: w.orderIndex,
      configJson: typeof w.config === 'string' ? w.config : JSON.stringify(w.config ?? {}),
      publicVisibility: w.publicVisibility ?? 'hidden',
    })),
    layouts: ph.layouts,
  };
}

export function toWidgetPayload(widgets: readonly WidgetDraft[]) {
  return widgets.map((w) => ({
    id: w.persistedId,
    type: w.type,
    orderIndex: w.orderIndex,
    configJson: w.configJson,
    publicVisibility: w.publicVisibility,
  }));
}

export function addWidgetDraft(
  widgets: WidgetDraft[],
  type: string,
  initialConfig: Record<string, unknown>,
): WidgetDraft[] {
  return [
    ...widgets,
    {
      draftId: generateUUID(),
      type,
      orderIndex: widgets.length,
      configJson: JSON.stringify(initialConfig),
      publicVisibility: 'hidden',
    },
  ];
}

export function removeWidgetDraft(widgets: WidgetDraft[], draftId: string): WidgetDraft[] {
  return widgets.filter((w) => w.draftId !== draftId).map((w, i) => ({ ...w, orderIndex: i }));
}

export function reorderWidgetDrafts(widgets: WidgetDraft[], orderedDraftIds: string[]): WidgetDraft[] {
  // Only apply a permutation of the same ids, so a stale list can't drop widgets.
  const currentIds = new Set(widgets.map((w) => w.draftId));
  const newIds = new Set(orderedDraftIds);
  if (currentIds.size !== newIds.size || [...currentIds].some((id) => !newIds.has(id))) {
    return widgets;
  }
  const byId = new Map(widgets.map((w) => [w.draftId, w]));
  return orderedDraftIds.map((id) => byId.get(id)!).map((w, i) => ({ ...w, orderIndex: i }));
}

export function setWidgetDraftConfig(
  widgets: WidgetDraft[],
  draftId: string,
  config: Record<string, unknown>,
): WidgetDraft[] {
  return widgets.map((w) => (w.draftId === draftId ? { ...w, configJson: JSON.stringify(config) } : w));
}

export function setWidgetDraftVisibility(
  widgets: WidgetDraft[],
  draftId: string,
  publicVisibility: PublicVisibility,
): WidgetDraft[] {
  return widgets.map((w) => (w.draftId === draftId ? { ...w, publicVisibility } : w));
}
