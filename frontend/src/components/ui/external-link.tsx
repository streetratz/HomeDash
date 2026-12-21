import type { AnchorHTMLAttributes } from 'react';
import { ExternalLink as ExternalLinkIcon } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export interface ExternalLinkProps extends Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'target' | 'rel'
> {
  /** Show the visible new-tab arrow after the content (default true). */
  showIcon?: boolean;
  iconClassName?: string;
  /** Screen-reader cue; omit when the visible text already says it opens a new tab. */
  srHint?: boolean;
}

/**
 * The one way to link outside HomeDash: a new tab with `noopener noreferrer`,
 * the same arrow cue everywhere, and a screen-reader hint.
 */
export function ExternalLink({
  showIcon = true,
  iconClassName,
  srHint = true,
  children,
  ...props
}: ExternalLinkProps) {
  return (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {children}
      {showIcon && (
        <ExternalLinkIcon aria-hidden="true" className={cn('h-3 w-3 shrink-0', iconClassName)} />
      )}
      {srHint && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}
