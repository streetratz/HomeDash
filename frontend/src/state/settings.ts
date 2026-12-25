/**
 * T077 (US2): Shell settings + user preferences state.
 *
 * Provides TanStack Query hooks for:
 * - Admin shell settings (GET/PUT /api/admin/shell)
 * - User preferences (GET/PUT /api/user/preferences)
 * - Theme mode management with localStorage fallback for unauthenticated users
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { apiClient } from '../lib/apiClient.js';
import type { ClockDisplayConfig } from './bootstrap.js';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ClockView {
  timezone: string;
  label: string;
  isHome: boolean;
  config?: ClockDisplayConfig;
}

/** Full admin view returned by GET /api/admin/shell */
export interface ShellSettingsAdmin {
  titleText: string;
  titleFont: string;
  titleFontSizePx: number;
  bodyFont: string;
  headerHeightPx: number;
  logoAssetId: string | null;
  logoUrl: string | null;
  clockStripEnabled: boolean;
  clockStripAlignment: 'left' | 'center' | 'right';
  homeTimezone: string | null;
  homeClockConfig: ClockDisplayConfig | null;
  timezones: ClockView[];
  footerText: string | null;
  repoUrl: string | null;
  unauthWebDashboardId: string | null;
  unauthMobileDashboardId: string | null;
  headerStyle: 'none' | 'gradient-shift' | 'aurora' | 'aurora-australis' | 'glass-glow' | 'gradient-underline';
  headerStyleTarget: 'background' | 'border' | 'title';
  headerGlassEffect: boolean;
  headerTitleStyle: 'none' | 'gradient-shift' | 'aurora' | 'aurora-australis' | 'glass-glow' | 'gradient-underline';
  updatedAt: string;
}

export interface ShellSettingsUpdateInput {
  titleText?: string;
  titleFont?: string;
  titleFontSizePx?: number;
  bodyFont?: string;
  headerHeightPx?: number;
  clockStripEnabled?: boolean;
  clockStripAlignment?: 'left' | 'center' | 'right';
  homeTimezone?: string | null;
  homeClockConfig?: ClockDisplayConfig | null;
  timezones?: Array<{ label: string; timezone: string; config?: ClockDisplayConfig }>;
  footerText?: string | null;
  repoUrl?: string | null;
  unauthWebDashboardId?: string | null;
  unauthMobileDashboardId?: string | null;
  headerStyle?: 'none' | 'gradient-shift' | 'aurora' | 'aurora-australis' | 'glass-glow' | 'gradient-underline';
  headerStyleTarget?: 'background' | 'border' | 'title';
  headerGlassEffect?: boolean;
  headerTitleStyle?: 'none' | 'gradient-shift' | 'aurora' | 'aurora-australis' | 'glass-glow' | 'gradient-underline';
}

export interface UserPreferences {
  userId: string;
  themeMode: ThemeMode;
  webDashboardId: string | null;
  mobileDashboardId: string | null;
  /** Dashboard to show when no preference is set for this device (#46). */
  fallbackDashboardId?: string | null;
}

export interface UserPreferencesUpdateInput {
  themeMode?: ThemeMode;
  webDashboardId?: string | null;
  mobileDashboardId?: string | null;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const THEME_STORAGE_KEY = 'homedash_theme';

// ── Query keys ────────────────────────────────────────────────────────────────

export const settingsKeys = {
  adminShell: ['admin-shell'] as const,
  userPrefs: ['user-preferences'] as const,
};

// ── Theme store ───────────────────────────────────────────────────────────────

/** The saved preference. `system` follows the OS colour scheme live. */
export type ThemeMode = 'light' | 'dark' | 'system';
/** The theme actually painted. */
export type ResolvedTheme = 'light' | 'dark';

const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];

/**
 * Read the cached preference (used before the server preference loads and for
 * unauthenticated visitors). Defaults to 'system', matching public/theme-init.js.
 */
export function getStoredTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return THEME_MODES.includes(stored as ThemeMode) ? (stored as ThemeMode) : 'system';
  } catch {
    return 'system';
  }
}

function storeTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore Safari private mode errors
  }
}

const systemDark =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

// Latest local change and how many saves are still in flight, so a late
// server echo or a stale failure cannot overwrite a newer choice.
let themeChangeSeq = 0;
let pendingThemeSaves = 0;

let currentMode: ThemeMode = typeof window !== 'undefined' ? getStoredTheme() : 'system';
const themeListeners = new Set<() => void>();

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'system') return systemDark?.matches ? 'dark' : 'light';
  return mode;
}

function paintTheme(): void {
  document.documentElement.classList.toggle('dark', resolveTheme(currentMode) === 'dark');
  themeListeners.forEach((listener) => listener());
}

systemDark?.addEventListener('change', () => {
  if (currentMode === 'system') paintTheme();
});

/** Apply, cache and broadcast a theme preference. Does not call the server. */
export function setThemeMode(mode: ThemeMode): void {
  currentMode = mode;
  storeTheme(mode);
  paintTheme();
}

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

/** The saved preference and the theme currently painted. */
export function useTheme(): { mode: ThemeMode; resolved: ResolvedTheme } {
  const mode = useSyncExternalStore(subscribeTheme, () => currentMode);
  const resolved = useSyncExternalStore(subscribeTheme, () => resolveTheme(currentMode));
  return { mode, resolved };
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

/**
 * Fetch admin shell settings.
 * Only call when the current user is an admin — returns 403 otherwise.
 */
export function useAdminShellSettings(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: settingsKeys.adminShell,
    queryFn: () => apiClient.get<ShellSettingsAdmin>('/api/admin/shell'),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });
}

/**
 * Mutation to update admin shell settings.
 * Invalidates the admin shell query and the public bootstrap on success.
 */
export function useUpdateShellSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: ShellSettingsUpdateInput) =>
      apiClient.put<ShellSettingsAdmin>('/api/admin/shell', updates),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: settingsKeys.adminShell });
      // Refresh public bootstrap so header/footer/clocks update immediately
      void qc.invalidateQueries({ queryKey: ['public-bootstrap'] });
    },
  });
}

/**
 * Fetch user preferences for the authenticated user.
 */
export function useUserPreferences(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: settingsKeys.userPrefs,
    queryFn: () => apiClient.get<UserPreferences>('/api/user/preferences'),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
  });
}

/**
 * Mutation to update user preferences. Theme changes go through
 * useChangeTheme, which applies them optimistically.
 */
export function useUpdateUserPreferences() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: UserPreferencesUpdateInput) =>
      apiClient.put<UserPreferences>('/api/user/preferences', updates),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: settingsKeys.userPrefs });
    },
  });
}

/**
 * Sync the theme store with the server preference once it loads, writing it
 * through to the cache so public/theme-init.js paints it first next time (#78).
 * With no server preference the cached theme is applied.
 */
export function useInitTheme(themeMode: ThemeMode | null | undefined) {
  useEffect(() => {
    if (pendingThemeSaves > 0) return;
    setThemeMode(themeMode ?? getStoredTheme());
  }, [themeMode]);
}

/**
 * Change the theme now and, for a signed-in user, save it to the server.
 * Reverts if the save fails.
 */
export function useChangeTheme(signedIn: boolean) {
  const updatePrefs = useUpdateUserPreferences();
  const { mutateAsync } = updatePrefs;
  return useCallback(
    async (next: ThemeMode) => {
      const previous = currentMode;
      const seq = ++themeChangeSeq;
      setThemeMode(next);
      if (!signedIn) return;
      pendingThemeSaves++;
      try {
        await mutateAsync({ themeMode: next });
      } catch {
        if (seq === themeChangeSeq) setThemeMode(previous);
      } finally {
        pendingThemeSaves--;
      }
    },
    [signedIn, mutateAsync],
  );
}

// ── Profile & Password hooks ─────────────────────────────────────────────────

/**
 * Mutation to update the authenticated user's display name.
 * Invalidates the auth/me query so the user menu updates.
 */
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { displayName: string }) =>
      apiClient.put<{ id: string; username: string; displayName: string; role: string }>(
        '/api/user/profile',
        data,
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['auth-me'] });
    },
  });
}

/**
 * Mutation to change the authenticated user's password.
 * Handles 401 (wrong current password) distinctly.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const res = await apiClient.put<{ message: string }>('/api/user/password', data);
      return res;
    },
  });
}
