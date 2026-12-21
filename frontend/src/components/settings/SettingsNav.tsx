/**
 * Unified Settings navigation, driven by {@link SETTINGS_GROUPS}. Desktop renders
 * a grouped left rail ({@link SettingsNav}) that collapses in place to an
 * icon-only rail, toggled by {@link SettingsRailToggle} in the page header;
 * mobile renders a full-width button naming the current section that opens the
 * same list in a slide-in drawer ({@link SettingsNavTrigger}), so the app
 * header keeps the only hamburger. The caller owns the active leaf id, URL,
 * and collapsed state; these components only render and report selection.
 */

import { useState } from 'react';
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '../ui/button.js';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../ui/sheet.js';
import { getVisibleGroups, type SettingsGroup } from './settingsNavConfig.js';
import { navItemStateClasses } from './navItemState.js';

/** Shared id linking {@link SettingsRailToggle}'s `aria-controls` to the rail. */
const SETTINGS_RAIL_ID = 'settings-primary-rail';

interface SettingsNavProps {
  activeLeafId: string;
  isAdmin: boolean;
  onSelect: (leafId: string) => void;
}

function NavList({
  groups,
  activeLeafId,
  onSelect,
  collapsed = false,
}: {
  groups: SettingsGroup[];
  activeLeafId: string;
  onSelect: (leafId: string) => void;
  collapsed?: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group, groupIndex) => (
        <div key={group.id} className="flex flex-col gap-0.5">
          {collapsed ? (
            groupIndex > 0 && (
              <div className="mx-auto mb-2 h-px w-6 bg-border/60" aria-hidden="true" />
            )
          ) : (
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
          )}
          {group.leaves.map((leaf) => {
            const Icon = leaf.icon;
            const isActive = leaf.id === activeLeafId;
            return (
              <button
                type="button"
                key={leaf.id}
                onClick={() => onSelect(leaf.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={collapsed ? leaf.label : undefined}
                title={collapsed ? leaf.label : undefined}
                className={`flex min-h-11 w-full items-center gap-2 whitespace-nowrap rounded-md py-2 text-sm transition-colors ${
                  collapsed ? 'justify-center px-0' : 'px-3'
                } ${navItemStateClasses(isActive)}`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{leaf.label}</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function SettingsNavTrigger({ activeLeafId, isAdmin, onSelect }: SettingsNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const groups = getVisibleGroups(isAdmin);

  const activeGroup = groups.find((group) => group.leaves.some((leaf) => leaf.id === activeLeafId));
  const activeLeaf = activeGroup?.leaves.find((leaf) => leaf.id === activeLeafId);
  const ActiveIcon = activeLeaf?.icon;

  function handleSelect(leafId: string) {
    setDrawerOpen(false);
    onSelect(leafId);
  }

  return (
    <div className="lg:hidden">
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent/50"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="sr-only">Settings section:</span>
              {ActiveIcon && <ActiveIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
              {activeGroup && (
                <>
                  <span className="shrink-0 text-muted-foreground">{activeGroup.label}</span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    ·
                  </span>
                </>
              )}
              <span className="truncate">{activeLeaf?.label ?? 'Choose a section'}</span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 overflow-y-auto p-6">
          <SheetHeader className="mb-4 text-left">
            <SheetTitle>Settings</SheetTitle>
          </SheetHeader>
          <nav aria-label="Settings sections">
            <NavList groups={groups} activeLeafId={activeLeafId} onSelect={handleSelect} />
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function SettingsNav({
  activeLeafId,
  isAdmin,
  onSelect,
  collapsed = false,
}: SettingsNavProps & { collapsed?: boolean }) {
  const groups = getVisibleGroups(isAdmin);

  return (
    <nav
      id={SETTINGS_RAIL_ID}
      className={`hidden lg:block lg:shrink-0 lg:border-r lg:border-border ${
        collapsed ? 'lg:w-14 lg:pr-2' : 'lg:w-48 lg:pr-4'
      }`}
      aria-label="Settings sections"
    >
      <NavList
        groups={groups}
        activeLeafId={activeLeafId}
        onSelect={onSelect}
        collapsed={collapsed}
      />
    </nav>
  );
}

/**
 * Desktop-only control that collapses / expands {@link SettingsNav} in place.
 * It lives in the page header, left of the title.
 */
export function SettingsRailToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={onToggle}
      aria-expanded={!collapsed}
      aria-controls={SETTINGS_RAIL_ID}
      aria-label={collapsed ? 'Expand settings menu' : 'Collapse settings menu'}
      className="hidden h-11 w-11 shrink-0 lg:inline-flex"
    >
      {collapsed ? (
        <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
      ) : (
        <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
      )}
    </Button>
  );
}
