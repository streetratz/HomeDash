import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, Inbox, Loader2, Settings2 } from 'lucide-react';
import { cn } from '../../lib/utils.js';

interface WidgetStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface WidgetStateBase {
  /** One short sentence; the main line of the state. */
  message: string;
  /** Optional secondary line, e.g. where to fix it or a raw error. */
  detail?: ReactNode;
  icon?: LucideIcon;
  /** Fill the tile (default) or sit as a compact block inside a section. */
  fill?: boolean;
  testId?: string;
  className?: string;
}

export type WidgetStateProps = WidgetStateBase &
  (
    | { kind: 'loading' }
    | { kind: 'error'; onRetry: () => void; retrying?: boolean }
    | { kind: 'unconfigured' | 'empty'; action?: WidgetStateAction }
  );

const DEFAULT_ICONS = {
  loading: Loader2,
  error: AlertTriangle,
  unconfigured: Settings2,
  empty: Inbox,
} satisfies Record<WidgetStateProps['kind'], LucideIcon>;

const BUTTON =
  'inline-flex min-h-8 items-center rounded-md border border-border px-3 text-xs font-medium text-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-muted active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/**
 * The one way a widget shows loading, error, unconfigured and empty states:
 * same layout, icon size, type scale and action styling everywhere.
 */
export function WidgetState(props: WidgetStateProps) {
  const { kind, message, detail, fill = true, testId, className } = props;
  const Icon = props.icon ?? DEFAULT_ICONS[kind];
  const role = kind === 'error' ? 'alert' : kind === 'loading' ? 'status' : undefined;

  return (
    <div
      role={role}
      aria-live={kind === 'loading' ? 'polite' : undefined}
      data-testid={testId}
      data-widget-state={kind}
      className={cn(
        'flex flex-col items-center justify-center gap-2 p-4 text-center',
        fill ? 'h-full' : 'min-h-28',
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'h-5 w-5 shrink-0',
          kind === 'error' ? 'text-warning-fg' : 'text-muted-foreground',
          kind === 'loading' && 'motion-safe:animate-spin',
        )}
      />
      <p
        className={cn(
          'max-w-full text-sm',
          kind === 'unconfigured' ? 'font-medium text-foreground' : 'text-muted-foreground',
        )}
      >
        {message}
      </p>
      {detail && <p className="max-w-full break-words text-xs text-muted-foreground">{detail}</p>}
      {props.kind === 'error' && (
        <button type="button" onClick={props.onRetry} disabled={props.retrying} className={BUTTON}>
          {props.retrying ? 'Retrying…' : 'Retry'}
        </button>
      )}
      {(props.kind === 'unconfigured' || props.kind === 'empty') &&
        props.action &&
        (props.action.href ? (
          <a href={props.action.href} onClick={props.action.onClick} className={BUTTON}>
            {props.action.label}
          </a>
        ) : (
          <button type="button" onClick={props.action.onClick} className={BUTTON}>
            {props.action.label}
          </button>
        ))}
    </div>
  );
}
