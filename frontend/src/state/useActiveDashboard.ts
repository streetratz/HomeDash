/**
 * Resolve the dashboard a page should show (shared by DashboardPage and KioskPage).
 *
 * - First run → redirect to /first-run.
 * - Authenticated → the user's preferred dashboard for the device (or `device`
 *   when given), falling back to the bootstrap default, always loaded through
 *   the protected endpoint.
 * - Unauthenticated → the public bootstrap dashboard (read-only, pruned).
 */

import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBootstrap } from './bootstrap.js';
import { useDashboard, type DashboardView } from './dashboards.js';
import { useInitTheme, useUserPreferences } from './settings.js';

export function useActiveDashboard(options: { device?: 'web' | 'mobile' } = {}) {
  const navigate = useNavigate();
  const auth = useBootstrap();
  const { bootstrap, isReady, isFirstRun, isAuthenticated, isAuthLoading } = auth;

  const prefsQuery = useUserPreferences({ enabled: isAuthenticated });
  const serverTheme = prefsQuery.data?.themeMode ?? null;

  const deviceContext = options.device ?? bootstrap?.deviceContext ?? 'web';
  const preferredDashboardId = useMemo(() => {
    if (!isAuthenticated || !prefsQuery.data) return null;
    const preferred =
      deviceContext === 'mobile' ? prefsQuery.data.mobileDashboardId : prefsQuery.data.webDashboardId;
    return preferred ?? prefsQuery.data.fallbackDashboardId ?? null;
  }, [isAuthenticated, prefsQuery.data, deviceContext]);

  // The public bootstrap copy is pruned, so authenticated views never reuse it,
  // even when it references the same dashboard id.
  const bootstrapDashboardId = bootstrap?.dashboard?.id ?? null;
  const authenticatedDashboardId = preferredDashboardId ?? bootstrapDashboardId;
  const needsOverride = isAuthenticated && !!authenticatedDashboardId;
  const overrideQuery = useDashboard(authenticatedDashboardId, { enabled: needsOverride });

  const activeDashboard: DashboardView | null = useMemo(() => {
    if (isAuthenticated) return overrideQuery.data ?? null;
    return bootstrap?.dashboard ?? null;
  }, [isAuthenticated, overrideQuery.data, bootstrap?.dashboard]);

  const isDashboardLoading =
    !isReady ||
    isAuthLoading ||
    (isAuthenticated && prefsQuery.isLoading) ||
    (needsOverride && overrideQuery.isLoading);

  useInitTheme(serverTheme);

  useEffect(() => {
    if (isReady && isFirstRun) {
      void navigate('/first-run', { replace: true });
    }
  }, [isReady, isFirstRun, navigate]);

  return { ...auth, activeDashboard, isDashboardLoading };
}
