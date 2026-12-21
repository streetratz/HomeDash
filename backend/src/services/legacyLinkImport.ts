/**
 * 078 (#70): dashboard exports made before the Links widget can contain
 * `links_list` and `single_link` widgets and placeholder-level (v1) links.
 * Imports convert them to Links (`app_shortcuts`) widgets, matching migration
 * 0036 for existing databases.
 */

import { ShortcutUrlSchema } from '../lib/validation.js';
import type {
  DashboardExport,
  DashboardExportLink,
  DashboardExportShortcut,
  DashboardExportWidget,
} from './dashboardService.js';

const BACKGROUND_PATTERN = /^(gradient-[a-z]+|#[0-9a-fA-F]{3,8})$/;

function parseConfig(configJson: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(configJson);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Treated as an empty config.
  }
  return {};
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= max ? trimmed : null;
}

/** Migration 0036 rejects the same URLs, so import and upgrade agree. */
function hasControlCharacter(value: string): boolean {
  return [...value].some((ch) => ch.charCodeAt(0) < 0x20);
}

function linkToShortcut(link: DashboardExportLink): DashboardExportShortcut {
  return {
    name: link.title,
    url: link.url,
    iconKey: link.iconKey,
    iconAssetId: null,
    iconOverrideAssetId: null,
    pingEnabled: false,
    orderIndex: link.orderIndex,
    groupIndex: null,
  };
}

function linksConfig(layout: unknown): string {
  const grid = layout === 'horizontal';
  return JSON.stringify({ preset: grid ? 'grid' : 'list', iconSize: grid ? 'sm' : 'md' });
}

function convertSingleLink(widget: DashboardExportWidget): void {
  const cfg = parseConfig(widget.configJson);
  const url = typeof cfg['url'] === 'string' ? cfg['url'].trim() : '';
  const background = typeof cfg['background'] === 'string' ? cfg['background'] : '';

  widget.type = 'app_shortcuts';
  widget.configJson = JSON.stringify({
    preset: 'hero',
    subtitle: text(cfg['subtitle'], 200),
    background: BACKGROUND_PATTERN.test(background) ? background : null,
  });
  widget.publicVisibility = 'visible';
  widget.shortcutGroups = [];
  widget.shortcuts = [];
  delete widget.links;

  if (ShortcutUrlSchema.safeParse(url).success && !hasControlCharacter(url)) {
    widget.shortcuts.push({
      name: (text(cfg['label'], Infinity) ?? url).slice(0, 100),
      url,
      iconKey: text(cfg['iconKey'], 128),
      iconAssetId: null,
      iconOverrideAssetId: null,
      pingEnabled: false,
      orderIndex: 0,
      groupIndex: null,
    });
  }
}

function convertLinksList(widget: DashboardExportWidget): void {
  widget.type = 'app_shortcuts';
  widget.configJson = linksConfig(parseConfig(widget.configJson)['layout']);
  widget.publicVisibility = 'visible';
  widget.shortcutGroups = [];
  widget.shortcuts = (widget.links ?? []).map(linkToShortcut);
  delete widget.links;
}

/** Convert legacy link widgets in place. Call after schema validation. */
export function upgradeLegacyLinkWidgets(payload: DashboardExport): void {
  for (const ph of payload.placeholders) {
    let firstLinksWidget: DashboardExportWidget | null = null;

    for (const widget of ph.widgets) {
      if (widget.type === 'single_link') {
        convertSingleLink(widget);
      } else if (widget.type === 'links_list') {
        convertLinksList(widget);
        firstLinksWidget ??= widget;
      } else {
        // Links only ever belonged to links_list widgets.
        delete widget.links;
      }
    }

    // v1 exports kept links on the placeholder; they belong to the first links widget.
    const phLinks = ph.links ?? [];
    delete ph.links;
    if (phLinks.length === 0) continue;

    if (!firstLinksWidget) {
      firstLinksWidget = {
        type: 'app_shortcuts',
        orderIndex: ph.widgets.length,
        configJson: linksConfig('vertical'),
        publicVisibility: 'visible',
        shortcutGroups: [],
        shortcuts: [],
      };
      ph.widgets.push(firstLinksWidget);
    }
    firstLinksWidget.shortcuts = [
      ...(firstLinksWidget.shortcuts ?? []),
      ...phLinks.map(linkToShortcut),
    ];
  }
}

type Row = Record<string, unknown>;

function rowLink(row: Row): DashboardExportLink {
  return {
    title: typeof row['title'] === 'string' ? row['title'] : '',
    url: typeof row['url'] === 'string' ? row['url'] : '',
    iconKey: typeof row['iconKey'] === 'string' ? row['iconKey'] : null,
    iconOverrideKey: null,
    orderIndex: typeof row['orderIndex'] === 'number' ? row['orderIndex'] : 0,
  };
}

/**
 * #104: backups made before the Links widget hold `links_list` / `single_link`
 * widget rows and `linksListItems`. Convert them to Links widgets and
 * `appShortcuts` rows, reusing source ids the way migration 0036 does.
 */
export function upgradeLegacyBackupLinks(
  widgetRows: Row[],
  linkRows: Row[],
): { widgets: Row[]; shortcuts: Row[] } {
  const linksByWidget = new Map<unknown, Row[]>();
  for (const link of linkRows) {
    const list = linksByWidget.get(link['widgetInstanceId']) ?? [];
    list.push(link);
    linksByWidget.set(link['widgetInstanceId'], list);
  }

  const shortcuts: Row[] = [];
  const widgets = widgetRows.map((row) => {
    const type = row['type'];
    if (type !== 'links_list' && type !== 'single_link') return row;

    const sourceLinks = (linksByWidget.get(row['id']) ?? [])
      .slice()
      .sort((a, b) => rowLink(a).orderIndex - rowLink(b).orderIndex);
    const widget: DashboardExportWidget = {
      type,
      orderIndex: 0,
      configJson: typeof row['configJson'] === 'string' ? row['configJson'] : '{}',
      links: sourceLinks.map(rowLink),
    };
    if (type === 'single_link') convertSingleLink(widget);
    else convertLinksList(widget);

    (widget.shortcuts ?? []).forEach((sc, index) => {
      shortcuts.push({
        id: type === 'single_link' ? row['id'] : sourceLinks[index]!['id'],
        widgetInstanceId: row['id'],
        groupId: null,
        name: sc.name,
        url: sc.url,
        iconKey: sc.iconKey,
        iconAssetId: null,
        iconOverrideAssetId: null,
        pingEnabled: 0,
        orderIndex: sc.orderIndex,
        createdAt: row['createdAt'],
        updatedAt: row['updatedAt'],
      });
    });

    return {
      ...row,
      type: widget.type,
      configJson: widget.configJson,
      publicVisibility: widget.publicVisibility,
    };
  });

  return { widgets, shortcuts };
}
