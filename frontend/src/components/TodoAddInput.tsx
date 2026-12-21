/**
 * T010 (005): TodoAddInput — inline form for adding a new task.
 */

import { useState, useRef } from 'react';
import { Plus } from 'lucide-react';

interface TodoAddInputProps {
  listId: string;
  /** Names the list in the accessible label. */
  listName?: string;
  placeholder?: string;
  onAdd: (listId: string, title: string) => void;
}

export function TodoAddInput({ listId, listName, placeholder = 'Add a task…', onAdd }: TodoAddInputProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const label = listName ? `Add a task to ${listName}` : 'Add a task';

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = value.trim();
    if (!title) {
      inputRef.current?.focus();
      return;
    }
    onAdd(listId, title);
    setValue('');
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setValue('');
      inputRef.current?.blur();
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-1 my-1 flex items-center gap-1 rounded-md pr-2 focus-within:ring-2 focus-within:ring-ring"
    >
      <button
        type="submit"
        aria-label={label}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
      </button>
      <input
        ref={inputRef}
        type="text"
        aria-label={label}
        className="min-h-11 flex-1 bg-transparent text-sm placeholder:text-muted-foreground focus-visible:outline-none"
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
      />
    </form>
  );
}
