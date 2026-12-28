/**
 * 004 Phase 5 (T026): Calendar widget display component.
 *
 * Default view: today's agenda list with an expand button that opens
 * a full-screen month view overlay with prev/next month navigation.
 */

import { useMemo, useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Expand, CalendarDays, RefreshCw } from 'lucide-react';
import { Button } from '../ui/button.js';
import { Skeleton } from '../ui/skeleton.js';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import {
  useCalendarSources,
  useSyncCalendarSource,
  useWidgetCalendarEvents,
} from '../../state/calendarHooks.js';
import { AgendaView } from '../calendar/AgendaView.js';
import { FullScreenCalendar } from '../calendar/FullScreenCalendar.js';
import { useAuthMe, useClockFormat } from '../../state/bootstrap.js';
import { AddCalendarEvent, CalendarActions } from '../calendar/EventActions.js';
import { useIsPublicView } from '../../state/publicView.js';
import { toCalendarDateKey, toLocalDateKey } from '../../lib/calendarDates.js';
import { useCollectionDisplay } from '../../state/collectionHooks.js';
import { useWidgetActive } from '../../hooks/usePolledQuery.js';
import { useLocalDay } from '../../hooks/useLocalDay.js';
import { formatRelativeTime } from '../../lib/format.js';

interface CalendarConfig {
  sourceIds: string[];
  birthdaySourceIds: string[];
  collectionStreamIds: string[];
  viewMode: 'compact' | 'expanded';
  daysAhead: number;
  maxEvents: number;
  showLocation: boolean;
  showPrivateEvents: boolean;
}

function parseConfig(widget: WidgetDisplayProps['widget']): CalendarConfig {
  const raw = (widget.config ?? {}) as Partial<CalendarConfig>;
  return {
    sourceIds: raw.sourceIds ?? [],
    birthdaySourceIds: raw.birthdaySourceIds ?? [],
    collectionStreamIds: raw.collectionStreamIds ?? [],
    viewMode: raw.viewMode === 'compact' ? 'compact' : 'expanded',
    daysAhead: raw.daysAhead ?? 7,
    maxEvents: raw.maxEvents ?? 25,
    showLocation: raw.showLocation ?? true,
    showPrivateEvents: raw.showPrivateEvents ?? false,
  };
}

function useCurrentTime(): number {
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return currentTime;
}

export function CalendarWidget({ widget }: WidgetDisplayProps) {
  const config = parseConfig(widget);
  const auth = useAuthMe();
  const isPublic = useIsPublicView();
  const [expanded, setExpanded] = useState(false);
  const closeMonth = useCallback(() => setExpanded(false), []);
  const { hour12 } = useClockFormat();
  const syncMutation = useSyncCalendarSource();
  const [syncing, setSyncing] = useState(false);
  const visible = useWidgetActive();
  const collectionEnabled = config.collectionStreamIds.length > 0;
  const collectionQuery = useCollectionDisplay(
    widget.id,
    { daysAhead: config.daysAhead },
    collectionEnabled && visible && !expanded,
  );

  const sourcesQuery = useCalendarSources({ enabled: !isPublic && config.sourceIds.length > 0 });
  const currentTime = useCurrentTime();

  // Compute most recent sync time across configured sources
  const lastSyncLabel = useMemo(() => {
    const sources = isPublic ? [] : sourcesQuery.data ?? [];
    const syncTimes = sources
      .filter((s) => s.enabled && config.sourceIds.includes(s.id) && s.lastSyncAt)
      .map((s) => new Date(s.lastSyncAt!).getTime());
    if (syncTimes.length === 0) return null;
    return formatRelativeTime(Math.max(...syncTimes), currentTime);
  }, [sourcesQuery.data, config.sourceIds, currentTime, isPublic]);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    try {
      const selected = sourcesQuery.data?.filter(s => s.enabled && config.sourceIds.includes(s.id)) ?? [];
      await Promise.all(selected.map(s => syncMutation.mutateAsync(s.id)));
      // Brief minimum spin so user sees feedback
      await new Promise((r) => setTimeout(r, 600));
    } finally {
      setSyncing(false);
    }
  }, [config.sourceIds, sourcesQuery.data, syncMutation]);

  const today = useLocalDay();

  // Stable date range — start of today to daysAhead days out.
  // Uses start-of-day so past events today still appear in the agenda.
  const { from, to, visibleFrom, visibleTo } = useMemo(() => {
    const [year, month, day] = today.split('-').map(Number) as [number, number, number];
    const start = new Date(year, month - 1, day);
    const end = new Date(start);
    end.setDate(end.getDate() + config.daysAhead);
    const queryStart = new Date(start);
    queryStart.setDate(queryStart.getDate() - 1);
    const queryEnd = new Date(end);
    queryEnd.setDate(queryEnd.getDate() + 1);
    return {
      from: queryStart.toISOString(),
      to: queryEnd.toISOString(),
      visibleFrom: toLocalDateKey(start),
      visibleTo: toLocalDateKey(end),
    };
  }, [config.daysAhead, today]);

  const eventsQuery = useWidgetCalendarEvents(widget.id, from, to, config.sourceIds.length > 0);

  if (config.sourceIds.length === 0 && !collectionEnabled) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={CalendarDays}
        message="No calendars set up"
        detail="Open widget settings to choose calendar sources."
      />
    );
  }

  if (eventsQuery.isError && !eventsQuery.data && !collectionEnabled) {
    return (
      <WidgetState
        kind="error"
        message="Couldn’t load the calendar"
        onRetry={() => void eventsQuery.refetch()}
        retrying={eventsQuery.isFetching}
      />
    );
  }

  // Skeleton on first load only; refetches and syncs keep the agenda on screen.
  if (
    !collectionEnabled &&
    ((!sourcesQuery.data && sourcesQuery.isLoading) || (!eventsQuery.data && eventsQuery.isLoading))
  ) {
    return (
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  const rawEvents = eventsQuery.data ?? [];
  const visibleEvents = rawEvents.filter((event) => {
    const key = toCalendarDateKey(event.startAt, event.isAllDay);
    return key >= visibleFrom && key <= visibleTo;
  });
  // Filter private events unless config says to show them
  const filteredEvents = config.showPrivateEvents
    ? visibleEvents
    : visibleEvents.filter((ev) => !ev.isPrivate);
  const events = filteredEvents.slice(0, config.maxEvents);
  const sources = isPublic ? [] : sourcesQuery.data ?? [];
  const birthdayIds = new Set(config.birthdaySourceIds);
  for (const source of sources) {
    if (source.type === 'birthday_local') birthdayIds.add(source.id);
  }
  const addSources = !isPublic && auth.data?.user?.isAdmin
    ? sources.filter(s => s.type === 'microsoft' && s.enabled && s.oauthAccountId && config.sourceIds.includes(s.id))
    : [];

  return (
    <CalendarActions widgetId={widget.id} sources={addSources}>
    <div className="flex h-full min-w-0 flex-col px-3 py-2">
      {/* Toolbar: expand left, sync right */}
      <div className="flex items-center justify-between shrink-0 pb-1">
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11"
          title="Open month view"
          onClick={() => setExpanded(true)}
        >
          <Expand className="h-3 w-3" />
        </Button>
        {!isPublic && auth.data?.user?.isAdmin && config.sourceIds.length > 0 && (
          <div className="flex items-center gap-1">
            <AddCalendarEvent date={today} />
            {lastSyncLabel && (
              <span className="text-xs text-muted-foreground">Synced {lastSyncLabel}</span>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="touch-target h-6 w-6"
              title="Sync calendars"
              aria-label="Sync calendars"
              onClick={() => void handleSync()}
              disabled={syncing}
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        )}
      </div>

      {/* Agenda */}
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        {collectionEnabled && collectionQuery.isLoading && (
          <p role="status" className="text-sm">
            Loading collections…
          </p>
        )}
        {collectionEnabled && collectionQuery.isError && (
          <div role="alert" className="text-sm">
            {collectionQuery.denied
              ? 'Collections unavailable for this view.'
              : collectionQuery.stale
                ? 'Collections may be out of date.'
                : 'Collections unavailable.'}
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => void collectionQuery.refetch()}
            >
              Retry collections
            </Button>
          </div>
        )}
        {collectionQuery.data && collectionQuery.data.state !== 'ready' && (
          <p className="py-3 text-sm text-muted-foreground">
            {
              {
                unconfigured: 'Household collections have not been configured.',
                not_selected: 'No collection streams selected.',
                disabled: 'Selected collection streams are disabled.',
                no_dates_in_range: 'No collections in this date range.',
                exhausted: 'The explicit collection dates have ended.',
                no_dates: 'No collections to show.',
                ready: '',
              }[collectionQuery.data.state]
            }
          </p>
        )}
        {eventsQuery.isError && (
          <p role="alert" className="text-sm">
            Provider events unavailable.{' '}
            <Button
              className="min-h-11"
              variant="outline"
              onClick={() => void eventsQuery.refetch()}
            >
              Retry calendars
            </Button>
          </p>
        )}
        <AgendaView
          birthdayIds={birthdayIds}
          events={events}
          sources={sources}
          showLocation={config.viewMode === 'expanded' && config.showLocation}
          compact={config.viewMode === 'compact'}
          hour12={hour12}
          collections={collectionQuery.data}
        />
      </div>

      {/* Full-screen month overlay — portalled to body to escape widget transforms */}
      {expanded &&
        createPortal(
          <FullScreenCalendar
            birthdayIds={birthdayIds}
            widgetId={widget.id}
            hasProviderSources={config.sourceIds.length > 0}
            sources={sources}
            showPrivateEvents={config.showPrivateEvents}
            onClose={closeMonth}
            collectionWidgetId={collectionEnabled ? widget.id : undefined}
            householdToday={collectionQuery.data?.householdToday ?? undefined}
          />,
          document.body,
        )}
    </div>
    </CalendarActions>
  );
}
