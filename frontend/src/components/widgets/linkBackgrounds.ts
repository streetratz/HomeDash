/** Hero-tile backgrounds for the Links widget (gradient presets or a hex colour). */
export const GRADIENT_PRESETS: Record<string, string> = {
  'gradient-blue': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'gradient-green': 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
  'gradient-orange': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'gradient-dark': 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
  'gradient-sunset': 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'gradient-ocean': 'linear-gradient(135deg, #2193b0 0%, #6dd5ed 100%)',
};

const HEX_COLOUR = /^#[0-9a-fA-F]{3,8}$/;

/** Inline style for a background value; unknown values fall back to the card default. */
export function resolveLinkBackground(bg: string | null | undefined): React.CSSProperties | null {
  if (!bg) return null;
  const gradient = GRADIENT_PRESETS[bg];
  if (gradient) return { background: gradient };
  if (HEX_COLOUR.test(bg)) return { backgroundColor: bg };
  return null;
}

type Rgb = readonly [number, number, number];

/** `--on-media` and `--surface-media` in index.css. */
const LIGHT_TEXT: Rgb = [250, 250, 250];
const DARK_TEXT: Rgb = [9, 9, 11];
/** Strength of the scrim painted under the text (`bg-media/20` or `bg-media-fg/20`). */
const SCRIM = 0.2;

function parseHex(hex: string): Rgb | null {
  let h = hex.replace('#', '');
  if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join('');
  if (h.length !== 6 && h.length !== 8) return null;
  // Alpha is ignored: tiles treat the chosen colour as opaque.
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const mix = (c: Rgb, over: Rgb, alpha: number): Rgb =>
  c.map((v, i) => v * (1 - alpha) + over[i]! * alpha) as unknown as Rgb;

function backgroundStops(bg: string): Rgb[] {
  const source = GRADIENT_PRESETS[bg] ?? (HEX_COLOUR.test(bg) ? bg : '');
  return (source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [])
    .map(parseHex)
    .filter((c): c is Rgb => c !== null);
}

export type LinkForeground = 'light' | 'dark';

/**
 * Worst-case contrast across every colour stop for light text on a dark scrim
 * and for dark text on a light scrim.
 */
export function linkForegroundContrast(bg: string): Record<LinkForeground, number> | null {
  const stops = backgroundStops(bg);
  if (stops.length === 0) return null;
  return {
    light: Math.min(...stops.map((c) => contrastRatio(LIGHT_TEXT, mix(c, DARK_TEXT, SCRIM)))),
    dark: Math.min(...stops.map((c) => contrastRatio(DARK_TEXT, mix(c, LIGHT_TEXT, SCRIM)))),
  };
}

/** Text tone for a custom tile background, or null when the card default applies. */
export function linkForeground(bg: string | null | undefined): LinkForeground | null {
  const contrast = bg ? linkForegroundContrast(bg) : null;
  if (!contrast) return null;
  return contrast.light >= contrast.dark ? 'light' : 'dark';
}
