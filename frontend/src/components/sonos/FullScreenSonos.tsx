/**
 * Full-screen Sonos controller overlay.
 *
 * Portalled to <body> from SonosWidget. Shows now-playing hero, transport,
 * room cards with per-group volume, favorites, queue, and browse panels.
 * Inspired by sonos-web/sonos-web.
 *
 * Immersive surface: the panel is deliberately scoped dark (`dark bg-media`)
 * in both themes so album art and accent colours read consistently. Only the
 * backdrop follows the theme via the shared scrim.
 */

import { useId, useRef } from 'react';
import { Users, X } from 'lucide-react';
import { useBootstrap } from '../../state/bootstrap.js';
import { useModalDialog } from '../../hooks/useModalDialog.js';
import { useIsTopScrim } from '../../lib/scrimStack.js';
import { useFullScreenSonos } from './useFullScreenSonos.js';
import { MobileNowPlaying } from './MobileNowPlaying.js';
import { DesktopNowPlaying } from './DesktopNowPlaying.js';
import { SonosRightPanel } from './SonosRightPanel.js';

// ─── Props ──────────────────────────────────────────────────────────────────

export interface FullScreenSonosProps {
  householdId: string;
  initialGroupId?: string | undefined;
  onClose: () => void;
}

// ─── Main fullscreen component ──────────────────────────────────────────────

export function FullScreenSonos({ householdId, initialGroupId, onClose }: FullScreenSonosProps) {
  const { user } = useBootstrap();
  const isTopScrim = useIsTopScrim();
  const sonos = useFullScreenSonos(householdId, initialGroupId);
  const { imageUrl, accent, handlePartyMode, modifyGroup } = sonos;

  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useModalDialog(dialogRef, onClose);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className={`fixed inset-0 z-50 flex items-center justify-center transition-colors duration-200 animate-in fade-in ${isTopScrim ? 'bg-scrim' : 'bg-transparent'}`}>
      <div className="dark relative flex h-[100dvh] w-full max-w-[1400px] flex-col overflow-hidden border-0 bg-media shadow-2xl animate-in fade-in duration-200 ease-out sm:h-[85vh] sm:w-[85vw] sm:rounded-xl sm:border sm:border-border sm:bg-media/95 sm:backdrop-blur sm:zoom-in-[0.97]">
        {/* Ambient background */}
        {imageUrl && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden sm:rounded-xl">
            <img
              src={imageUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover blur-[80px] opacity-20 scale-150"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-media/60 via-media/40 to-media/80" />
          </div>
        )}

        {/* Header */}
        <div className="relative flex items-center justify-between px-3 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pb-3 sm:pt-5">
          <button
            type="button"
            onClick={handlePartyMode}
            disabled={modifyGroup.isPending}
            aria-label="Group all rooms"
            title="Party Mode"
            className={`flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium text-foreground transition-[background-color,transform] duration-150 ease-out active:scale-[0.97] ${accent.btnBg} ${accent.btnHover}`}
          >
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Party Mode</span>
          </button>
          <h2 id={titleId} className="text-sm font-semibold tracking-wide text-foreground">Sonos</h2>
          <button
            type="button"
            onClick={onClose}
            data-autofocus
            aria-label="Close Sonos"
            className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2 text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.06] can-hover:hover:text-foreground active:scale-[0.97]"
          >
            <span className="hidden text-sm font-medium sm:inline">Close</span>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content area */}
        <div className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-6 sm:px-6 sm:pb-6 lg:flex-row">
          {/* Left column: Now Playing + Transport */}
          <MobileNowPlaying sonos={sonos} />
          <DesktopNowPlaying sonos={sonos} />

          {/* Right column: Tabbed panel */}
          <SonosRightPanel
            sonos={sonos}
            householdId={householdId}
            canReset={user?.isAdmin ?? false}
          />
        </div>
      </div>
    </div>
  );
}
