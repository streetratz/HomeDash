/**
 * 078-links-widget (#70): config form for the Links widget (`app_shortcuts`).
 * Chooses the preset (grid, list, hero), its options, and manages the links.
 */

import { createElement, useState } from 'react';
import { Pencil, Plus, Trash2, X, Check, Globe, icons as lucideIcons } from 'lucide-react';
import type { WidgetConfigFormProps } from './registry.js';
import type { AppShortcutsConfig, LinksPreset } from '../../state/dashboards.js';
import {
  useShortcuts,
  useCreateShortcut,
  useUpdateShortcut,
  useDeleteShortcut,
} from '../../state/appShortcutHooks.js';
import { Label } from '../ui/label.js';
import { Switch } from '../ui/switch.js';
import { Input } from '../ui/input.js';
import { Button } from '../ui/button.js';
import { ColorPicker } from '../ui/color-picker.js';
import { GRADIENT_PRESETS } from './linkBackgrounds.js';
import { IconPicker, isCdnIcon, parseCdnIcon, cdnIconUrl } from '../IconPicker.js';

const DEFAULT_CONFIG: AppShortcutsConfig = {
  preset: 'grid',
  columns: 4,
  iconSize: 'md',
  showLabels: true,
  subtitle: null,
  background: null,
};

const PRESETS: { value: LinksPreset; label: string }[] = [
  { value: 'grid', label: 'Grid' },
  { value: 'list', label: 'List' },
  { value: 'hero', label: 'Hero' },
];

const SEGMENT_CLASS =
  'rounded-md border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function segmentClass(active: boolean): string {
  return `${SEGMENT_CLASS} ${
    active
      ? 'border-primary bg-primary/10 text-primary'
      : 'border-border text-muted-foreground hover:border-primary/50'
  }`;
}

const ICON_SIZES: { value: AppShortcutsConfig['iconSize']; label: string }[] = [
  { value: 'sm', label: 'S' },
  { value: 'md', label: 'M' },
  { value: 'lg', label: 'L' },
];

interface ShortcutFormState {
  name: string;
  url: string;
  iconKey: string | null;
}

const EMPTY_FORM: ShortcutFormState = { name: '', url: '', iconKey: null };

function IconButton({ iconKey, onClick }: { iconKey: string | null; onClick: () => void }) {
  const hasCdn = iconKey && isCdnIcon(iconKey);
  const hasLucide = iconKey && !hasCdn && iconKey in lucideIcons;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border hover:bg-accent transition-colors"
      title={iconKey ?? 'Choose icon'}
      aria-label={iconKey ? `Change icon (${iconKey})` : 'Choose icon'}
    >
      {hasCdn ? (
        <img
          src={cdnIconUrl(parseCdnIcon(iconKey))}
          alt={parseCdnIcon(iconKey)}
          className="h-5 w-5 object-contain"
        />
      ) : hasLucide ? (
        createElement(lucideIcons[iconKey as keyof typeof lucideIcons], { className: 'h-4 w-4' })
      ) : (
        <Globe className="h-4 w-4 text-muted-foreground" />
      )}
    </button>
  );
}

export function AppShortcutsConfigForm({ config, onChange, widget }: WidgetConfigFormProps) {
  const cfg: AppShortcutsConfig = { ...DEFAULT_CONFIG, ...(config as Partial<AppShortcutsConfig>) };
  const widgetId = widget?.persistedId ?? '';

  const { data } = useShortcuts(widgetId);
  const createShortcut = useCreateShortcut();
  const updateShortcut = useUpdateShortcut();
  const deleteShortcut = useDeleteShortcut();

  const [form, setForm] = useState<ShortcutFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ShortcutFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [iconPickerTarget, setIconPickerTarget] = useState<'add' | 'edit'>('add');

  const shortcuts = data?.shortcuts ?? [];

  function update(patch: Partial<AppShortcutsConfig>) {
    onChange({ ...cfg, ...patch });
  }

  function validateForm(f: ShortcutFormState): boolean {
    if (!f.name.trim()) {
      setFormError('Name is required');
      return false;
    }
    if (!f.url.trim()) {
      setFormError('URL is required');
      return false;
    }
    try {
      new URL(f.url);
    } catch {
      setFormError('Please enter a valid URL (e.g. https://example.com)');
      return false;
    }
    setFormError('');
    return true;
  }

  function handleAdd() {
    if (!validateForm(form) || !widgetId) return;
    createShortcut.mutate({
      widgetId,
      name: form.name.trim(),
      url: form.url.trim(),
      ...(form.iconKey != null ? { iconKey: form.iconKey } : {}),
    });
    setForm(EMPTY_FORM);
  }

  function handleSaveEdit() {
    if (!validateForm(editForm) || !widgetId || !editingId) return;
    updateShortcut.mutate({
      widgetId,
      shortcutId: editingId,
      name: editForm.name.trim(),
      url: editForm.url.trim(),
      ...(editForm.iconKey !== undefined ? { iconKey: editForm.iconKey } : {}),
    });
    setEditingId(null);
    setEditForm(EMPTY_FORM);
  }

  function startEdit(shortcut: { id: string; name: string; url: string; iconKey?: string | null }) {
    setEditingId(shortcut.id);
    setEditForm({ name: shortcut.name, url: shortcut.url, iconKey: shortcut.iconKey ?? null });
    setFormError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm(EMPTY_FORM);
    setFormError('');
  }

  function handleDelete(shortcutId: string) {
    if (!widgetId) return;
    deleteShortcut.mutate({ widgetId, shortcutId });
    if (editingId === shortcutId) cancelEdit();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label>Style</Label>
        <div className="flex gap-1" role="group" aria-label="Links style">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={cfg.preset === p.value}
              className={segmentClass(cfg.preset === p.value)}
              onClick={() => update({ preset: p.value })}
            >
              {p.label}
            </button>
          ))}
        </div>
        {cfg.preset === 'hero' && (
          <p className="text-xs text-muted-foreground">Shows the first link as one large tile.</p>
        )}
      </div>

      {cfg.preset === 'grid' && (
        <>
          {/* Column count */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="shortcut-columns">Grid Columns ({String(cfg.columns)})</Label>
            <input
              id="shortcut-columns"
              type="range"
              min={2}
              max={8}
              value={cfg.columns}
              onChange={(e) => update({ columns: Number(e.target.value) })}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>2</span>
              <span>8</span>
            </div>
          </div>

          {/* Icon size */}
          <div className="flex flex-col gap-1.5">
            <Label>Icon Size</Label>
            <div className="flex gap-1" role="group" aria-label="Icon size">
              {ICON_SIZES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  aria-pressed={cfg.iconSize === s.value}
                  className={segmentClass(cfg.iconSize === s.value)}
                  onClick={() => update({ iconSize: s.value })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Show labels */}
          <div className="flex min-h-11 items-center justify-between gap-4">
            <Label htmlFor="shortcut-labels">Show Labels</Label>
            <Switch
              id="shortcut-labels"
              checked={cfg.showLabels}
              onCheckedChange={(checked) => update({ showLabels: checked })}
            />
          </div>
        </>
      )}

      {cfg.preset === 'hero' && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="links-subtitle">Subtitle (optional)</Label>
            <Input
              id="links-subtitle"
              placeholder="Brief description"
              maxLength={200}
              value={cfg.subtitle ?? ''}
              onChange={(e) => update({ subtitle: e.target.value || null })}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Background</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Background gradient">
              {Object.entries(GRADIENT_PRESETS).map(([key, gradient]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={cfg.background === key}
                  aria-label={`${key.replace('gradient-', '')} gradient`}
                  className={`h-8 w-8 rounded-md border-2 transition-[border-color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    cfg.background === key
                      ? 'border-primary ring-2 ring-primary/30'
                      : 'border-transparent'
                  }`}
                  style={{ background: gradient }}
                  title={key.replace('gradient-', '')}
                  onClick={() => update({ background: cfg.background === key ? null : key })}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <ColorPicker
                value={cfg.background?.startsWith('#') ? cfg.background : '#3b82f6'}
                onChange={(color) => update({ background: color })}
              />
              <span className="text-xs text-muted-foreground">or pick a solid colour</span>
            </div>
            {cfg.background && (
              <Button
                variant="ghost"
                size="sm"
                type="button"
                className="self-start"
                onClick={() => update({ background: null })}
              >
                Reset to default
              </Button>
            )}
          </div>
        </>
      )}

      {/* Shortcuts management */}
      <div className="flex flex-col gap-1.5">
        <Label>Links</Label>

        {!widgetId ? (
          <p className="text-sm text-muted-foreground">Save the layout first, then add links.</p>
        ) : (
          <div className="flex flex-col gap-0">
            {/* Shortcut list */}
            {shortcuts.map((s) =>
              editingId === s.id ? (
                /* Inline edit row */
                <div
                  key={s.id}
                  className="flex items-center gap-2 py-1.5 border-b border-border/50"
                >
                  <IconButton
                    iconKey={editForm.iconKey}
                    onClick={() => {
                      setIconPickerTarget('edit');
                      setIconPickerOpen(true);
                    }}
                  />
                  <Input
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Name"
                    maxLength={100}
                    className="flex-1 h-8"
                  />
                  <Input
                    value={editForm.url}
                    onChange={(e) => setEditForm((f) => ({ ...f, url: e.target.value }))}
                    placeholder="https://..."
                    maxLength={2048}
                    className="flex-1 h-8"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label="Save link"
                    onClick={handleSaveEdit}
                    disabled={updateShortcut.isPending}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label="Cancel editing"
                    onClick={cancelEdit}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                /* Read-only row */
                <div
                  key={s.id}
                  className="flex items-center gap-2 py-1.5 border-b border-border/50 last:border-b-0"
                >
                  <IconButton iconKey={s.iconKey ?? null} onClick={() => startEdit(s)} />
                  <span className="flex-1 truncate text-sm font-medium">{s.name}</span>
                  <span className="flex-1 truncate text-xs text-muted-foreground">{s.url}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    aria-label={`Edit ${s.name}`}
                    onClick={() => startEdit(s)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-status-danger"
                    aria-label={`Delete ${s.name}`}
                    onClick={() => handleDelete(s.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ),
            )}

            {formError && <p className="text-xs text-status-danger py-1">{formError}</p>}

            {/* Inline add row */}
            <div className="flex items-center gap-2 py-1.5 border-t border-dashed border-border">
              <IconButton
                iconKey={form.iconKey}
                onClick={() => {
                  setIconPickerTarget('add');
                  setIconPickerOpen(true);
                }}
              />
              <Input
                placeholder="Name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                maxLength={100}
                className="flex-1 h-8"
              />
              <Input
                placeholder="https://..."
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                maxLength={2048}
                className="flex-1 h-8"
              />
              <Button
                size="icon"
                className="h-8 w-8 shrink-0"
                aria-label="Add link"
                onClick={handleAdd}
                disabled={createShortcut.isPending}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Icon picker dialog (shared between add and edit forms) */}
      <IconPicker
        open={iconPickerOpen}
        onOpenChange={setIconPickerOpen}
        selectedIcon={iconPickerTarget === 'add' ? form.iconKey : editForm.iconKey}
        onSelect={(name) => {
          if (iconPickerTarget === 'add') {
            setForm((f) => ({ ...f, iconKey: name }));
          } else {
            setEditForm((f) => ({ ...f, iconKey: name }));
          }
        }}
      />
    </div>
  );
}
