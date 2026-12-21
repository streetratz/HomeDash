/**
 * Stored icon keys: "cdn:<name>" for dashboard-icons images, or a PascalCase
 * Lucide name (e.g. "Globe").
 */

/** Resolve a stored "cdn:" icon name to its backend-served image URL. */
export function cdnIconUrl(cdnName: string): string {
  return `/api/public/icons/dashboard/${encodeURIComponent(cdnName)}.png`;
}

/** Check if an icon key is a CDN dashboard icon. */
export function isCdnIcon(iconKey: string | null): iconKey is string {
  return !!iconKey?.startsWith('cdn:');
}

/** Extract the CDN name from a stored icon key. */
export function parseCdnIcon(iconKey: string): string {
  return iconKey.slice(4);
}

/** Whether a key could name a Lucide icon, so the icon set is worth loading. */
export function isLucideIconKey(iconKey: string | null): iconKey is string {
  return !!iconKey && /^[A-Z][A-Za-z0-9]*$/.test(iconKey);
}
