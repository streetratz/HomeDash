/**
 * Phone edit list (#57): at phone widths edit mode shows the dashboard as an
 * ordered list instead of the 12-column canvas. Reordering writes the phone
 * (xxs) layout only, so the desktop arrangement is untouched.
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, Settings, Trash2 } from 'lucide-react';
import type { PlaceholderDraft } from '../state/useEditMode.js';
import { widgetRegistry } from './widgets/registry.js';
import { Button } from './ui/button.js';
import { resolveThemeColor } from '../lib/themeColor.js';
import { moveInOrder } from '../lib/gridFit.js';

interface PhoneEditListProps {
  drafts: readonly PlaceholderDraft[];
  /** Stable keys in phone order, top to bottom. */
  order: readonly string[];
  onReorder: (orderedKeys: readonly string[]) => void;
  onEdit: (stableKey: string) => void;
  onDelete: (stableKey: string) => void;
}

export function draftName(draft: {
  title: string | null;
  widgets: ReadonlyArray<{ type: string }>;
}): string {
  if (draft.title?.trim()) return draft.title.trim();
  const names = draft.widgets.map((w) => widgetRegistry.get(w.type)?.displayName ?? w.type);
  return names.length > 0 ? names.join(', ') : 'Empty container';
}

export function PhoneEditList({ drafts, order, onReorder, onEdit, onDelete }: PhoneEditListProps) {
  const byKey = new Map(drafts.map((d) => [d.stableKey, d]));
  const items = order.flatMap((key) => byKey.get(key) ?? []);
  const [announcement, setAnnouncement] = useState('');
  const listRef = useRef<HTMLOListElement>(null);
  const pendingFocus = useRef<{ key: string; dir: 'up' | 'down' } | null>(null);

  // Keep focus on the moved card's button; at either end, hand it to the other arrow.
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const find = (dir: string) =>
      listRef.current?.querySelector<HTMLButtonElement>(`[data-move="${pending.key}:${dir}"]`);
    const same = find(pending.dir);
    (same && !same.disabled ? same : find(pending.dir === 'up' ? 'down' : 'up'))?.focus();
  }, [order]);

  const move = (draft: PlaceholderDraft, dir: 'up' | 'down') => {
    const next = moveInOrder(order, draft.stableKey, dir === 'up' ? -1 : 1);
    if (next === order) return;
    pendingFocus.current = { key: draft.stableKey, dir };
    onReorder(next);
    setAnnouncement(`${draftName(draft)} moved to position ${next.indexOf(draft.stableKey) + 1} of ${next.length}.`);
  };

  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
        No containers yet. Use Add Container in the menu to start.
      </p>
    );
  }

  return (
    <>
      <p className="px-1 text-sm text-muted-foreground">
        Arrange the order for phones. Desktop layouts are not changed here.
      </p>
      <ol ref={listRef} className="flex flex-col gap-2" aria-label="Phone order">
        {items.map((draft, index) => {
          const name = draftName(draft);
          const exposed = draft.widgets.filter((w) => w.publicVisibility !== 'hidden').length;
          return (
            <li
              key={draft.stableKey}
              data-testid={`phone-edit-${draft.stableKey}`}
              className="flex items-center gap-2 rounded-lg border border-border bg-card p-2 pl-3 shadow-sm"
            >
              <span
                className="h-8 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: resolveThemeColor(draft.borderColor, { adaptWhite: true }) }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{name}</p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>
                    {draft.widgets.length} {draft.widgets.length === 1 ? 'widget' : 'widgets'}
                  </span>
                  {exposed > 0 && (
                    <span className="inline-flex items-center gap-1 text-warning-fg">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {exposed} public
                    </span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  data-move={`${draft.stableKey}:up`}
                  disabled={index === 0}
                  onClick={() => move(draft, 'up')}
                  aria-label={`Move ${name} up`}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  data-move={`${draft.stableKey}:down`}
                  disabled={index === items.length - 1}
                  onClick={() => move(draft, 'down')}
                  aria-label={`Move ${name} down`}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => onEdit(draft.stableKey)}
                  aria-label={`Configure ${name}`}
                >
                  <Settings className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-danger-fg hover:text-danger-fg"
                  onClick={() => onDelete(draft.stableKey)}
                  aria-label={`Delete ${name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}
