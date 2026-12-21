/**
 * 002: Widget type registry — maps widget type keys to their UI definitions.
 *
 * Adding a new widget type requires:
 * 1. Create DisplayComponent (widgets/XyzWidget.tsx)
 * 2. Create ConfigFormComponent (widgets/XyzConfigForm.tsx)
 * 3. Register here with registry.set(...)
 *
 * SC-008: ≤ 3 files to add a new widget type.
 *
 * #50: display components and config forms are lazy so each widget type is its
 * own chunk, fetched only when a dashboard uses it or its form is opened.
 * Render them inside <Suspense>.
 */

import { lazy } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Calendar, CheckSquare, Clock, Container, FileText, Globe, Image, Link, Activity, CloudSun, Music, Shield, Speaker, TrendingUp, Router } from 'lucide-react';
import type { WidgetView } from '../../state/dashboards.js';
import type { WidgetDraft } from '../../state/useEditMode.js';

// ── Interfaces ────────────────────────────────────────────────────────────────

export interface WidgetDisplayProps {
  widget: WidgetView;
}

export interface WidgetConfigFormProps {
  config: unknown;
  onChange: (config: unknown) => void;
  /** The widget draft being configured — provides access to persistedId and links */
  widget?: WidgetDraft;
}

export type WidgetCategory = 'essentials' | 'content' | 'media' | 'monitoring';

export interface WidgetTypeDefinition {
  type: string;
  displayName: string;
  description: string;
  category: WidgetCategory;
  icon: LucideIcon;
  defaultConfig: Record<string, unknown>;
  DisplayComponent: React.ComponentType<WidgetDisplayProps>;
  ConfigFormComponent: React.ComponentType<WidgetConfigFormProps> | null;
  /** Minimum grid columns (default 1). */
  minW?: number;
  /** Minimum grid rows (default 1). */
  minH?: number;
  /** Keeps existing tiles rendering but stops new ones being added. */
  hiddenFromPicker?: boolean;
}

// ── Registry ──────────────────────────────────────────────────────────────────

export const widgetRegistry = new Map<string, WidgetTypeDefinition>();

// ── Register widget types ─────────────────────────────────────────────────────

widgetRegistry.set('clock', {
  type: 'clock',
  displayName: 'Clock / Date',
  description: 'Display current time and date for any timezone',
  category: 'essentials',
  icon: Clock,
  defaultConfig: { format: '12h', showDate: true, showSeconds: true },
  DisplayComponent: lazy(() => import('./ClockWidget.js').then((m) => ({ default: m.ClockWidget }))),
  ConfigFormComponent: lazy(() => import('./ClockConfigForm.js').then((m) => ({ default: m.ClockConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('markdown', {
  type: 'markdown',
  displayName: 'Markdown / Notes',
  description: 'Display formatted text, notes, and documentation',
  category: 'essentials',
  icon: FileText,
  defaultConfig: { content: '' },
  DisplayComponent: lazy(() => import('./MarkdownWidget.js').then((m) => ({ default: m.MarkdownWidget }))),
  ConfigFormComponent: lazy(() => import('./MarkdownConfigForm.js').then((m) => ({ default: m.MarkdownConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('iframe', {
  type: 'iframe',
  displayName: 'Iframe (opens in new tab)',
  description: 'Open a web page in a new tab (embedding is blocked by the security policy)',
  category: 'content',
  icon: Globe,
  defaultConfig: { url: '', aspectRatio: 'auto' },
  DisplayComponent: lazy(() => import('./IframeWidget.js').then((m) => ({ default: m.IframeWidget }))),
  ConfigFormComponent: lazy(() => import('./IframeConfigForm.js').then((m) => ({ default: m.IframeConfigForm }))),
  minW: 1,
  minH: 1,
  hiddenFromPicker: true,
});

widgetRegistry.set('system_status', {
  type: 'system_status',
  displayName: 'System Status',
  description: 'Monitor health of your services',
  category: 'monitoring',
  icon: Activity,
  defaultConfig: { services: [], pollIntervalSeconds: 60 },
  DisplayComponent: lazy(() => import('./SystemStatusWidget.js').then((m) => ({ default: m.SystemStatusWidget }))),
  ConfigFormComponent: lazy(() => import('./SystemStatusConfigForm.js').then((m) => ({ default: m.SystemStatusConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('weather', {
  type: 'weather',
  displayName: 'Weather',
  description: 'Current weather conditions for a location',
  category: 'essentials',
  icon: CloudSun,
  defaultConfig: { temperatureUnit: 'C' },
  DisplayComponent: lazy(() => import('./WeatherWidget.js').then((m) => ({ default: m.WeatherWidget }))),
  ConfigFormComponent: lazy(() => import('./WeatherConfigForm.js').then((m) => ({ default: m.WeatherConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('calendar', {
  type: 'calendar',
  displayName: 'Calendar',
  description: 'Show upcoming events from connected calendars',
  category: 'essentials',
  icon: Calendar,
  defaultConfig: { sourceIds: [], viewMode: 'expanded', daysAhead: 7, maxEvents: 25, showLocation: true },
  DisplayComponent: lazy(() => import('./CalendarWidget.js').then((m) => ({ default: m.CalendarWidget }))),
  ConfigFormComponent: lazy(() => import('./CalendarConfigForm.js').then((m) => ({ default: m.CalendarConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('todo', {
  type: 'todo',
  displayName: 'Todo List',
  description: 'Task lists with checkboxes',
  category: 'essentials',
  icon: CheckSquare,
  defaultConfig: { selectedListIds: [], sortBy: 'manual', groupByList: false, maxItems: 50, showCompleted: true },
  DisplayComponent: lazy(() => import('./TodoWidget.js').then((m) => ({ default: m.TodoWidget }))),
  ConfigFormComponent: lazy(() => import('./TodoConfigForm.js').then((m) => ({ default: m.TodoConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('docker', {
  type: 'docker',
  displayName: 'Docker Containers',
  description: 'Monitor and control Docker containers',
  category: 'monitoring',
  icon: Container,
  defaultConfig: { pollIntervalSeconds: 30, maxContainers: 25, allowControls: false },
  DisplayComponent: lazy(() => import('./DockerWidget.js').then((m) => ({ default: m.DockerWidget }))),
  ConfigFormComponent: lazy(() => import('./DockerConfigForm.js').then((m) => ({ default: m.DockerConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('photo_frame', {
  type: 'photo_frame',
  displayName: 'Photo Frame',
  description: 'Rotating slideshow from local folders or URL lists',
  category: 'media',
  icon: Image,
  defaultConfig: { sourceId: '', intervalSeconds: 30, transition: 'crossfade', fitMode: 'cover', shuffle: true, showCaption: false },
  DisplayComponent: lazy(() => import('./PhotoFrameWidget.js').then((m) => ({ default: m.PhotoFrameWidget }))),
  ConfigFormComponent: lazy(() => import('./PhotoFrameConfigForm.js').then((m) => ({ default: m.PhotoFrameConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('spotify', {
  type: 'spotify',
  displayName: 'Spotify',
  description: 'Music playback controls with now-playing display',
  category: 'media',
  icon: Music,
  defaultConfig: { showAlbumArt: true, compactMode: false },
  DisplayComponent: lazy(() => import('./SpotifyWidget.js').then((m) => ({ default: m.SpotifyWidget }))),
  ConfigFormComponent: lazy(() => import('./SpotifyConfigForm.js').then((m) => ({ default: m.SpotifyConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('app_shortcuts', {
  type: 'app_shortcuts',
  displayName: 'Links',
  description: 'Links to your apps and sites as a grid, a list or one large tile',
  category: 'content',
  icon: Link,
  defaultConfig: {
    preset: 'grid',
    columns: 4,
    iconSize: 'md',
    showLabels: true,
    subtitle: null,
    background: null,
  },
  DisplayComponent: lazy(() => import('./AppShortcutsWidget.js').then((m) => ({ default: m.AppShortcutsWidget }))),
  ConfigFormComponent: lazy(() => import('./AppShortcutsConfigForm.js').then((m) => ({ default: m.AppShortcutsConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('pihole', {
  type: 'pihole',
  displayName: 'Pi-hole DNS',
  description: 'DNS blocking stats and controls for Pi-hole',
  category: 'monitoring',
  icon: Shield,
  defaultConfig: { sections: ['controls', 'system', 'queries'] },
  DisplayComponent: lazy(() => import('./PiholeWidget.js').then((m) => ({ default: m.PiholeWidget }))),
  ConfigFormComponent: lazy(() => import('./PiholeConfigForm.js').then((m) => ({ default: m.PiholeConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('sonos_music', {
  type: 'sonos_music',
  displayName: 'Sonos Music',
  description: 'Control Sonos speakers — room picker, now playing, volume',
  category: 'media',
  icon: Speaker,
  defaultConfig: { showGrouping: true, compactMode: false },
  DisplayComponent: lazy(() => import('./SonosWidget.js').then((m) => ({ default: m.SonosWidget }))),
  ConfigFormComponent: lazy(() => import('./SonosWidgetConfig.js').then((m) => ({ default: m.SonosWidgetConfig }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('stocks', {
  type: 'stocks',
  displayName: 'Stocks Portfolio',
  description: 'Track stock portfolios with live quotes and currency conversion',
  category: 'monitoring',
  icon: TrendingUp,
  defaultConfig: {
    groups: [],
    displayCurrency: 'AUD',
    refreshInterval: 300,
    displayMode: 'compact',
    showSparkline: false,
    reduceOffHours: true,
  },
  DisplayComponent: lazy(() => import('./StocksWidget.js').then((m) => ({ default: m.StocksWidget }))),
  ConfigFormComponent: lazy(() => import('./StocksConfigForm.js').then((m) => ({ default: m.StocksConfigForm }))),
  minW: 1,
  minH: 1,
});

widgetRegistry.set('unifi', {
  type: 'unifi',
  displayName: 'UniFi Network',
  description: 'Network stats from UniFi OS controller (clients, WAN, devices)',
  category: 'monitoring',
  icon: Router,
  defaultConfig: { showDevices: true, showWifi: true, showIps: true, showHealth: true },
  DisplayComponent: lazy(() => import('./UnifiWidget.js').then((m) => ({ default: m.UnifiWidget }))),
  ConfigFormComponent: lazy(() => import('./UnifiConfigForm.js').then((m) => ({ default: m.UnifiConfigForm }))),
  minW: 1,
  minH: 1,
});
