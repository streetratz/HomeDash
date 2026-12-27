import { useState } from 'react';

function readCollapsed(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function useCollapsedGroups(kind: 'docker' | 'todo', widgetId: string) {
  const key = `homedash.${kind}.collapsed.${widgetId}`;
  const [collapsed, setCollapsed] = useState(() => new Set(readCollapsed(key)));

  function toggle(id: string) {
    const next = new Set(collapsed);
    if (!next.delete(id)) next.add(id);
    setCollapsed(next);
    try {
      if (next.size === 0) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, JSON.stringify([...next]));
    } catch {
      // Storage may be unavailable; keep the preference for this visit.
    }
  }

  return { collapsed, toggle };
}
