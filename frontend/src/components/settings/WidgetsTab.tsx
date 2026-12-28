/**
 * Widget management (#20).
 *
 * Lists every tile on a dashboard so an admin can change a widget's settings,
 * visibility and styling without entering layout edit mode. Moving, resizing,
 * adding and removing tiles stays in the dashboard editor.
 */

import { useState } from 'react';
import { Pencil, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card.js';
import { Label } from '../ui/label.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select.js';
import { useAdminDashboards } from '../../state/adminDashboards.js';
import { useDashboard } from '../../state/dashboards.js';
import { draftName } from '../PhoneEditList.js';
import { TileConfigDialog } from '../TileConfigDialog.js';
import { widgetRegistry } from '../widgets/registry.js';
import { SettingsErrorState, SettingsLoadingState } from './SettingsDataState.js';
import { useOverlayParam } from '../../lib/useOverlayParam.js';

export function WidgetsTab() {
  const navigate = useNavigate();
  const dashboardsQuery = useAdminDashboards(true);
  const dashboards = dashboardsQuery.data ?? [];
  const [pickedId, setPickedId] = useState<string | null>(null);
  const dashboardId = pickedId ?? dashboards[0]?.id ?? null;
  const detail = useDashboard(dashboardId);
  // #155: `?tile=<stableKey>` so Back closes the dialog instead of leaving Settings.
  const { value: configKey, open: openConfig, close: closeConfig } = useOverlayParam('tile');
  const placeholders = detail.data?.placeholders ?? [];
  const configTarget = configKey
    ? placeholders.find((p) => p.stableKey === configKey) ?? null
    : null;

  if (dashboardsQuery.isLoading) {
    return <SettingsLoadingState label="Loading widget management…" />;
  }

  if (dashboardsQuery.isError) {
    return (
      <SettingsErrorState
        message="Widget management could not be loaded."
        onRetry={() => {
          void dashboardsQuery.refetch();
        }}
      />
    );
  }

  const openEditor = () => void navigate('/', { state: { startDashboardEdit: true } });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Widgets</h2>
        <p className="text-sm text-muted-foreground">
          Change a widget&apos;s settings, visibility and styling. To move, resize, add or remove
          tiles, use the dashboard editor.
        </p>
      </div>

      {dashboards.length > 0 ? (
        <Card>
          <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between sm:space-y-0">
            <div className="space-y-1.5">
              <CardTitle className="text-base">Tiles</CardTitle>
              <CardDescription>Saved immediately. Position and size don&apos;t change.</CardDescription>
            </div>
            {dashboards.length > 1 && (
              <div className="flex flex-col gap-1.5 sm:w-56">
                <Label htmlFor="widgets-dashboard">Dashboard</Label>
                <Select
                  value={dashboardId ?? ''}
                  onValueChange={(id) => {
                    closeConfig();
                    setPickedId(id);
                  }}
                >
                  <SelectTrigger id="widgets-dashboard" className="min-h-11 sm:min-h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dashboards.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {detail.isLoading ? (
              <SettingsLoadingState label="Loading tiles…" />
            ) : detail.isError ? (
              <SettingsErrorState
                message="Tiles could not be loaded."
                onRetry={() => {
                  void detail.refetch();
                }}
              />
            ) : placeholders.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                This dashboard has no tiles yet. Add them in the dashboard editor.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border" aria-label="Tiles">
                {placeholders.map((ph) => {
                  const name = draftName(ph);
                  const types = ph.widgets.map(
                    (w) => widgetRegistry.get(w.type)?.displayName ?? w.type,
                  );
                  return (
                    <li key={ph.stableKey} className="flex items-center gap-3 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-medium">{name}</p>
                        {ph.title?.trim() && types.length > 0 && (
                          <p className="break-words text-xs text-muted-foreground">{types.join(', ')}</p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11 shrink-0 sm:min-h-9"
                        onClick={() => openConfig(ph.stableKey)}
                        aria-label={`Configure ${name}`}
                      >
                        <Settings className="mr-2 h-4 w-4" aria-hidden="true" />
                        Configure
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            <Button variant="ghost" className="min-h-11 w-full sm:w-auto" onClick={openEditor}>
              <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
              Open Dashboard Editor
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <p className="text-sm font-medium">No dashboards available</p>
          <p className="mt-1 text-sm text-muted-foreground">Create a dashboard before adding widgets.</p>
          <Button
            variant="outline"
            className="mt-4 min-h-11"
            onClick={() => void navigate('/settings?tab=dashboards')}
          >
            Create a Dashboard
          </Button>
        </div>
      )}

      <TileConfigDialog
        dashboardId={dashboardId}
        placeholder={configTarget}
        onClose={closeConfig}
      />
    </div>
  );
}
