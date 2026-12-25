import { useId } from 'react';
import { Label } from '../ui/label.js';

/**
 * A labelled settings row. The label is always associated with its control:
 * pass `htmlFor` when the control already has an id, or pass a render function
 * and put the generated id on the control. Use `group` for a set of buttons
 * (segmented pickers) so the label names the group instead.
 */
export function FieldRow({
  label,
  htmlFor,
  group = false,
  children,
}: {
  label: string;
  htmlFor?: string;
  group?: boolean;
  children: React.ReactNode | ((controlId: string) => React.ReactNode);
}) {
  const generatedId = useId();
  const controlId = htmlFor ?? generatedId;
  const labelId = `${controlId}-label`;
  const content = typeof children === 'function' ? children(controlId) : children;

  return (
    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1.5fr] sm:gap-3">
      {group ? (
        <span id={labelId} className="text-sm font-medium leading-none text-muted-foreground">
          {label}
        </span>
      ) : (
        <Label id={labelId} htmlFor={controlId} className="text-sm text-muted-foreground">
          {label}
        </Label>
      )}
      {group ? (
        <div role="group" aria-labelledby={labelId}>
          {content}
        </div>
      ) : (
        <div>{content}</div>
      )}
    </div>
  );
}
