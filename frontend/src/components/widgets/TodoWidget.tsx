/**
 * T011 (005): TodoWidget — display component for the todo/checklist widget.
 *
 * Reads config from widget.configJson, fetches items for selected lists,
 * applies sorting/filtering, and renders task items with inline add.
 */

import { useId, useRef, useState, type ReactNode } from 'react';
import { useCollapsedGroups } from '../../hooks/useCollapsedGroups.js';
import { useWidgetVisibility } from '../../hooks/useWidgetVisibility.js';
import type { WidgetDisplayProps } from './registry.js';
import type { TodoWidgetConfig, TodoItem, TodoList } from '../../types/todo.js';
import {
  useTodoLists,
  useAllTodoItems,
  useCreateItem,
} from '../../state/todoHooks.js';
import { TodoTaskItem } from '../TodoTaskItem.js';
import { TodoAddInput } from '../TodoAddInput.js';
import { ChevronDown, Eye, EyeOff, ListTodo, Plus, X } from 'lucide-react';
import { Button } from '../ui/button.js';
import { WidgetState } from './WidgetState.js';

const DEFAULT_CONFIG: TodoWidgetConfig = {
  selectedListIds: [],
  sortBy: 'manual',
  groupByList: false,
  maxItems: 50,
  showCompleted: true,
};

function sortItems(items: TodoItem[], sortBy: TodoWidgetConfig['sortBy']): TodoItem[] {
  const sorted = [...items];
  switch (sortBy) {
    case 'dueDate':
      return sorted.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    case 'priority':
      return sorted.sort((a, b) => b.priority - a.priority);
    case 'createdAt':
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'manual':
    default:
      return sorted.sort((a, b) => a.orderIndex - b.orderIndex);
  }
}

function canAdd(list: TodoList) {
  return list.providerType === 'local' || list.providerType === 'microsoft';
}

function TodoListSection({ list, count, collapsed, onCollapse, showCompleted, onToggle, onAdd, children }: {
  collapsed: boolean;
  onCollapse: () => void;
  children: ReactNode;
  list: TodoList;
  count: number;
  showCompleted: boolean;
  onToggle: () => void;
  onAdd: (listId: string, title: string) => Promise<TodoItem>;
}) {
  const [adding, setAdding] = useState(false);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const action = showCompleted ? 'Hide completed' : 'Show completed';
  return (
    <section aria-label={list.name} className="shrink-0 border-b border-border/60 last:border-b-0 [container-type:inline-size]">
      <div className="sticky top-0 z-10 flex items-center border-b border-border/50 bg-card">
        <span aria-hidden className="absolute inset-y-1 left-0 w-1 rounded-full bg-primary"
          style={list.color ? { backgroundColor: list.color } : undefined} />
        <h3 className="min-w-0 flex-1">
          <button type="button" aria-controls={panelId} aria-expanded={!collapsed} onClick={onCollapse}
            className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-xs hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
            <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out motion-reduce:transition-none ${collapsed ? '-rotate-90' : ''}`} />
            <ListTodo aria-hidden className="hidden h-4 w-4 shrink-0 text-primary [@container(min-width:19rem)]:block" />
            <span title={list.name} className="min-w-0 flex-1 truncate font-semibold">{list.name}</span>
            <span className="flex shrink-0 items-center gap-1 tabular-nums text-muted-foreground">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-success-fg" />
              {count} open
            </span>
          </button>
        </h3>
        {!collapsed && <div className="flex shrink-0 items-center">
          <Button type="button" variant="ghost" title={action} className="h-11 min-w-11 px-2 text-xs"
            aria-label={`${action} in ${list.name}`} onClick={onToggle}>
            {showCompleted
              ? <EyeOff aria-hidden className="[@container(min-width:28rem)]:hidden" />
              : <Eye aria-hidden className="[@container(min-width:28rem)]:hidden" />}
            <span className="hidden [@container(min-width:28rem)]:inline">{action}</span>
          </Button>
          {canAdd(list) && (
            <Button ref={trigger} type="button" variant="ghost" size="icon" className="h-11 w-11"
              title={adding ? 'Close' : 'Add'}
              aria-label={adding ? `Close add form for ${list.name}` : `Add to ${list.name}`}
              aria-expanded={adding} onClick={() => setAdding(!adding)}>
              {adding ? <X aria-hidden /> : <Plus aria-hidden />}
            </Button>
          )}
        </div>}
      </div>
      <div id={panelId} hidden={collapsed}>
        {adding && <TodoAddInput listId={list.id} listName={list.name} microsoft={list.providerType === 'microsoft'} placeholder={`Add to ${list.name}…`}
          onAdd={onAdd} onClose={() => { setAdding(false); trigger.current?.focus(); }} />}
        {children}
      </div>
    </section>
  );
}

export function TodoWidget({ widget }: WidgetDisplayProps) {
  const root = useRef<HTMLDivElement>(null);
  const active = useWidgetVisibility(root);
  return <div ref={root} className="h-full"><TodoContent widget={widget} active={active} /></div>;
}

function TodoContent({ widget, active }: Pick<WidgetDisplayProps, 'widget'> & { active: boolean }) {
  const cfg: TodoWidgetConfig = { ...DEFAULT_CONFIG, ...(widget.config as Partial<TodoWidgetConfig>) };

  const { data: lists, isError: listsFailed, refetch: retryLists } = useTodoLists(active ? cfg.selectedListIds : []);
  const pollIds = active ? (lists ?? []).filter(l => l.providerType === 'microsoft').map(l => l.id) : [];
  const selectedLists = (lists ?? []).filter((l) => cfg.selectedListIds.includes(l.id));
  const selectedIds = lists ? cfg.selectedListIds.filter(id => selectedLists.some(l => l.id === id)) : cfg.selectedListIds;
  const { collapsed, toggle } = useCollapsedGroups('todo', widget.id);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const { items: allItems, isLoading, isError, isRetrying, retry } = useAllTodoItems(selectedIds, cfg.groupByList || cfg.showCompleted, pollIds);
  const createItem = useCreateItem();

  const [pages, setPages] = useState<Record<string, number>>({});

  const writableLists = selectedLists.filter(canAdd);

  function handleAdd(listId: string, title: string) {
    return createItem.mutateAsync({ listId, title });
  }

  if (selectedIds.length === 0) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={ListTodo}
        message="No lists selected"
        detail="Open widget settings to choose lists."
      />
    );
  }

  // Error before loading: a failed list must not hide behind one still loading.
  if (isError || (listsFailed && !lists)) {
    return (
      <WidgetState
        kind="error"
        message="Couldn’t load tasks"
        onRetry={() => { if (listsFailed) void retryLists(); void retry(); }}
        retrying={isRetrying}
      />
    );
  }

  if (isLoading) {
    return <WidgetState kind="loading" message="Loading tasks…" />;
  }

  // ── Grouped view ────────────────────────────────────────────────────────
  if (cfg.groupByList) {
    const grouped = new Map<string, TodoItem[]>();
    for (const item of allItems) {
      if (item.completed && !(overrides[item.listId] ?? cfg.showCompleted)) continue;
      const group = grouped.get(item.listId) ?? [];
      group.push(item);
      grouped.set(item.listId, group);
    }
    return (
      <div className="flex h-full flex-col overflow-y-auto bg-card/50 px-1 pb-1">
        {selectedLists.map((list) => {
          const items = grouped.get(list.id) ?? [];
          const limit = (pages[list.id] ?? 1) * cfg.maxItems;
          const listItems = collapsed.has(list.id) ? [] : sortItems(items, cfg.sortBy)
            .sort((a, b) => a.completed - b.completed)
            .slice(0, limit);
          const remaining = items.length - limit;
          return (
            <TodoListSection key={list.id} list={list}
                collapsed={collapsed.has(list.id)}
                onCollapse={() => toggle(list.id)}
                count={items.filter(item => !item.completed).length}
                showCompleted={overrides[list.id] ?? cfg.showCompleted}
                onToggle={() => {
                  setOverrides(prev => ({ ...prev, [list.id]: !(prev[list.id] ?? cfg.showCompleted) }));
                  setPages(prev => ({ ...prev, [list.id]: 1 }));
                }}
                onAdd={handleAdd}>
              {listItems.map((item) => (
                <TodoTaskItem
                  key={item.id}
                  item={item}
                  list={list}
                />
              ))}
              {remaining > 0 && (
                <Button type="button" variant="ghost" className="min-h-11 w-full text-xs"
                  onClick={() => setPages(prev => ({ ...prev, [list.id]: (prev[list.id] ?? 1) + 1 }))}>
                  Show more ({remaining} remaining)
                  <span className="sr-only"> in {list.name}</span>
                </Button>
              )}
            </TodoListSection>
          );
        })}
      </div>
    );
  }

  // ── Flat view ───────────────────────────────────────────────────────────
  const visibleItems = sortItems(allItems, cfg.sortBy).slice(0, cfg.maxItems);
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-card/50 p-1">
      {visibleItems.length === 0 && (
        <WidgetState kind="empty" icon={ListTodo} message="No tasks yet" className="flex-1" />
      )}
      {visibleItems.map((item) => (
        <TodoTaskItem
          key={item.id}
          item={item}
          listColor={selectedLists.length > 1
            ? selectedLists.find((l) => l.id === item.listId)?.color
            : undefined}
          list={selectedLists.find(l => l.id === item.listId)}
        />
      ))}
      {allItems.length > cfg.maxItems && (
        <div className="px-2 py-1 text-xs text-muted-foreground">
          +{allItems.length - cfg.maxItems} more
        </div>
      )}
      {writableLists.map((l) => (
        <TodoAddInput
          key={l.id}
          listId={l.id}
          listName={l.name}
          microsoft={l.providerType === 'microsoft'}
          placeholder={writableLists.length > 1 ? `Add to ${l.name}…` : 'Add a task…'}
          onAdd={handleAdd}
        />
      ))}
    </div>
  );
}
