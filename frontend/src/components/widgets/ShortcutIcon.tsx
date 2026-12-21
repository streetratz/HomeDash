import { createElement } from 'react';
import { Globe, icons as lucideIcons } from 'lucide-react';
import { isCdnIcon, parseCdnIcon, cdnIconUrl } from '../IconPicker.js';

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
  const imageSrc = iconKey && isCdnIcon(iconKey) ? cdnIconUrl(parseCdnIcon(iconKey)) : null;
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
  if (iconKey && iconKey in lucideIcons) {
    return createElement(lucideIcons[iconKey as keyof typeof lucideIcons], {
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
