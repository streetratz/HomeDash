import { Sun, Moon } from 'lucide-react';
import { Button } from './ui/button.js';
import type { AuthUser } from '../state/bootstrap.js';
import { useChangeTheme, useTheme } from '../state/settings.js';

interface ThemeToggleProps {
  user: AuthUser | null;
}

/**
 * Flips between light and dark from whatever is painted now. Choosing a side
 * here replaces a `system` preference; Settings offers the three-way choice.
 */
export function ThemeToggle({ user }: ThemeToggleProps) {
  const { resolved } = useTheme();
  const changeTheme = useChangeTheme(user !== null);
  const label = resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => void changeTheme(resolved === 'dark' ? 'light' : 'dark')}
      data-testid="theme-toggle"
    >
      {resolved === 'dark' ? (
        <Sun className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5" aria-hidden="true" />
      )}
    </Button>
  );
}
