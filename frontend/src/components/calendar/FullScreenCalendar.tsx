/**
 * Full-screen month calendar overlay.
 *
 * Opened from the CalendarWidget expand button. Shows a month grid with
 * prev/next navigation and a day detail panel on click.
 */

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, MapPin, Calendar } from 'lucide-react';
import { Button } from '../ui/button.js';
import type { CalendarEvent, CalendarSource } from '../../state/calendarHooks.js';
import { useWidgetCalendarEvents } from '../../state/calendarHooks.js';
import { useClockFormat } from '../../state/bootstrap.js';
import { toCalendarDateKey } from '../../lib/calendarDates.js';
import { useCollectionDisplay } from '../../state/collectionHooks.js';
import { CollectionGroup } from './CollectionGroup.js';
import { addCollectionDays } from '../../lib/collectionDates.js';
import { useIsTopScrim } from '../../lib/scrimStack.js';

export interface FullScreenCalendarProps {
  /** Calendar widget whose saved sources supply the events. */
  widgetId: string;
  hasProviderSources: boolean;
  sources: CalendarSource[];
  showPrivateEvents?: boolean;
  onClose: () => void;
  collectionWidgetId?: string | undefined;
  householdToday?: string | undefined;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_COLOR = '#3b82f6';
const MAX_DOTS = 3;

/**
 * Phone day markers (#88): one dot per event in its source colour, a ring for
 * collections, and "+N" past three. Decorative; the day button names the counts.
 */
function DayDots({ colors, collections }: { colors: readonly string[]; collections: number }) {
  const total = colors.length + (collections > 0 ? 1 : 0);
  if (total === 0) return null;
  const shown = colors.slice(0, collections > 0 ? MAX_DOTS - 1 : MAX_DOTS);
  return (
    <span aria-hidden="true" className="flex h-2 items-center gap-0.5 sm:hidden" data-day-dots>
      {collections > 0 && <span className="h-1.5 w-1.5 rounded-full ring-1 ring-inset ring-foreground/70" />}
      {shown.map((color, i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full ring-1 ring-inset ring-foreground/15"
          style={{ backgroundColor: color }}
        />
      ))}
      {total > MAX_DOTS && (
        <span className="text-[9px] leading-none text-muted-foreground">+{total - MAX_DOTS}</span>
      )}
    </span>
  );
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

function formatTimeRange(
  startAt: string,
  endAt: string,
  hour12?: boolean,
  startTz?: string,
): string {
  const opts: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    hour12,
    timeZone: startTz || undefined,
  };
  const fmt = new Intl.DateTimeFormat(undefined, opts);
  const start = fmt.format(new Date(startAt));
  const end = fmt.format(new Date(endAt));
  return `${start} – ${end}`;
}

export function FullScreenCalendar({
  widgetId,
  hasProviderSources,
  sources,
  showPrivateEvents,
  onClose,
  collectionWidgetId,
  householdToday,
}: FullScreenCalendarProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const navigated = useRef(false);
  const previousHousehold = useRef(householdToday);
  const todayKey = toDateKey(new Date());
  const { hour12 } = useClockFormat();

  const isTopScrim = useIsTopScrim();
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = householdToday ? new Date(`${householdToday}T12:00:00`) : new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState<string>(householdToday ?? todayKey);
  const range = {
    from: `${currentMonth.year}-${pad(currentMonth.month + 1)}-01`,
    to: `${currentMonth.year}-${pad(currentMonth.month + 1)}-${pad(getDaysInMonth(currentMonth.year, currentMonth.month))}`,
  };
  const collectionQuery = useCollectionDisplay(
    collectionWidgetId ?? '',
    range,
    !!collectionWidgetId,
  );
  const householdKey = collectionQuery.data?.householdToday ?? householdToday;
  useEffect(() => {
    if (!householdKey || householdKey === previousHousehold.current) return;
    if (!navigated.current) {
      const [y, m] = householdKey.split('-').map(Number);
      setCurrentMonth({ year: y!, month: m! - 1 });
      setSelectedDate(householdKey);
    }
    previousHousehold.current = householdKey;
  }, [householdKey]);

  // Fetch events for the full visible month range (includes overflow days from prev/next month)
  const [from, to] = useMemo(() => {
    const { year, month } = currentMonth;
    const start = new Date(year, month, 1);
    // Go back to fill the first week row
    start.setDate(start.getDate() - start.getDay());
    const end = new Date(year, month + 1, 0);
    // Go forward to fill the last week row
    end.setDate(end.getDate() + (6 - end.getDay()) + 1);
    // Include UTC-midnight all-day events on the visible edge dates.
    start.setDate(start.getDate() - 1);
    end.setDate(end.getDate() + 1);
    return [start.toISOString(), end.toISOString()] as const;
  }, [currentMonth]);

  const eventsQuery = useWidgetCalendarEvents(widgetId, from, to, hasProviderSources);
  const events = useMemo(() => {
    const raw = eventsQuery.data ?? [];
    return showPrivateEvents ? raw : raw.filter((ev) => !ev.isPrivate);
  }, [eventsQuery.data, showPrivateEvents]);

  // Trap focus while modal, restore its originating control on close.
  useEffect(() => {
    const previous = document.activeElement;
    dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key !== 'Tab') return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), [tabindex="0"]',
      );
      if (!controls?.length) return;
      const first = controls[0]!;
      const last = controls[controls.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [onClose]);

  const sourceMap = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);

  // Build event map: dateKey → CalendarEvent[]
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = toCalendarDateKey(event.startAt, event.isAllDay);
      const list = map.get(key);
      if (list) {
        list.push(event);
      } else {
        map.set(key, [event]);
      }
    }
    return map;
  }, [events]);

  const { year, month } = currentMonth;
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);

  const monthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1));

  const prevMonth = useCallback(() => {
    navigated.current = true;
    setCurrentMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { ...prev, month: prev.month - 1 };
    });
  }, []);

  const nextMonth = useCallback(() => {
    navigated.current = true;
    setCurrentMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { ...prev, month: prev.month + 1 };
    });
  }, []);

  const goToToday = useCallback(() => {
    navigated.current = true;
    const [y, m] = todayKey.split('-').map(Number);
    setCurrentMonth({ year: y!, month: m! - 1 });
    setSelectedDate(todayKey);
  }, [todayKey]);

  // Grid cells
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length < 42) cells.push(null);

  // Selected day events
  const selectedEvents = (eventsByDate.get(selectedDate) ?? []).sort((a, b) => {
    if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
    return new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
  });

  // Format selected date for header
  const selectedDateFormatted = (() => {
    const [y, m, d] = selectedDate.split('-').map(Number) as [number, number, number];
    const date = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  })();

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Calendar month view"
      className={`fixed inset-0 z-50 flex items-center justify-center transition-colors duration-200 ${isTopScrim ? 'bg-scrim' : 'bg-transparent'}`}
    >
      <div className="flex h-full w-full sm:h-[85vh] sm:w-[85vw] max-w-[1400px] flex-col overflow-hidden rounded-none sm:rounded-xl border border-border bg-background shadow-2xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b px-2 py-2 sm:px-4 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:flex-none sm:gap-2">
            <Button
              aria-label="Previous month"
              className="min-h-11 min-w-11"
              disabled={collectionWidgetId ? year === 1900 && month === 0 : false}
              variant="ghost"
              size="icon"
              onClick={prevMonth}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <h2 className="min-w-0 flex-1 truncate text-center text-base font-semibold sm:flex-none sm:text-lg">
              {monthLabel}
            </h2>
            <Button
              aria-label="Next month"
              className="min-h-11 min-w-11"
              disabled={collectionWidgetId ? year === 2199 && month === 11 : false}
              variant="ghost"
              size="icon"
              onClick={nextMonth}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
          <div className="order-last flex w-full gap-2 sm:order-none sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1 sm:flex-none"
              onClick={goToToday}
              aria-label={collectionWidgetId ? 'Browser Today (provider events)' : undefined}
            >
              {collectionWidgetId ? (
                <>
                  Browser Today<span className="hidden sm:inline">&nbsp;(provider events)</span>
                </>
              ) : (
                'Today'
              )}
            </Button>
            {collectionWidgetId && (
              <Button
                variant="outline"
                size="sm"
                className="min-h-11 flex-1 sm:flex-none"
                onClick={() => {
                  const key = collectionQuery.data?.householdToday ?? householdToday;
                  if (!key) return;
                  const [y, m] = key.split('-').map(Number);
                  navigated.current = false;
                  setCurrentMonth({ year: y!, month: m! - 1 });
                  setSelectedDate(key);
                }}
              >
                Household Today
              </Button>
            )}
          </div>
          <Button
            aria-label="Close month view"
            className="min-h-11 min-w-11 sm:ml-auto"
            variant="ghost"
            size="icon"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Main content: calendar grid + day detail sidebar */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row overflow-y-auto sm:overflow-hidden">
          {/* Month grid */}
          <div className="flex flex-1 flex-col p-4">
            {/* Day-of-week headers */}
            <div className="grid grid-cols-7 border-b pb-2 text-center text-xs font-medium text-muted-foreground">
              {DAY_LABELS.map((label) => (
                <div key={label}>{label}</div>
              ))}
            </div>

            {/* Calendar grid — fill available space */}
            <div className="grid flex-1 grid-cols-7 grid-rows-6">
              {cells.map((day, i) => {
                if (day === null) {
                  return <div key={`empty-${i}`} className="border-b border-r border-border/30" />;
                }

                const dateKey = `${year}-${pad(month + 1)}-${pad(day)}`;
                const isToday = dateKey === (collectionWidgetId ? householdKey : todayKey);
                const isBrowserToday =
                  !!collectionWidgetId && dateKey === todayKey && todayKey !== householdKey;
                const isSelected = dateKey === selectedDate;
                const dayEvents = eventsByDate.get(dateKey) ?? [];
                const collectionGroup = collectionQuery.data?.groups.find(
                  (g) => g.date === dateKey,
                );

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => {
                      navigated.current = true;
                      setSelectedDate(dateKey);
                    }}
                    onKeyDown={(e) => {
                      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
                        e.key
                      ];
                      if (delta === undefined) return;
                      e.preventDefault();
                      const key = addCollectionDays(dateKey, delta);
                      if (key < '1900-01-01' || key > '2199-12-31') return;
                      navigated.current = true;
                      const [y, m] = key.split('-').map(Number);
                      setCurrentMonth({ year: y!, month: m! - 1 });
                      setSelectedDate(key);
                      requestAnimationFrame(() =>
                        dialogRef.current
                          ?.querySelector<HTMLButtonElement>(`[data-date="${key}"]`)
                          ?.focus(),
                      );
                    }}
                    data-date={dateKey}
                    aria-label={`${dateKey}${isToday ? (collectionWidgetId ? ', Household Today' : ', Today') : ''}${isBrowserToday ? ', Browser Today (provider events)' : ''}: ${dayEvents.length} provider events, ${collectionGroup?.streams.length ?? 0} collection streams. Open complete day detail`}
                    className={`relative flex min-h-11 min-w-0 flex-col items-center border-b border-r border-border/30 p-1 text-left transition-colors sm:items-start hover:bg-accent overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${
                      isSelected ? 'bg-accent' : ''
                    }`}
                  >
                    <span
                      className={`mb-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs shrink-0 ${
                        isToday
                          ? 'bg-primary text-primary-foreground font-bold'
                          : isBrowserToday
                            ? 'ring-1 ring-muted-foreground text-foreground'
                            : 'text-foreground'
                      }`}
                    >
                      {day}
                    </span>
                    <DayDots
                      colors={dayEvents.map((evt) => sourceMap.get(evt.sourceId)?.color ?? DEFAULT_COLOR)}
                      collections={collectionGroup?.streams.length ?? 0}
                    />
                    {collectionGroup && (
                      <div className="hidden w-full space-y-px text-[10px] sm:block">
                        {collectionGroup.streams.slice(0, 2).map((s) => (
                          <p key={s.key} className="truncate text-foreground">
                            {s.name}
                          </p>
                        ))}
                        {collectionGroup.streams.length > 2 && (
                          <p className="text-muted-foreground">
                            +{collectionGroup.streams.length - 2} more collections
                          </p>
                        )}
                      </div>
                    )}
                    {/* Event list */}
                    {dayEvents.length > 0 && (
                      <div className="hidden min-h-0 w-full flex-1 flex-col gap-px overflow-hidden sm:flex">
                        {dayEvents.slice(0, 3).map((evt) => {
                          const source = sourceMap.get(evt.sourceId);
                          const color = source?.color ?? DEFAULT_COLOR;
                          return (
                            <div
                              key={evt.id}
                              className="flex items-center gap-1 truncate rounded px-1 py-px text-[10px] leading-tight"
                              style={{
                                backgroundColor: `${color}20`,
                                borderLeft: `2px solid ${color}`,
                              }}
                            >
                              <span className="truncate">{evt.title}</span>
                            </div>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <span className="px-1 text-[9px] text-muted-foreground">
                            +{dayEvents.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day detail sidebar */}
          <div className="w-full sm:w-80 shrink-0 overflow-y-auto border-t sm:border-t-0 sm:border-l p-4">
            <h3 className="mb-3 text-sm font-semibold">{selectedDateFormatted}</h3>
            {collectionQuery.isLoading && collectionWidgetId && (
              <p role="status">Loading collections…</p>
            )}
            {collectionQuery.isError && collectionWidgetId && (
              <div role="alert">
                {collectionQuery.stale
                  ? 'Collections may be out of date.'
                  : 'Collections unavailable.'}
                <Button
                  className="min-h-11"
                  variant="outline"
                  onClick={() => void collectionQuery.refetch()}
                >
                  Retry collections
                </Button>
              </div>
            )}
            {collectionQuery.data?.timezone &&
              collectionQuery.data.householdToday &&
              collectionQuery.data.groups
                .filter((g) => g.date === selectedDate)
                .map((g) => (
                  <CollectionGroup
                    key={g.date}
                    group={g}
                    today={collectionQuery.data!.householdToday!}
                    timezone={collectionQuery.data!.timezone!}
                    next
                  />
                ))}
            {selectedEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-muted-foreground">
                <Calendar className="h-6 w-6" />
                <p className="text-sm">No events on this day</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {selectedEvents.map((event) => {
                  const source = sourceMap.get(event.sourceId);
                  const color = source?.color ?? DEFAULT_COLOR;
                  return (
                    <div
                      key={event.id}
                      className="widget-panel flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors hover:bg-card/75"
                    >
                      {/* Colored dot */}
                      <div
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}60` }}
                      />
                      {/* Event info */}
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {event.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {event.isAllDay
                            ? 'All Day'
                            : formatTimeRange(
                                event.startAt,
                                event.endAt,
                                hour12,
                                event.startTz ?? undefined,
                              )}
                        </p>
                        {event.location && (
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground/70 truncate">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="truncate">{event.location}</span>
                          </p>
                        )}
                      </div>
                      {/* Source badge — uses configured name from settings */}
                      {source?.name && (
                        <span className="mt-0.5 inline-flex max-w-[40%] shrink-0 items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-inset ring-foreground/15"
                            style={{ backgroundColor: color }}
                          />
                          <span className="truncate">{source.name}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
