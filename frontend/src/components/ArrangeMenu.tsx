/**
 * Move and resize a tile without dragging (#61). Opens from the tile's edit
 * bar; buttons and arrow keys (Shift + arrows to resize) step one cell, and
 * every result, including refusals, is announced.
 */

import { useState, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Move } from 'lucide-react';
import { Button } from './ui/button.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';
import type { LayoutCommand, LayoutCommandResult } from '../lib/layoutCommands.js';

const MOVE_KEYS: Record<string, LayoutCommand> = {
  ArrowLeft: 'move-left',
  ArrowRight: 'move-right',
  ArrowUp: 'move-up',
  ArrowDown: 'move-down',
};
const SIZE_KEYS: Record<string, LayoutCommand> = {
  ArrowLeft: 'narrower',
  ArrowRight: 'wider',
  ArrowUp: 'shorter',
  ArrowDown: 'taller',
};

interface ArrangeMenuProps {
  name: string;
  position: string;
  onCommand: (command: LayoutCommand) => LayoutCommandResult;
}

export function ArrangeMenu({ name, position, onCommand }: ArrangeMenuProps) {
  // Keyed so a repeated message (pressing into the same edge) is re-announced.
  const [status, setStatus] = useState<{ seq: number; text: string; ok: boolean } | null>(null);

  const run = (command: LayoutCommand) => {
    const result = onCommand(command);
    setStatus((prev) => ({ seq: (prev?.seq ?? 0) + 1, text: result.message, ok: result.ok }));
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const command = (event.shiftKey ? SIZE_KEYS : MOVE_KEYS)[event.key];
    if (!command) return;
    event.preventDefault();
    run(command);
  };

  const moveButton = (command: LayoutCommand, label: string, Icon: typeof ArrowUp, area: string) => (
    <Button
      variant="outline"
      size="icon"
      className={`h-11 w-11 ${area}`}
      aria-label={label}
      onClick={() => run(command)}
    >
      <Icon aria-hidden="true" className="h-4 w-4" />
    </Button>
  );

  const sizeButton = (command: LayoutCommand, label: string) => (
    <Button variant="outline" className="h-11 justify-start px-3" onClick={() => run(command)}>
      {label}
    </Button>
  );

  return (
    <Popover onOpenChange={(open) => !open && setStatus(null)}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Move or resize ${name}`}>
          <Move className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        // The tile moves under the trigger; follow it every frame while open.
        updatePositionStrategy="always"
        className="w-[19rem] p-3"
        aria-label={`Move or resize ${name}`}
        onKeyDown={handleKeyDown}
        data-arrange-menu
      >
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">Arrow keys move. Shift and arrow keys resize.</p>
        <div className="mt-3 flex gap-4">
          <div role="group" aria-label="Move" className="grid grid-cols-3 grid-rows-3 gap-1">
            {moveButton('move-up', 'Move up', ArrowUp, 'col-start-2 row-start-1')}
            {moveButton('move-left', 'Move left', ArrowLeft, 'col-start-1 row-start-2')}
            {moveButton('move-right', 'Move right', ArrowRight, 'col-start-3 row-start-2')}
            {moveButton('move-down', 'Move down', ArrowDown, 'col-start-2 row-start-3')}
          </div>
          <div role="group" aria-label="Size" className="grid flex-1 grid-cols-1 content-start gap-1">
            {sizeButton('wider', 'Wider')}
            {sizeButton('narrower', 'Narrower')}
            {sizeButton('taller', 'Taller')}
            {sizeButton('shorter', 'Shorter')}
          </div>
        </div>
        <p
          role="status"
          className={`mt-3 min-h-4 text-xs ${status && !status.ok ? 'text-warning-fg' : 'text-muted-foreground'}`}
        >
          <span key={status?.seq ?? 0}>{status?.text ?? position}</span>
        </p>
      </PopoverContent>
    </Popover>
  );
}
