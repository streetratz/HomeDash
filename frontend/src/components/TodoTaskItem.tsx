/**
 * T009 (005): TodoTaskItem — single task row with checkbox, title, badges.
 */

import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDeleteItem, useUpdateItem } from '../state/todoHooks.js';
import { TodoTaskEditor, taskError } from './TodoTaskEditor.js';
import { Button } from './ui/button.js';
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter,
  AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel,
} from './ui/alert-dialog.js';
import { cn } from '../lib/utils.js';
import type { TodoItem, TodoList } from '../types/todo.js';

const PRIORITY_BADGES: Record<number, { label: string; className: string } | undefined> = {
  3: { label: '!!!', className: 'bg-danger/15 text-danger-fg' },
  2: { label: '!!', className: 'bg-warning/15 text-warning-fg' },
  1: { label: '!', className: 'bg-info/15 text-info-fg' },
};

function dueDateBadge(dueDate: string | null) {
  if (!dueDate) return null;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dueDate.slice(0, 10) + 'T00:00:00Z');
  const diff = (due.getTime() - today) / 86_400_000;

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
    label = due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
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
  list: TodoList | undefined;
}

export function TodoTaskItem({ item, listColor, list }: TodoTaskItemProps) {
  const update = useUpdateItem();
  const remove = useDeleteItem();
  const busy = update.isPending || remove.isPending || !list;
  const isComplete = update.isPending ? update.variables.completed : item.completed === 1;
  const microsoft = list?.providerType === 'microsoft';
  const onError = (error: unknown) => { toast.error(taskError(error)); };
  const deleteTask = () => remove.mutate(item.id, { onError });
  const priority = PRIORITY_BADGES[item.priority];

  return (
    <div
      className={cn(
        'group relative isolate flex shrink-0 items-center gap-1 px-1 text-foreground before:absolute before:inset-x-0 before:inset-y-px before:-z-10 before:rounded-md before:bg-foreground/[0.06] before:transition-colors hover:before:bg-foreground/10',
        listColor && 'border-l-2',
      )}
      style={listColor ? { borderLeftColor: listColor } : undefined}
    >
      {/* Checkbox — 44×44 tap target */}
      <button
        type="button"
        className="flex h-[44px] w-[44px] shrink-0 items-center justify-center"
        disabled={busy}
        onClick={() => update.mutate({ id: item.id, completed: !isComplete }, { onError })}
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
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5">
        <span
          title={item.title}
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

      {list && (microsoft || list.providerType === 'local') && (
        <TodoTaskEditor listId={item.listId} listName={list.name} microsoft={microsoft} item={item}>
          <Button type="button" disabled={busy} variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground"
            aria-label={`Edit task: ${item.title}`} title="Edit task"><Pencil aria-hidden /></Button>
        </TodoTaskEditor>
      )}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" disabled={busy} variant="ghost" size="icon"
            className="h-11 w-11 shrink-0 text-muted-foreground hover:text-danger-fg"
            aria-label={`Delete task: ${item.title}`} title="Delete task"
            onClick={event => { if (!microsoft) { event.preventDefault(); deleteTask(); } }}>
            <Trash2 aria-hidden />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete from Microsoft To Do?</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              “{item.title}” will be removed from {list?.name} on all devices.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction className="min-h-11 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={deleteTask}>Delete task</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
