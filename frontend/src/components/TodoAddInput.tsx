/**
 * T010 (005): TodoAddInput — inline form for adding a new task.
 */

import { useState, useRef } from 'react';
import { Plus } from 'lucide-react';
import { ApiRequestError } from '../lib/apiClient.js';

interface TodoAddInputProps {
  listId: string;
  /** Names the list in the accessible label. */
  listName?: string;
  placeholder?: string;
  onAdd: (listId: string, title: string) => void | Promise<unknown>;
  onClose?: () => void;
}

export function TodoAddInput({ listId, listName, placeholder = 'Add a task…', onAdd, onClose }: TodoAddInputProps) {
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const label = listName ? `Add a task to ${listName}` : 'Add a task';

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    const title = value.trim();
    if (!title) {
      inputRef.current?.focus();
      return;
    }
    setError('');
    try {
      const result = onAdd(listId, title);
      if (result) {
        setSaving(true);
        await result;
      }
      setValue('');
    } catch (err) {
      setError(err instanceof ApiRequestError && err.status < 500
        ? err.message : 'Could not confirm the save. Check the list before retrying.');
    } finally {
      setSaving(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape' && !saving) {
      e.stopPropagation();
      setValue('');
      inputRef.current?.blur();
      onClose?.();
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="mx-1 my-1 flex flex-wrap items-center gap-1 rounded-md pr-2 focus-within:ring-2 focus-within:ring-ring"
    >
      <button
        type="submit"
        disabled={saving}
        aria-label={label}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
      </button>
      <input
        ref={inputRef}
        type="text"
        aria-label={label}
        className="min-h-11 min-w-0 flex-1 bg-transparent text-base placeholder:text-muted-foreground focus-visible:outline-none"
        autoFocus={!!onClose}
        maxLength={500}
        readOnly={saving}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      {saving && <span role="status" className="text-xs">Adding…</span>}
      {error && <p role="alert" className="basis-full px-2 pb-2 text-sm text-danger-fg">{error}</p>}
    </form>
  );
}
