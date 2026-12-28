import { useState, type ReactElement } from 'react';
import type { TodoItem } from '../types/todo.js';
import { ApiRequestError } from '../lib/apiClient.js';
import { useCreateItem, useUpdateItem } from '../state/todoHooks.js';
import { Button } from './ui/button.js';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog.js';
import { Input } from './ui/input.js';
import { Textarea } from './ui/textarea.js';

export function taskError(error: unknown) {
  return error instanceof ApiRequestError && error.status < 500
    ? error.message : 'Could not confirm the change. Check the list before retrying.';
}

interface Props {
  children: ReactElement;
  microsoft: boolean;
  listName: string;
  listId: string;
  item?: TodoItem;
  initialTitle?: string;
  onAdded?: () => void;
}

export function TodoTaskEditor({ children, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={value => { if (!saving) setOpen(value); }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      {open && <TaskForm {...props} saving={saving} setSaving={setSaving} close={() => setOpen(false)} />}
    </Dialog>
  );
}

function TaskForm({ item, initialTitle, microsoft, listName, listId, onAdded, saving, setSaving, close }:
  Omit<Props, 'children'> & { saving: boolean; setSaving: (value: boolean) => void; close: () => void }) {
  const [original] = useState(item);
  const create = useCreateItem();
  const update = useUpdateItem();
  const [error, setError] = useState('');

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const title = (form.get('title') as string).trim();
    const notes = form.get('notes') as string;
    const day = form.get('dueDate') as string;
    const dueDate = day ? day + 'T00:00:00.000Z' : '';
    const priority = Number(form.get('priority'));
    if (!title) {
      setError('Enter a task title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (original) {
        // Avoid overwriting unrelated phone edits received while the dialog was open.
        const changes = {
          ...(title !== original.title && { title }),
          ...(notes !== (original.notes ?? '') && { notes: notes || null }),
          ...(day !== (original.dueDate?.slice(0, 10) ?? '') && { dueDate: dueDate || null }),
          ...(priority !== (original.priority ?? 0) && { priority }),
        };
        if (Object.keys(changes).length) await update.mutateAsync({ id: original.id, ...changes });
      } else {
        await create.mutateAsync({ listId, title, priority, ...(notes && { notes }), ...(dueDate && { dueDate }) });
        onAdded?.();
      }
      close();
    } catch (err) {
      setError(taskError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogTitle>{original ? 'Edit task' : 'Add task'}</DialogTitle>
      <DialogDescription className="break-words">{listName}{microsoft && ' · Microsoft To Do'}</DialogDescription>
      <form onSubmit={event => void save(event)}>
        <fieldset disabled={saving} className="grid min-w-0 gap-4 text-sm">
          <label className="grid gap-1">Title
            <Input className="min-h-11" name="title" required maxLength={500} defaultValue={original?.title ?? initialTitle} />
          </label>
          <label className="grid gap-1">Notes
            <Textarea name="notes" maxLength={5000} defaultValue={original?.notes ?? ''} />
          </label>
          <label className="grid min-w-0 gap-1">Due date
            <Input className="min-h-11 min-w-0" name="dueDate" type="date" defaultValue={original?.dueDate?.slice(0, 10)} />
          </label>
          <label className="grid gap-1">{microsoft ? 'Importance' : 'Priority'}
            <select name="priority" defaultValue={original?.priority ?? 0}
              className="min-h-11 rounded-md border border-input bg-background px-3 text-base">
              <option value="0">{microsoft ? 'Normal' : 'None'}</option>
              <option value="1">Low</option>
              {!microsoft && <option value="2">Medium</option>}
              <option value="3">High</option>
            </select>
          </label>
          {error && <p role="alert" className="text-danger-fg">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="min-h-11" onClick={close}>Cancel</Button>
            <Button type="submit" className="min-h-11">{saving ? 'Saving…' : original ? 'Save changes' : 'Add task'}</Button>
          </div>
        </fieldset>
      </form>
    </DialogContent>
  );
}
