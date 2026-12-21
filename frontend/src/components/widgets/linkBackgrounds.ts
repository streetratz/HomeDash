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
