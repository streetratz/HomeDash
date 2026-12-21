import { useEffect, useId, useSyncExternalStore } from 'react';

/**
 * Tracks mounted modal overlays so only the topmost one paints the scrim.
 * Stacked dialogs (e.g. the widget picker over the container dialog) are
 * portalled as siblings, so React context cannot see the nesting.
 */
let stack: string[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getTop() {
  return stack.at(-1);
}

export function useIsTopScrim(): boolean {
  const id = useId();

  useEffect(() => {
    stack = [...stack, id];
    emit();
    return () => {
      stack = stack.filter((entry) => entry !== id);
      emit();
    };
  }, [id]);

  const top = useSyncExternalStore(subscribe, getTop, getTop);
  // Before the effect registers, treat the overlay as topmost so the first
  // frame is never unscrimmed.
  return top === undefined || top === id || !stack.includes(id);
}
