/**
 * 004 Phase 6 (T029): Calendar widget configuration form.
 *
 * Source selection, view mode, days ahead, max events, show location toggle.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake, Pencil, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '../ui/input.js';
import { Label } from '../ui/label.js';
import { Switch } from '../ui/switch.js';
import { ColorPicker } from '../ui/color-picker.js';
import type { WidgetConfigFormProps } from './registry.js';
import { useCalendarSources, useUpdateCalendarSource, type CalendarSource } from '../../state/calendarHooks.js';
import { useCollectionConfig } from '../../state/collectionHooks.js';

interface CalendarConfigValues {
  sourceIds: string[];
  birthdaySourceIds: string[];
  collectionStreamIds: string[];
  publicCollectionStreamIds: string[];
  viewMode: 'compact' | 'expanded';
  daysAhead: number;
  maxEvents: number;
  showLocation: boolean;
  showPrivateEvents: boolean;
}

function parseConfig(config: unknown): CalendarConfigValues {
  const raw = (config ?? {}) as Partial<CalendarConfigValues>;
  return {
    sourceIds: raw.sourceIds ?? [],
    birthdaySourceIds: raw.birthdaySourceIds ?? [],
    collectionStreamIds: raw.collectionStreamIds ?? [],
    publicCollectionStreamIds: raw.publicCollectionStreamIds ?? [],
    viewMode: raw.viewMode === 'compact' ? 'compact' : 'expanded',
    daysAhead: raw.daysAhead ?? 7,
    maxEvents: raw.maxEvents ?? 25,
    showLocation: raw.showLocation ?? true,
    showPrivateEvents: raw.showPrivateEvents ?? false,
  };
}

function groupByType(sources: CalendarSource[]): Map<string, CalendarSource[]> {
  const map = new Map<string, CalendarSource[]>();
  for (const s of sources) {
    const list = map.get(s.type);
    if (list) {
      list.push(s);
    } else {
      map.set(s.type, [s]);
    }
  }
  return map;
}

const TYPE_LABELS: Record<string, string> = {
  microsoft: 'Microsoft',
  google: 'Google',
  ical: 'iCal',
  ical_file: 'iCal file',
  birthday_local: 'Local birthdays',
};

export function CalendarConfigForm({ config, onChange }: WidgetConfigFormProps) {
  const c = parseConfig(config);
  const sourcesQuery = useCalendarSources();
  const collections = useCollectionConfig();
  const updateSourceMutation = useUpdateCalendarSource();
  const sources = sourcesQuery.data ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  useEffect(() => {
    if (!collections.data) return;
    const previous = parseConfig(config);
    const available = new Set(collections.data.streams.map(s => s.id));
    const selected = previous.collectionStreamIds.filter(id => available.has(id));
    const published = previous.publicCollectionStreamIds.filter(id => selected.includes(id));
    if (selected.length !== previous.collectionStreamIds.length || published.length !== previous.publicCollectionStreamIds.length) {
      onChange({ ...previous, collectionStreamIds: selected, publicCollectionStreamIds: published });
    }
  }, [collections.data, config, onChange]);

  function update(patch: Partial<CalendarConfigValues>) {
    onChange({ ...c, ...patch });
  }

  function toggleSource(sourceId: string, checked: boolean) {
    const next = checked
      ? [...c.sourceIds, sourceId]
      : c.sourceIds.filter((id) => id !== sourceId);
    update({ sourceIds: next, birthdaySourceIds: c.birthdaySourceIds.filter(id => next.includes(id)) });
  }

  function startRename(source: CalendarSource) {
    setEditingId(source.id);
    setEditName(source.name);
  }

  function handleColorChange(sourceId: string, color: string) {
    updateSourceMutation.mutate(
      { id: sourceId, color },
      {
        onError: () => toast.error('Failed to update color'),
      },
    );
  }

  function saveRename(sourceId: string) {
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    updateSourceMutation.mutate(
      { id: sourceId, name: trimmed },
      {
        onSuccess: () => {
          toast.success('Source renamed');
          setEditingId(null);
        },
        onError: () => toast.error('Failed to rename'),
      },
    );
  }

  const grouped = groupByType(sources);

  return (
    <div className="flex flex-col gap-4">
      {/* Source selection */}
      <div className="flex flex-col gap-1.5">
        <Label>Calendar Sources</Label>
        {[...grouped.entries()].map(([type, typeSources]) => (
          <div key={type} className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              {TYPE_LABELS[type] ?? type}
            </span>
            {typeSources.map((source) => (
              <div
                key={source.id}
                className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-accent"
              >
                <input
                  id={`calendar-source-${source.id}`}
                  type="checkbox"
                  checked={c.sourceIds.includes(source.id)}
                  onChange={(e) => toggleSource(source.id, e.target.checked)}
                  className="h-4 w-4 rounded border-border"
                />
                <ColorPicker
                  value={source.color}
                  onChange={(color) => handleColorChange(source.id, color)}
                />
                {editingId === source.id ? (
                  <form
                    className="flex flex-1 items-center gap-1"
                    onSubmit={(e) => { e.preventDefault(); saveRename(source.id); }}
                  >
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => saveRename(source.id)}
                      className="flex-1 rounded border border-border bg-background px-1.5 py-0.5 text-sm"
                    />
                    <button
                      type="submit"
                      className="flex min-h-11 min-w-11 items-center justify-center text-muted-foreground hover:text-primary"
                      aria-label={`Save name for ${source.name}`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <>
                    <label
                      htmlFor={`calendar-source-${source.id}`}
                      className="min-w-0 flex-1 cursor-pointer text-sm [overflow-wrap:anywhere]"
                    >
                      {source.name}{source.type === 'microsoft' && !source.enabled ? ' (disabled)' : ''}
                    </label>
                    {c.sourceIds.includes(source.id) && source.type !== 'birthday_local' && (
                      <button
                        type="button"
                        aria-label={`Birthday calendar: ${source.name}`}
                        title="Show all events from this calendar as birthdays"
                        aria-pressed={c.birthdaySourceIds.includes(source.id)}
                        className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                        onClick={() => update({
                          birthdaySourceIds: c.birthdaySourceIds.includes(source.id)
                            ? c.birthdaySourceIds.filter(id => id !== source.id)
                            : [...c.birthdaySourceIds, source.id],
                        })}
                      >
                        <Cake aria-hidden className="size-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startRename(source)}
                      className="flex min-h-11 min-w-11 items-center justify-center text-muted-foreground/50 hover:text-primary"
                      title="Rename source"
                      aria-label={`Rename ${source.name}`}
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>

      <details className="rounded-md border border-border px-2">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">
          Household collections{' '}
          <span className="inline-block text-xs font-normal text-muted-foreground">
            {collections.isError ? 'Unavailable' : `${c.collectionStreamIds.length} selected · ${c.publicCollectionStreamIds.length} public`}
          </span>
        </summary>
        <p className="pb-2 text-xs text-muted-foreground">
          Public shares a selected stream on the designated public dashboard.
        </p>
        {collections.isError && <p role="alert" className="text-sm">Collections unavailable. <button type="button" className="min-h-11 underline" onClick={() => void collections.refetch()}>Retry</button></p>}
        {collections.data?.streams.map(stream => {
          const selected = c.collectionStreamIds.includes(stream.id);
          return (
            <div key={stream.id} className="flex items-center gap-2 border-t border-border">
              <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-sm">
                <input type="checkbox" checked={selected} onChange={e => {
                  const ids = e.target.checked ? [...c.collectionStreamIds, stream.id] : c.collectionStreamIds.filter(id => id !== stream.id);
                  update({ collectionStreamIds: ids, publicCollectionStreamIds: c.publicCollectionStreamIds.filter(id => ids.includes(id)) });
                }} />
                <span className="min-w-0 [overflow-wrap:anywhere]">{stream.name}{!stream.enabled ? ' (disabled)' : ''}</span>
              </label>
              <label className="flex min-h-11 shrink-0 items-center gap-2 text-xs has-[:disabled]:text-muted-foreground">
                <input type="checkbox" aria-label={`Show ${stream.name} on the public dashboard`} disabled={!selected}
                  checked={c.publicCollectionStreamIds.includes(stream.id)}
                  onChange={e => update({ publicCollectionStreamIds: e.target.checked ? [...c.publicCollectionStreamIds, stream.id] : c.publicCollectionStreamIds.filter(id => id !== stream.id) })} />
                Public
              </label>
            </div>
          );
        })}
        {collections.data?.streams.length === 0 && <Link to="/settings" className="inline-flex min-h-11 items-center text-sm text-primary underline">Set up household collections in Settings → Integrations → Calendars</Link>}
      </details>

      <details className="rounded-md border border-border px-2">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">
          Display options{' '}
          <span className="inline-block text-xs font-normal text-muted-foreground">
            {c.daysAhead} {c.daysAhead === 1 ? 'day' : 'days'} · up to {c.maxEvents} events
          </span>
        </summary>
        <div className="grid grid-cols-2 gap-3 pb-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="calendar-days-ahead">Days ahead</Label>
            <Input
              id="calendar-days-ahead"
              type="number"
              min={1}
              max={90}
              value={c.daysAhead}
              onChange={(e) => update({ daysAhead: Math.max(1, Math.min(90, Number(e.target.value) || 7)) })}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="calendar-max-events">Max events</Label>
            <Input
              id="calendar-max-events"
              type="number"
              min={5}
              max={100}
              value={c.maxEvents}
              onChange={(e) => update({ maxEvents: Math.max(5, Math.min(100, Number(e.target.value) || 25)) })}
            />
          </div>
        </div>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <Label htmlFor="calendar-show-location">Show event locations in agenda</Label>
          <Switch
            id="calendar-show-location"
            checked={c.viewMode === 'expanded' && c.showLocation}
            onCheckedChange={(checked) => update({ viewMode: 'expanded', showLocation: checked })}
          />
        </div>
        <div className="flex min-h-11 items-center justify-between gap-2">
          <Label htmlFor="calendar-show-private">Show private events</Label>
          <Switch
            id="calendar-show-private"
            checked={c.showPrivateEvents}
            onCheckedChange={(checked) => update({ showPrivateEvents: checked })}
          />
        </div>
      </details>
    </div>
  );
}
