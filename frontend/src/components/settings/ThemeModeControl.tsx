import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import type { AuthUser } from '../../state/bootstrap.js';
import { useChangeTheme, useTheme, type ThemeMode } from '../../state/settings.js';

const OPTIONS: { value: ThemeMode; label: string; Icon: LucideIcon }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

/** Three-way theme choice built on native radios for keyboard and AT support. */
export function ThemeModeControl({
  user,
  labelledBy,
}: {
  user: AuthUser | null;
  labelledBy: string;
}) {
  const { mode } = useTheme();
  const changeTheme = useChangeTheme(user !== null);

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="inline-flex rounded-md border border-input bg-muted p-0.5"
      data-testid="theme-mode-control"
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <label key={value} className="relative">
          <input
            type="radio"
            name="theme-mode"
            value={value}
            checked={mode === value}
            onChange={() => void changeTheme(value)}
            className="peer sr-only"
          />
          <span className="flex cursor-pointer items-center gap-1.5 [@media(pointer:coarse)]:min-h-10 rounded-[calc(var(--radius)-4px)] px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground peer-checked:bg-background peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </span>
        </label>
      ))}
    </div>
  );
}
