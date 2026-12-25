import { Sun, Moon } from 'lucide-react';
import { Button } from './ui/button.js';
import type { AuthUser } from '../state/bootstrap.js';
import { useChangeTheme, useTheme } from '../state/settings.js';

interface ThemeToggleProps {
  user: AuthUser | null;
  /** Renders a full-width menu row with visible text instead of an icon button. */
  showLabel?: boolean;
}

/**
 * Flips between light and dark from whatever is painted now. Choosing a side
 * here replaces a `system` preference; Settings offers the three-way choice.
 */
export function ThemeToggle({ user, showLabel = false }: ThemeToggleProps) {
  const { resolved } = useTheme();
  const changeTheme = useChangeTheme(user !== null);
  const label = resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = resolved === 'dark' ? Sun : Moon;

  if (showLabel) {
    return (
      <Button
        variant="ghost"
        className="min-h-11 justify-start"
        onClick={() => void changeTheme(resolved === 'dark' ? 'light' : 'dark')}
        data-testid="theme-toggle"
      >
        <Icon className="mr-2 h-4 w-4" aria-hidden="true" />
        {label}
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => void changeTheme(resolved === 'dark' ? 'light' : 'dark')}
      data-testid="theme-toggle"
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </Button>
  );
}
