import { createElement } from 'react';
import { Globe } from 'lucide-react';
import { isCdnIcon, isLucideIconKey, parseCdnIcon, cdnIconUrl } from '../../lib/iconKeys.js';
import { useLucideIcon } from '../../lib/lucideIcons.js';

interface ShortcutIconProps {
  iconKey: string | null;
  iconUrl?: string | null;
  /** Size and layout classes shared by every icon kind. */
  className: string;
  /** Colour classes for vector (Lucide) icons. */
  toneClassName?: string;
}

function hideOnError(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.display = 'none';
}

/** Shared icon renderer for Links: dashboard-icons CDN, Lucide name, remote URL, or a globe. */
export function ShortcutIcon({
  iconKey,
  iconUrl,
  className,
  toneClassName = 'text-muted-foreground',
}: ShortcutIconProps) {
  const imageSrc = isCdnIcon(iconKey) ? cdnIconUrl(parseCdnIcon(iconKey)) : null;
  const LucideGlyph = useLucideIcon(!imageSrc && isLucideIconKey(iconKey) ? iconKey : null);
  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt=""
        className={`${className} rounded object-contain`}
        loading="lazy"
        onError={hideOnError}
      />
    );
  }
  if (LucideGlyph === undefined) {
    // Reserve the space while the Lucide set loads so the tile doesn't shift.
    return <span className={`${className} inline-block`} aria-hidden />;
  }
  if (LucideGlyph) {
    return createElement(LucideGlyph, {
      className: `${className} ${toneClassName}`,
      'aria-hidden': true,
    });
  }
  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt=""
        className={`${className} rounded object-contain`}
        loading="lazy"
        onError={hideOnError}
      />
    );
  }
  return <Globe className={`${className} ${toneClassName} opacity-60`} aria-hidden />;
}
