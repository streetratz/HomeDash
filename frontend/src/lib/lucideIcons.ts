import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';

export type LucideIconMap = Readonly<Record<string, LucideIcon>>;

let loaded: LucideIconMap | null = null;
let pending: Promise<LucideIconMap> | null = null;

/** Load the full Lucide set once, in its own chunk. */
export function loadLucideIcons(): Promise<LucideIconMap> {
  if (loaded) return Promise.resolve(loaded);
  pending ??= import('./lucideAll.js').then(
    (module) => {
      loaded = module.icons as LucideIconMap;
      return loaded;
    },
    (error: unknown) => {
      pending = null;
      throw error;
    },
  );
  return pending;
}

/**
 * The full Lucide map, or `null` until it has loaded. `failed` is true when the
 * chunk could not be fetched.
 */
export function useLucideIcons(enabled = true): { icons: LucideIconMap | null; failed: boolean } {
  const [state, setState] = useState({ icons: loaded, failed: false });
  // Clear a failure when the caller disables the hook (e.g. the picker closes),
  // so the next enable retries instead of staying failed.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (!enabled && state.failed) setState({ icons: loaded, failed: false });
  }
  useEffect(() => {
    if (!enabled || state.icons || state.failed) return;
    let cancelled = false;
    loadLucideIcons().then(
      (icons) => {
        if (!cancelled) setState({ icons, failed: false });
      },
      () => {
        if (!cancelled) setState({ icons: null, failed: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [enabled, state.icons, state.failed]);
  return state;
}

/**
 * Resolve a Lucide icon by name: the component, `undefined` while the set is
 * loading, or `null` when the name is unknown or the set failed to load.
 */
export function useLucideIcon(name: string | null): LucideIcon | null | undefined {
  const { icons, failed: loadFailed } = useLucideIcons(name !== null);
  if (name === null) return null;
  if (icons) return Object.hasOwn(icons, name) ? icons[name] : null;
  return loadFailed ? null : undefined;
}
