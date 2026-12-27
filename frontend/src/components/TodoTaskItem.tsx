/**
 * T009 (005): TodoTaskItem — single task row with checkbox, title, badges.
 */

import { Trash2 } from 'lucide-react';
import { cn } from '../lib/utils.js';
import type { TodoItem } from '../types/todo.js';

const PRIORITY_BADGES: Record<number, { label: string; className: string } | undefined> = {
  3: { label: '!!!', className: 'bg-danger/15 text-danger-fg' },
  2: { label: '!!', className: 'bg-warning/15 text-warning-fg' },
  1: { label: '!', className: 'bg-info/15 text-info-fg' },
};

function dueDateBadge(dueDate: string | null) {
  if (!dueDate) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diff = Math.floor((due.getTime() - now.getTime()) / 86_400_000);

  let label: string;
  let className: string;
  if (diff < 0) {
    label = 'Overdue';
    className = 'bg-danger/15 text-danger-fg';
  } else if (diff === 0) {
    label = 'Today';
    className = 'bg-warning/15 text-warning-fg';
  } else if (diff === 1) {
    label = 'Tomorrow';
    className = 'bg-info/15 text-info-fg';
  } else {
    label = due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    className = 'bg-muted text-muted-foreground';
  }

  return (
    <span className={cn('rounded px-1.5 py-0.5 text-xs font-medium', className)}>
      {label}
    </span>
  );
}

interface TodoTaskItemProps {
  item: TodoItem;
  listColor?: string | null | undefined;
  onToggleComplete: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
}

export function TodoTaskItem({ item, listColor, onToggleComplete, onDelete }: TodoTaskItemProps) {
  const isComplete = item.completed === 1;
  const priority = PRIORITY_BADGES[item.priority];

  return (
    <div
      className={cn(
        'group relative isolate flex items-center gap-2 px-2 text-foreground before:absolute before:inset-x-0 before:inset-y-px before:-z-10 before:rounded-md before:bg-foreground/[0.06] before:transition-colors hover:before:bg-foreground/10',
        listColor && 'border-l-2',
      )}
      style={listColor ? { borderLeftColor: listColor } : undefined}
    >
      {/* Checkbox — 44×44 tap target */}
      <button
        type="button"
        className="flex h-[44px] w-[44px] shrink-0 items-center justify-center"
        onClick={() => onToggleComplete(item.id, !isComplete)}
        aria-label={isComplete ? 'Mark incomplete' : 'Mark complete'}
      >
        <span
          className={cn(
            'flex h-5 w-5 items-center justify-center rounded border-2 transition-colors',
            isComplete
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-foreground bg-background',
          )}
        >
          {isComplete && (
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M2 6l3 3 5-5" />
            </svg>
          )}
        </span>
      </button>

      {/* Title + badges */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <span
          className={cn(
            'truncate text-sm',
            isComplete && 'text-foreground/90 line-through',
          )}
        >
          {item.title}
        </span>
        {!isComplete && priority && (
          <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-xs font-medium', priority.className)}>
            {priority.label}
          </span>
        )}
        {!isComplete && dueDateBadge(item.dueDate)}
      </div>

      {/* Delete button */}
      <button
        type="button"
        className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-danger-fg group-hover:opacity-100 focus:opacity-100"
        onClick={() => onDelete(item.id)}
        aria-label="Delete task"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}
