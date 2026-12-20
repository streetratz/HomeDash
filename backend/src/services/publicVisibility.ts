import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '../db/drizzle.js';
import { appShellSettings, appWidgetInstances, placeholderWidgets } from '../db/schema/index.js';
import type { DeviceContext } from '../lib/deviceContext.js';
import { selectUnauthDashboard } from './dashboardSelection.js';
import { CalendarConfigSchema, WeatherConfigSchema } from '../lib/validation.js';
import { resolveCollectionWidget } from './collectionService.js';
import type {
  DashboardView,
  PublicVisibility,
  WidgetView,
} from './dashboardService.js';

export const INTRINSIC_PUBLIC_WIDGET_TYPES = new Set([
  'clock',
  'weather',
  'calendar',
  'links_list',
  'single_link',
  'markdown',
  'iframe',
  'photo_frame',
]);

export const EXPLICIT_PUBLIC_WIDGET_TYPES = [
  'pihole',
  'unifi',
  'sonos_music',
  'stocks',
  'app_shortcuts',
] as const;

export type PublicWidgetType = (typeof EXPLICIT_PUBLIC_WIDGET_TYPES)[number];

const explicitPublicWidgetTypes = new Set<string>(EXPLICIT_PUBLIC_WIDGET_TYPES);

export interface ResolvedPublicWidget {
  id: string;
  type: PublicWidgetType;
  publicVisibility: Exclude<PublicVisibility, 'hidden'>;
  config: Record<string, unknown>;
  publicSourceUserId: string | null;
}

export function isExplicitPublicWidgetType(type: string): type is PublicWidgetType {
  return explicitPublicWidgetTypes.has(type);
}

export function isWidgetVisibleInPublicBootstrap(
  type: string,
  publicVisibility: PublicVisibility,
): boolean {
  if (INTRINSIC_PUBLIC_WIDGET_TYPES.has(type)) return true;
  return isExplicitPublicWidgetType(type) && publicVisibility !== 'hidden';
}

export function resolvePublicWidget(
  deviceContext: DeviceContext,
  widgetId: string,
): ResolvedPublicWidget | null {
  const selectedDashboard = selectUnauthDashboard(deviceContext);
  if (!selectedDashboard) return null;

  const db = getDb();
  const row = db
    .select({
      id: appWidgetInstances.id,
      type: appWidgetInstances.type,
      configJson: appWidgetInstances.configJson,
      publicVisibility: appWidgetInstances.publicVisibility,
      publicSourceUserId: appWidgetInstances.publicSourceUserId,
    })
    .from(appWidgetInstances)
    .innerJoin(
      placeholderWidgets,
      eq(appWidgetInstances.placeholderId, placeholderWidgets.id),
    )
    .where(
      and(
        eq(appWidgetInstances.id, widgetId),
        eq(placeholderWidgets.dashboardId, selectedDashboard.id),
      ),
    )
    .get();

  if (
    !row ||
    row.publicVisibility === 'hidden' ||
    !isExplicitPublicWidgetType(row.type)
  ) {
    return null;
  }

  let config: Record<string, unknown> = {};
  try {
    const parsed = JSON.parse(row.configJson) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      config = parsed as Record<string, unknown>;
    }
  } catch {
    return null;
  }

  return {
    id: row.id,
    type: row.type,
    publicVisibility: row.publicVisibility,
    config,
    publicSourceUserId: row.publicSourceUserId ?? null,
  };
}

/** Collection visibility is additional explicit selection, not intrinsic
 * Calendar visibility or the unrelated snapshot resolver.
 */
export function resolvePublicCollectionWidget(deviceContext: DeviceContext, widgetId: string) {
  const selected = selectUnauthDashboard(deviceContext);
  if (!selected) return null;
  const widget = resolveCollectionWidget(widgetId);
  if (!widget || widget.dashboardId !== selected.id || !widget.config.publicCollectionStreamIds.length) return null;
  return { widgetId: widget.id, streamIds: widget.config.publicCollectionStreamIds };
}

/** Intrinsic public calendar widget on the selected dashboard, with its saved config. */
export function resolvePublicCalendarWidget(deviceContext: DeviceContext, widgetId: string) {
  const selected = selectUnauthDashboard(deviceContext);
  if (!selected) return null;
  const widget = resolveCollectionWidget(widgetId);
  if (!widget || widget.dashboardId !== selected.id) return null;
  return { widgetId: widget.id, config: widget.config };
}

const PhotoSourceRefSchema = z.object({ sourceId: z.string().min(1).max(128) }).passthrough();

export interface PublicWeatherTarget {
  latitude: number;
  longitude: number;
  temperatureUnit: 'C' | 'F';
}

function readSelectedWidgetConfig(
  deviceContext: DeviceContext,
  widgetId: string,
  type: string,
): unknown {
  const selected = selectUnauthDashboard(deviceContext);
  if (!selected || !z.string().uuid().safeParse(widgetId).success) return null;
  const row = getDb()
    .select({ type: appWidgetInstances.type, configJson: appWidgetInstances.configJson })
    .from(appWidgetInstances)
    .innerJoin(placeholderWidgets, eq(appWidgetInstances.placeholderId, placeholderWidgets.id))
    .where(and(eq(appWidgetInstances.id, widgetId), eq(placeholderWidgets.dashboardId, selected.id)))
    .get();
  if (!row || row.type !== type) return null;
  try {
    return JSON.parse(row.configJson) as unknown;
  } catch {
    return null;
  }
}

/** Coordinates of a live-weather widget on the selected public dashboard. */
export function resolvePublicWeatherWidget(
  deviceContext: DeviceContext,
  widgetId: string,
): PublicWeatherTarget | null {
  const parsed = WeatherConfigSchema.safeParse(
    readSelectedWidgetConfig(deviceContext, widgetId, 'weather'),
  );
  if (!parsed.success) return null;
  const { latitude, longitude, temperatureUnit } = parsed.data;
  if (latitude === undefined || longitude === undefined) return null;
  return { latitude, longitude, temperatureUnit };
}

/** Photo source behind a photo_frame widget on the selected public dashboard. */
export function resolvePublicPhotoWidget(deviceContext: DeviceContext, widgetId: string): string | null {
  const parsed = PhotoSourceRefSchema.safeParse(
    readSelectedWidgetConfig(deviceContext, widgetId, 'photo_frame'),
  );
  return parsed.success ? parsed.data.sourceId : null;
}

function enabledScreensaver() {
  const shell = getDb()
    .select({
      enabled: appShellSettings.screensaverEnabled,
      sourceId: appShellSettings.screensaverSourceId,
      lat: appShellSettings.screensaverWeatherLat,
      lon: appShellSettings.screensaverWeatherLon,
      unit: appShellSettings.screensaverWeatherUnit,
    })
    .from(appShellSettings)
    .where(eq(appShellSettings.id, 'global'))
    .get();
  return shell?.enabled ? shell : null;
}

/** Photo source of the enabled screensaver, if any. */
export function resolvePublicScreensaverPhotoSource(): string | null {
  return enabledScreensaver()?.sourceId ?? null;
}

/** Weather coordinates of the enabled screensaver, if any. */
export function resolvePublicScreensaverWeather(): PublicWeatherTarget | null {
  const shell = enabledScreensaver();
  if (!shell || shell.lat == null || shell.lon == null) return null;
  return { latitude: shell.lat, longitude: shell.lon, temperatureUnit: shell.unit === 'F' ? 'F' : 'C' };
}

const FORBIDDEN_PUBLIC_CONFIG_KEYS = new Set([
  'baseurl',
  'endpoint',
  'connectionid',
  'oauthaccountid',
  'publicsourceuserid',
]);

function isForbiddenPublicConfigKey(key: string): boolean {
  const normalized = key.toLowerCase().replaceAll(/[^a-z0-9]/g, '');
  return (
    FORBIDDEN_PUBLIC_CONFIG_KEYS.has(normalized) ||
    normalized.includes('token') ||
    normalized.includes('password') ||
    normalized.includes('secret') ||
    normalized.includes('credential') ||
    normalized.includes('apikey')
  );
}

function projectPublicConfig(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(projectPublicConfig);
  if (!value || typeof value !== 'object') return value;

  const projected: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (isForbiddenPublicConfigKey(key)) continue;
    projected[key] = projectPublicConfig(child);
  }
  return projected;
}

function projectPublicWidget(widget: WidgetView): Omit<WidgetView, 'publicVisibility'> {
  let config = projectPublicConfig(widget.config);
  if (widget.type === 'calendar') {
    const parsed = CalendarConfigSchema.safeParse(widget.config);
    // Strict allowlist: no rules, public-selection field or hidden IDs.
    config = parsed.success
      ? { ...parsed.data, collectionStreamIds: parsed.data.publicCollectionStreamIds }
      : { collectionStreamIds: [] };
    if (config && typeof config === 'object') {
      delete (config as Record<string, unknown>)['publicCollectionStreamIds'];
    }
  }
  return {
    id: widget.id,
    type: widget.type,
    orderIndex: widget.orderIndex,
    config,
    links: widget.links,
  };
}

export function projectPublicDashboard(
  dashboard: DashboardView,
): Omit<DashboardView, 'placeholders'> & {
  placeholders: Array<
    Omit<DashboardView['placeholders'][number], 'widgets'> & {
      widgets: Array<Omit<WidgetView, 'publicVisibility'>>;
    }
  >;
} {
  return {
    ...dashboard,
    placeholders: dashboard.placeholders
      .map((placeholder) => ({
        ...placeholder,
        widgets: placeholder.widgets
          .filter((widget) =>
            isWidgetVisibleInPublicBootstrap(widget.type, widget.publicVisibility),
          )
          .map(projectPublicWidget),
      }))
      .filter((placeholder) => placeholder.widgets.length > 0),
  };
}
