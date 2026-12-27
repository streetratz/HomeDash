/**
 * T058 (US1): Main dashboard page.
 * T073 (US2): Theme toggle wired into shell layout.
 * Phase R4: Dashboard grid view mode.
 * Phase R5: Dashboard grid edit mode (admin only).
 *
 * Loads the public bootstrap + auth state.
 * - If first-run is required → redirects to /first-run
 * - If authenticated → loads preferred dashboard (or falls back to bootstrap default)
 * - If unauthenticated → shows bootstrap default dashboard (read-only)
 * - Admin users can enter drag/drop/resize editing from desktop or mobile navigation.
 */

import { lazy, Suspense, useEffect, useMemo, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShellLayout } from '../components/ShellLayout.js';
import { DashboardGrid } from '../components/DashboardGrid.js';
import { TileConfigDialog } from '../components/TileConfigDialog.js';
import { DashboardSkeleton } from '../components/DashboardSkeleton.js';
import { PublicViewProvider } from '../state/publicView.js';
import { EmptyDashboard } from '../components/EmptyDashboard.js';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary.js';
import { Button } from '../components/ui/button.js';
import { useActiveDashboard } from '../state/useActiveDashboard.js';
import { useEditMode } from '../state/useEditMode.js';
import { apiClient, setCsrfToken } from '../lib/apiClient.js';
import { queryClient } from '../state/queryClient.js';
import { useIdleDetection } from '../hooks/useIdleDetection.js';
import { useOverlayParam } from '../lib/useOverlayParam.js';
import { ScreensaverActiveContext } from '../hooks/useScreensaverActive.js';

// #50: the widget editor and the screensaver are only fetched when first used.
const PlaceholderConfigDialog = lazy(() =>
  import('../components/PlaceholderConfigDialog.js').then((m) => ({
    default: m.PlaceholderConfigDialog,
  })),
);
const ScreensaverOverlay = lazy(() =>
  import('../components/ScreensaverOverlay.js').then((m) => ({ default: m.ScreensaverOverlay })),
);

export function DashboardPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { bootstrap, isReady, isAuthenticated, user, activeDashboard, isDashboardLoading } =
    useActiveDashboard();

  async function handleLogout() {
    try {
      await apiClient.post('/api/auth/logout');
    } catch {
      // Session may already be expired; proceed with client-side cleanup
    } finally {
      setCsrfToken(null);
      queryClient.clear();
      await navigate('/', { replace: true });
    }
  }

  // ── Phase R5: Edit mode ─────────────────────────────────────────────────

  const isAdmin = user?.role === 'admin';

  const editMode = useEditMode(
    activeDashboard?.id ?? null,
    activeDashboard?.placeholders ?? [],
  );

  // Track active RGL breakpoint for edit mode indicator
  const [activeBreakpoint, setActiveBreakpoint] = useState('lg');

  // #155: the open tile dialog lives in `?tile=<stableKey>`, so Back closes it.
  // Edit mode and live mode share the param; only one is active at a time.
  const tileOverlay = useOverlayParam('tile');
  const openTile = tileOverlay.open;
  const closeTile = tileOverlay.close;

  // Placeholder config dialog state — store key, derive live draft. The key
  // outlives the param so the close animation still has content.
  const [configTargetKey, setConfigTargetKey] = useState<string | null>(null);
  const configOpen =
    editMode.isEditing &&
    tileOverlay.value !== null &&
    editMode.editLayout.some((d) => d.stableKey === tileOverlay.value);
  if (configOpen && tileOverlay.value !== configTargetKey) setConfigTargetKey(tileOverlay.value);
  const setConfigOpen = useCallback((next: boolean) => {
    if (!next) closeTile();
  }, [closeTile]);
  // Stay mounted after the first open so the dialog's close animation still runs.
  const [editorMounted, setEditorMounted] = useState(false);
  if (configOpen && !editorMounted) setEditorMounted(true);
  const configTarget = configTargetKey
    ? editMode.editLayout.find((d) => d.stableKey === configTargetKey) ?? null
    : null;

  // #20: configure a live tile without entering edit mode.
  const liveConfigKey = editMode.isEditing ? null : tileOverlay.value;
  const liveConfigTarget = liveConfigKey
    ? activeDashboard?.placeholders.find((p) => p.stableKey === liveConfigKey) ?? null
    : null;

  const handleEditFab = useCallback(() => {
    editMode.enterEdit();
  }, [editMode]);

  useEffect(() => {
    const state = location.state as { startDashboardEdit?: boolean } | null;
    if (!state?.startDashboardEdit || !isAdmin || !activeDashboard || editMode.isEditing) return;

    handleEditFab();
    void navigate(location.pathname, { replace: true, state: null });
  }, [
    activeDashboard,
    editMode.isEditing,
    handleEditFab,
    isAdmin,
    location.pathname,
    location.state,
    navigate,
  ]);

  const handleAddWidget = useCallback(() => {
    const stableKey = editMode.addPlaceholder();
    openTile(stableKey);
  }, [editMode, openTile]);

  const handlePlaceholderEdit = useCallback(
    (stableKey: string) => {
      openTile(stableKey);
    },
    [openTile],
  );

  const handlePlaceholderDelete = useCallback(
    (stableKey: string) => {
      const draft = editMode.editLayout.find((d) => d.stableKey === stableKey);
      if (!draft) return;

      if (draft.widgets.length > 0) {
        // Destructive warning for non-empty placeholders
        const confirmed = window.confirm(
          `This placeholder contains ${draft.widgets.length} widget(s). Deleting it will also remove all its widgets and links. Continue?`,
        );
        if (!confirmed) return;
      }
      editMode.removePlaceholder(stableKey);
    },
    [editMode],
  );

  const handleConfigSave = useCallback(
    (stableKey: string, updates: { title: string | null; borderColor: string; borderSize: number; opacity: number; showBorder: boolean; showTitle: boolean; titleStyle: 'header' | 'pill'; childLayout: 'stacked' | 'side-by-side' }) => {
      editMode.updatePlaceholderConfig(stableKey, updates);
    },
    [editMode],
  );

  // ── Screensaver ────────────────────────────────────────────────────────

  const shellSettings = bootstrap?.shell;
  const screensaverEnabled = shellSettings?.screensaverEnabled ?? false;
  const screensaverIdleMinutes = shellSettings?.screensaverIdleMinutes ?? 15;
  const [screensaverActive, setScreensaverActive] = useState(false);

  // Auto-activate screensaver on idle
  useIdleDetection(
    screensaverIdleMinutes,
    useCallback(() => {
      if (screensaverEnabled && !editMode.isEditing && !liveConfigTarget) {
        setScreensaverActive(true);
      }
    }, [screensaverEnabled, editMode.isEditing, liveConfigTarget]),
    screensaverEnabled && !editMode.isEditing && !liveConfigTarget,
  );

  // Weather config for screensaver — use shell settings (explicit config)
  const weatherConfig = useMemo(() => {
    if (shellSettings?.screensaverWeatherLat == null || shellSettings?.screensaverWeatherLon == null) {
      return undefined;
    }
    return {
      latitude: shellSettings.screensaverWeatherLat,
      longitude: shellSettings.screensaverWeatherLon,
      locationName: shellSettings.screensaverWeatherLocation ?? undefined,
      temperatureUnit: shellSettings.screensaverWeatherUnit ?? ('C' as const),
    };
  }, [shellSettings]);

  const handleScreensaverDismiss = useCallback(() => {
    setScreensaverActive(false);
  }, []);

  const handleManualScreensaver = useCallback(() => {
    if (screensaverEnabled) {
      setScreensaverActive(true);
    }
  }, [screensaverEnabled]);

  // ── Render ──────────────────────────────────────────────────────────────

  // Show loading skeleton while bootstrap is in flight
  if (!isReady) {
    return (
      <div className="flex min-h-screen flex-col bg-background" aria-busy="true">
        <DashboardSkeleton />
      </div>
    );
  }

  const showGrid = activeDashboard && (activeDashboard.placeholders.length > 0 || editMode.isEditing);
  const dashboardTitle = activeDashboard?.name ?? 'Dashboard';

  return (
    <ScreensaverActiveContext.Provider value={screensaverActive}>
    <ShellLayout
      shell={bootstrap?.shell ?? null}
      user={isAuthenticated ? user : null}
      fullBleed
      viewTitle={editMode.isEditing ? `Editing ${dashboardTitle}` : dashboardTitle}
      {...(isAuthenticated ? { onLogout: () => void handleLogout() } : {})}
      {...(isAdmin && !editMode.isEditing && activeDashboard ? { onEditDashboard: handleEditFab } : {})}
      {...(screensaverEnabled && !editMode.isEditing ? { onScreensaver: handleManualScreensaver } : {})}
      {...(editMode.isEditing ? {
        editMode: {
          isEditing: true,
          isDirty: editMode.isDirty,
          isSaving: editMode.isSaving,
          activeBreakpoint,
          onSave: editMode.saveEdit,
          onCancel: editMode.exitEdit,
          onAddPlaceholder: editMode.addPlaceholder,
          onAddWidget: handleAddWidget,
          onCopyToSmaller: () => editMode.copyLayoutToSmaller(activeBreakpoint),
        },
      } : {})}
    >
      <h1 className="sr-only">
        {editMode.isEditing ? `Editing ${dashboardTitle}` : dashboardTitle}
      </h1>
      {isDashboardLoading ? (
        <DashboardSkeleton />
      ) : showGrid && activeDashboard ? (
        <PublicViewProvider isPublic={!isAuthenticated}>
          <DashboardGrid
            dashboard={activeDashboard}
            isEditing={editMode.isEditing}
            editLayout={editMode.isEditing ? editMode.editLayout : undefined}
            onPositionChange={editMode.updatePlaceholderPosition}
            onBreakpointPositionChange={editMode.updateBreakpointPosition}
            onActiveBreakpointChange={setActiveBreakpoint}
            onPlaceholderEdit={handlePlaceholderEdit}
            onPlaceholderDelete={handlePlaceholderDelete}
            onPhoneOrderChange={editMode.setPhoneOrder}
            {...(isAdmin && !editMode.isEditing ? { onPlaceholderConfigure: openTile } : {})}
          />
        </PublicViewProvider>
      ) : (
        <EmptyDashboard
          isAdmin={isAdmin}
          isAuthenticated={isAuthenticated}
          hasNoDashboard={!activeDashboard}
        />
      )}

      {/* Placeholder config dialog */}
      {editorMounted && (
        <ChunkErrorBoundary
          fallback={
            configOpen ? (
              <div
                role="alert"
                className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-lg border border-border bg-card p-4 text-sm shadow-lg"
              >
                <p className="flex-1 text-foreground">
                  HomeDash was updated. Save your changes, then reload to edit settings.
                </p>
                <Button variant="ghost" size="sm" onClick={() => setConfigOpen(false)}>
                  Dismiss
                </Button>
              </div>
            ) : null
          }
        >
        <Suspense fallback={null}>
          <PlaceholderConfigDialog
            placeholder={configTarget}
            open={configOpen}
            onOpenChange={setConfigOpen}
            onSave={handleConfigSave}
            dashboardDirty={editMode.isDirty}
            onRestorePlaceholder={editMode.restorePlaceholder}
            onAddWidget={(type, defaultConfig) => {
              if (configTargetKey) editMode.addWidget(configTargetKey, type, defaultConfig);
            }}
            onRemoveWidget={(draftId) => {
              if (configTargetKey) editMode.removeWidget(configTargetKey, draftId);
            }}
            onReorderWidgets={(orderedDraftIds) => {
              if (configTargetKey) editMode.reorderWidgets(configTargetKey, orderedDraftIds);
            }}
            onUpdateWidgetConfig={(draftId, config) => {
              if (configTargetKey) editMode.updateWidgetConfig(configTargetKey, draftId, config);
            }}
            onUpdateWidgetVisibility={(draftId, publicVisibility) => {
              if (configTargetKey) {
                editMode.updateWidgetVisibility(configTargetKey, draftId, publicVisibility);
              }
            }}
          />
        </Suspense>
        </ChunkErrorBoundary>
      )}

      {isAdmin && (
        <TileConfigDialog
          dashboardId={activeDashboard?.id ?? null}
          placeholder={liveConfigTarget}
          onClose={closeTile}
        />
      )}

      {/* Screensaver overlay */}
      {screensaverActive && (
        <ChunkErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <ScreensaverOverlay
            sourceId={shellSettings?.screensaverSourceId ?? null}
            intervalSeconds={shellSettings?.screensaverIntervalSeconds ?? 30}
            clockFormat={shellSettings?.screensaverClockFormat ?? '12h'}
            transition={shellSettings?.screensaverTransition ?? 'kenburns'}
            onDismiss={handleScreensaverDismiss}
            weatherConfig={weatherConfig ? {
              latitude: weatherConfig.latitude,
              longitude: weatherConfig.longitude,
              locationName: weatherConfig.locationName,
              temperatureUnit: weatherConfig.temperatureUnit,
            } : undefined}
          />
        </Suspense>
        </ChunkErrorBoundary>
      )}
    </ShellLayout>
    </ScreensaverActiveContext.Provider>
  );
}
