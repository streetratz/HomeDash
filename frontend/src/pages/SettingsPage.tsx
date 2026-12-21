/**
 * Settings page with a unified grouped navigation.
 *
 * A single left-hand rail (desktop) / slide-in drawer (mobile) lists every
 * settings leaf grouped by area (Account, Appearance, Content, Access, System,
 * About). The active leaf is encoded in `?tab=<leaf>`; a leaf may own an opaque
 * `?panel=<sub>` selector (Integrations today; Widgets reserved for #20) so a
 * reload or shared link restores the exact panel.
 *
 * Route: /settings?tab=<leaf>&panel=<sub>
 */

import { lazy, Suspense, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBootstrap } from '../state/bootstrap.js';
import {
  useUserPreferences,
  applyTheme,
  storeTheme,
  type ThemeMode,
} from '../state/settings.js';
import { apiClient, setCsrfToken } from '../lib/apiClient.js';
import { queryClient } from '../state/queryClient.js';
import { ShellLayout } from '../components/ShellLayout.js';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary.js';
import { SettingsErrorState, SettingsLoadingState } from '../components/settings/SettingsDataState.js';
import { SettingsNav, SettingsNavTrigger, SettingsRailToggle } from '../components/settings/SettingsNav.js';
import { getLeaf, resolveLeafId } from '../components/settings/settingsNavConfig.js';

// Each leaf is its own chunk, fetched the first time it is opened (#53).
const GeneralTab = lazy(() =>
  import('../components/settings/GeneralTab.js').then((m) => ({ default: m.GeneralTab })),
);
const AppearancePanelContent = lazy(() =>
  import('../components/settings/AppearanceTab.js').then((m) => ({
    default: m.AppearancePanelContent,
  })),
);
const DashboardsTab = lazy(() =>
  import('../components/settings/DashboardsTab.js').then((m) => ({ default: m.DashboardsTab })),
);
const GroupsTab = lazy(() =>
  import('../components/settings/GroupsTab.js').then((m) => ({ default: m.GroupsTab })),
);
const UsersTab = lazy(() =>
  import('../components/settings/UsersTab.js').then((m) => ({ default: m.UsersTab })),
);
const IntegrationsTab = lazy(() =>
  import('../components/settings/IntegrationsTab.js').then((m) => ({
    default: m.IntegrationsTab,
  })),
);
const WidgetsTab = lazy(() =>
  import('../components/settings/WidgetsTab.js').then((m) => ({ default: m.WidgetsTab })),
);
const TimezoneSelector = lazy(() =>
  import('../components/settings/TimezoneSelector.js').then((m) => ({
    default: m.TimezoneSelector,
  })),
);
const ScheduledJobsTab = lazy(() =>
  import('../components/settings/ScheduledJobsTab.js').then((m) => ({
    default: m.ScheduledJobsTab,
  })),
);
const BackupRestoreSection = lazy(() =>
  import('../components/settings/BackupRestoreSection.js').then((m) => ({
    default: m.BackupRestoreSection,
  })),
);
const AboutTab = lazy(() =>
  import('../components/settings/AboutTab.js').then((m) => ({ default: m.AboutTab })),
);

const leafLoadError = (
  <SettingsErrorState
    message="HomeDash was updated. Reload to open this section."
    onRetry={() => window.location.reload()}
    retryLabel="Reload"
  />
);

export function SettingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isReady, isAuthenticated, isAuthLoading, isFirstRun, user, bootstrap } = useBootstrap();
  const isAdmin = user?.role === 'admin';

  const tabParam = searchParams.get('tab');
  const panelParam = searchParams.get('panel');
  // Resolve once the user is known so admin-only leaves gate correctly.
  const activeLeaf = user ? resolveLeafId(tabParam, isAdmin) : resolveLeafId(tabParam, false);
  const activeLeafUsesPanel = getLeaf(activeLeaf)?.usesPanel ?? false;

  const [visitedLeaves, setVisitedLeaves] = useState<Set<string>>(
    () => new Set<string>([activeLeaf]),
  );
  const mountedLeaves = new Set(visitedLeaves).add(activeLeaf);

  // The primary rail can collapse to icons in place to give a leaf's second-level
  // rail more room. This is a user preference, not something we force on
  // navigation: once set it stays put (and across reloads), so the rail never
  // jumps when moving between leaves.
  const [railCollapsed, setRailCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('homedash.settings.railCollapsed') === '1';
  });
  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('homedash.settings.railCollapsed', railCollapsed ? '1' : '0');
  }, [railCollapsed]);

  // Normalize unknown / inaccessible / retired tab (and stray panel) in the URL.
  useEffect(() => {
    if (!user) return;
    const tabMismatch = tabParam !== activeLeaf;
    const strayPanel = panelParam !== null && !activeLeafUsesPanel;
    if (tabMismatch || strayPanel) {
      const next =
        activeLeafUsesPanel && panelParam
          ? { tab: activeLeaf, panel: panelParam }
          : { tab: activeLeaf };
      setSearchParams(next, { replace: true });
    }
  }, [user, tabParam, panelParam, activeLeaf, activeLeafUsesPanel, setSearchParams]);

  function handleSelectLeaf(leafId: string) {
    setVisitedLeaves((current) => new Set(current).add(leafId));
    setSearchParams({ tab: leafId }, { replace: true });
  }

  function handlePanelChange(panelId: string) {
    setSearchParams({ tab: activeLeaf, panel: panelId }, { replace: true });
  }

  // Redirect non-authenticated visitors (wait for auth query to settle first)
  useEffect(() => {
    if (isReady && !isAuthLoading && !isAuthenticated) {
      const returnTo = encodeURIComponent(window.location.pathname + window.location.search);
      navigate(isFirstRun ? '/first-run' : `/login?returnTo=${returnTo}`, { replace: true });
    }
  }, [isReady, isAuthLoading, isAuthenticated, isFirstRun, navigate]);

  const prefsQuery = useUserPreferences({ enabled: isAuthenticated });
  const serverThemeMode = prefsQuery.data?.themeMode ?? null;
  const [currentTheme, setCurrentTheme] = useState<ThemeMode>('dark');

  if (serverThemeMode && currentTheme !== serverThemeMode) {
    setCurrentTheme(serverThemeMode);
    applyTheme(serverThemeMode);
    storeTheme(serverThemeMode);
  }

  function handleThemeToggle(newMode: ThemeMode) {
    setCurrentTheme(newMode);
    applyTheme(newMode);
    storeTheme(newMode);
  }

  async function handleLogout() {
    try {
      await apiClient.post('/api/auth/logout');
    } catch {
      // Session may be expired; proceed with cleanup
    } finally {
      setCsrfToken(null);
      queryClient.clear();
      navigate('/', { replace: true });
    }
  }

  if (!isReady || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <span className="text-muted-foreground">Loading…</span>
      </div>
    );
  }

  function renderLeaf(leafId: string) {
    switch (leafId) {
      case 'general':
        return (
          <GeneralTab user={user} currentTheme={currentTheme} onThemeToggle={handleThemeToggle} />
        );
      case 'branding':
        return <AppearancePanelContent panelId="branding" />;
      case 'header-footer':
        return <AppearancePanelContent panelId="header-footer" />;
      case 'clock-strip':
        return <AppearancePanelContent panelId="clock-strip" />;
      case 'screensaver':
        return <AppearancePanelContent panelId="screensaver" />;
      case 'dashboards':
        return <DashboardsTab />;
      case 'widgets':
        return <WidgetsTab />;
      case 'integrations':
        return <IntegrationsTab panel={panelParam} onPanelChange={handlePanelChange} />;
      case 'users':
        return <UsersTab />;
      case 'groups':
        return <GroupsTab />;
      case 'timezone':
        return <TimezoneSelector />;
      case 'scheduled-jobs':
        return <ScheduledJobsTab />;
      case 'backup':
        return <BackupRestoreSection />;
      case 'about':
        return <AboutTab />;
      default:
        return null;
    }
  }

  return (
    <ShellLayout
      shell={bootstrap?.shell ?? null}
      user={user}
      themeMode={currentTheme}
      onThemeToggle={handleThemeToggle}
      onLogout={() => void handleLogout()}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex items-center gap-3">
          <SettingsNavTrigger
            activeLeafId={activeLeaf}
            isAdmin={isAdmin}
            onSelect={handleSelectLeaf}
          />
          <SettingsRailToggle
            collapsed={railCollapsed}
            onToggle={() => setRailCollapsed((value) => !value)}
          />
          <h1 className="text-2xl font-semibold">Settings</h1>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
          <SettingsNav
            activeLeafId={activeLeaf}
            isAdmin={isAdmin}
            onSelect={handleSelectLeaf}
            collapsed={railCollapsed}
          />

          <div className="min-w-0 flex-1">
            {activeLeafUsesPanel && (
              <h2 className="mb-4 text-xl font-semibold">{getLeaf(activeLeaf)?.label}</h2>
            )}
            {[...mountedLeaves].map((leafId) => (
              <div key={leafId} hidden={activeLeaf !== leafId}>
                <ChunkErrorBoundary fallback={leafLoadError}>
                  <Suspense fallback={<SettingsLoadingState />}>{renderLeaf(leafId)}</Suspense>
                </ChunkErrorBoundary>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ShellLayout>
  );
}
