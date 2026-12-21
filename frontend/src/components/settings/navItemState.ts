/**
 * Shared current/idle styling for Settings navigation items. The current item
 * is marked by weight and a leading bar as well as the fill, so it does not
 * rely on a subtle background alone (#82).
 */
export function navItemStateClasses(isActive: boolean): string {
  return isActive
    ? 'relative bg-accent font-semibold text-accent-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary'
    : 'font-medium text-muted-foreground hover:bg-accent/50 hover:text-foreground';
}
