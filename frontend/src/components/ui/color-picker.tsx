import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from './popover.js';
import { cn } from '../../lib/utils.js';
import { parseThemeToken, resolveThemeColor, themeToken, type ThemeColorToken } from '../../lib/themeColor.js';

const TOKEN_LABELS: Record<ThemeColorToken, string> = {
  foreground: 'Contrast',
  'muted-foreground': 'Muted text',
  border: 'Border',
  'border-strong': 'Strong border',
  primary: 'Primary',
  card: 'Card',
  muted: 'Muted',
  success: 'Success',
  warning: 'Warning',
  danger: 'Danger',
  info: 'Info',
};

const PRESET_COLORS = [
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#10b981',
  '#14b8a6',
  '#06b6d4',
  '#0ea5e9',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#a855f7',
  '#d946ef',
  '#ec4899',
  '#f43f5e',
  '#78716c',
  '#64748b',
  '#ffffff',
];

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string | undefined;
  className?: string;
  /** Theme tokens offered as swatches that follow light/dark mode. */
  themeTokens?: readonly ThemeColorToken[];
}

export function ColorPicker({
  value,
  onChange,
  disabled,
  ariaLabel = 'Change color',
  ariaInvalid,
  ariaDescribedBy,
  className = '',
  themeTokens,
}: ColorPickerProps) {
  const isToken = parseThemeToken(value) !== null;
  const hexValue = isToken ? '' : value;
  const [customColor, setCustomColor] = useState(hexValue);

  function handleOpenChange(open: boolean) {
    if (open) {
      setCustomColor(hexValue);
    }
  }

  function handlePreset(color: string) {
    onChange(color);
    setCustomColor(color);
  }

  function handleCustomChange(hex: string) {
    setCustomColor(hex);
    if (/^#[0-9a-fA-F]{6}$/.test(hex)) {
      onChange(hex);
    }
  }

  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border transition-colors hover:border-primary/50 disabled:opacity-50',
            className,
          )}
          style={{ backgroundColor: isToken ? resolveThemeColor(value) : value }}
          title={ariaLabel}
          aria-label={ariaLabel}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
        />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className="flex flex-col gap-3">
          {themeTokens && themeTokens.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Follows theme</span>
              <div className="grid grid-cols-5 gap-1.5">
                {themeTokens.map((token) => {
                  const tokenValue = themeToken(token);
                  const selected = value === tokenValue;
                  return (
                    <button
                      key={token}
                      type="button"
                      aria-label={`Select theme colour ${TOKEN_LABELS[token]}`}
                      title={TOKEN_LABELS[token]}
                      aria-pressed={selected}
                      disabled={disabled}
                      className={`h-6 w-6 rounded-md border transition-[border-color,box-shadow] duration-150 ease-out ${
                        selected ? 'border-primary ring-2 ring-primary/30 scale-110' : 'border-border hover:scale-110'
                      }`}
                      style={{ backgroundColor: resolveThemeColor(tokenValue) }}
                      onClick={() => handlePreset(tokenValue)}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] font-medium text-muted-foreground">Fixed</span>
            </div>
          )}
          <div className="grid grid-cols-5 gap-1.5">
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Select colour ${color}`}
                aria-pressed={value.toLowerCase() === color}
                disabled={disabled}
                className={`h-6 w-6 rounded-md border transition-[border-color,box-shadow] duration-150 ease-out ${
                  value.toLowerCase() === color
                    ? 'border-primary ring-2 ring-primary/30 scale-110'
                    : 'border-border/50 hover:scale-110'
                }`}
                style={{ backgroundColor: color }}
                onClick={() => handlePreset(color)}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Custom hex colour"
              disabled={disabled}
              value={customColor}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder="#3b82f6"
              maxLength={7}
              className="h-7 w-[5.5rem] rounded border border-border bg-background px-2 text-xs"
            />
            <input
              type="color"
              aria-label="Custom colour"
              disabled={disabled}
              value={/^#[0-9a-fA-F]{6}$/.test(hexValue) ? hexValue : '#000000'}
              onChange={(e) => handlePreset(e.target.value)}
              className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
