/**
 * 002 Phase 5 (US3): Widget list editor with reorder and delete.
 *
 * Reordering uses Move up / Move down buttons, the same pattern as the
 * settings lists, so it works with touch, mouse and keyboard without a
 * drag-and-drop library (#51).
 *
 * FR-004: Delete widgets with confirmation.
 */

import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Settings, Trash2, Plus } from 'lucide-react';
import { Button } from '../ui/button.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog.js';
import type { WidgetDraft } from '../../state/useEditMode.js';
import { widgetRegistry } from './registry.js';
import { Badge } from '../ui/badge.js';
import {
  INTRINSIC_PUBLIC_WIDGET_TYPES,
  visibilityLabel,
} from '../../state/widgetVisibility.js';

interface WidgetListEditorProps {
  widgets: WidgetDraft[];
  onReorder: (orderedDraftIds: string[]) => void;
  onDelete: (draftId: string) => void;
  onConfigure: (draftId: string) => void;
  onAddWidget: () => void;
}

export function WidgetListEditor({
  widgets,
  onReorder,
  onDelete,
  onConfigure,
  onAddWidget,
}: WidgetListEditorProps) {
  const [deleteTarget, setDeleteTarget] = useState<WidgetDraft | null>(null);

  const listRef = useRef<HTMLUListElement>(null);
  const [announcement, setAnnouncement] = useState('');

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= widgets.length) return;
    const ordered = [...widgets];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved!);
    onReorder(ordered.map((w) => w.draftId));
    const name = widgetRegistry.get(moved!.type)?.displayName ?? moved!.type;
    setAnnouncement(`${name} moved to position ${target + 1} of ${widgets.length}`);
    // Keep focus on the moved row; at either end the pressed button becomes
    // disabled, so fall back to the opposite one.
    requestAnimationFrame(() => {
      const row = Array.from(listRef.current?.children ?? []).find(
        (el) => el.getAttribute('data-draft-id') === moved!.draftId,
      );
      const preferred = row?.querySelector<HTMLButtonElement>(
        `[data-move="${direction === -1 ? 'up' : 'down'}"]`,
      );
      const fallback = row?.querySelector<HTMLButtonElement>(
        `[data-move="${direction === -1 ? 'down' : 'up'}"]`,
      );
      (preferred && !preferred.disabled ? preferred : fallback)?.focus();
    });
  }

  function confirmDelete() {
    if (deleteTarget) {
      onDelete(deleteTarget.draftId);
      setDeleteTarget(null);
    }
  }

  if (widgets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-6">
        <p className="text-sm text-muted-foreground">No widgets — add one from the picker</p>
        <Button variant="outline" size="sm" onClick={onAddWidget}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Widget
        </Button>
      </div>
    );
  }

  return (
    <>
      <ul ref={listRef} className="flex flex-col gap-1" aria-label="Widgets in this placeholder">
        {widgets.map((widget, index) => {
          const def = widgetRegistry.get(widget.type);
          const Icon = def?.icon;
          const name = def?.displayName ?? widget.type;

          return (
            <li
              key={widget.draftId}
              data-draft-id={widget.draftId}
              className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1.5"
            >
              {Icon && <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
              <span className="flex-1 truncate text-sm">{name}</span>
              {INTRINSIC_PUBLIC_WIDGET_TYPES.has(widget.type) ? (
                <Badge variant="info" className="hidden sm:inline-flex">Public</Badge>
              ) : widget.publicVisibility !== 'hidden' ? (
                <Badge variant="warning" className="hidden sm:inline-flex">
                  {visibilityLabel(widget.publicVisibility)}
                </Badge>
              ) : null}
              {widgets.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground"
                    data-move="up"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${name} up`}
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground"
                    data-move="down"
                    onClick={() => move(index, 1)}
                    disabled={index === widgets.length - 1}
                    aria-label={`Move ${name} down`}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
              {def?.ConfigFormComponent && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => onConfigure(widget.draftId)}
                  aria-label={`Configure ${name}`}
                >
                  <Settings className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-status-danger hover:text-status-danger"
                onClick={() => setDeleteTarget(widget)}
                aria-label={`Delete ${name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="mt-2">
        <Button variant="outline" size="sm" onClick={onAddWidget}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Widget
        </Button>
      </div>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Widget</AlertDialogTitle>
            <AlertDialogDescription>
              Remove this {widgetRegistry.get(deleteTarget?.type ?? '')?.displayName ?? 'widget'}? This action will take effect when you save the layout.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
