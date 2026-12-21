/**
 * Compact now-playing card for phones (< sm) with collapsible secondary controls.
 */

import { useState } from 'react';
import {
  Pause,
  Play,
  Repeat,
  Repeat1,
  Settings2,
  Shuffle,
  SkipBack,
  SkipForward,
  Speaker,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Slider } from '../ui/slider.js';
import { MarqueeText } from './MarqueeText.js';
import { SonosArtworkFrame } from './SonosArtworkFrame.js';
import { formatClockMs } from '../../lib/format.js';
import type { FullScreenSonosState } from './useFullScreenSonos.js';

export function MobileNowPlaying({ sonos }: { sonos: FullScreenSonosState }) {
  const {
    groups,
    effectiveGroupId,
    playMode,
    isPlaying,
    track,
    trackName,
    artistName,
    albumName,
    imageUrl,
    accent,
    vol,
    isMuted,
    displayPosition,
    progress,
    handlePlayPause,
    handleNext,
    handlePrev,
    handleVolume,
    handleMute,
    swipe,
    toggleShuffle,
    cycleRepeat,
  } = sonos;
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  return (
    <div className="sm:hidden shrink-0">
      {/* Active group indicator (mobile) */}
      {(() => {
        const ag = groups.find((g) => g.id === effectiveGroupId);
        return ag ? (
          <button
            type="button"
            onClick={() => setMobileControlsOpen((open) => !open)}
            aria-expanded={mobileControlsOpen}
            aria-label={mobileControlsOpen ? 'Hide playback controls' : 'Show playback controls'}
            className="mb-2 flex min-h-11 max-w-full items-center gap-2 rounded-full border border-border bg-foreground/[0.06] px-3 text-foreground transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]"
          >
            <Speaker className="h-3 w-3 text-muted-foreground" />
            <span className="min-w-0 truncate text-xs font-medium">{ag.name}</span>
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          </button>
        ) : null;
      })()}
      <div className="flex items-center gap-3 rounded-xl bg-foreground/[0.04] border border-border p-3">
        {/* Tiny album art */}
        <div
          className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0 shadow-lg touch-pan-y"
          {...swipe}
        >
          <SonosArtworkFrame
            imageUrl={imageUrl}
            alt={albumName}
            className="h-full w-full rounded-none"
            iconClassName="h-6 w-6"
          />
        </div>
        {/* Track info + controls */}
        <div className="flex-1 min-w-0">
          <MarqueeText
            key={trackName}
            text={trackName}
            isPlaying={isPlaying}
            className="text-sm font-semibold text-foreground"
          />
          <p className="text-xs text-muted-foreground truncate">
            {artistName}
            {albumName ? ` · ${albumName}` : ''}
          </p>
        </div>
        {/* Inline transport */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous track"
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.06] can-hover:hover:text-foreground active:scale-[0.97]"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className={`flex h-12 w-12 items-center justify-center rounded-full ${accent.btnBg} ${accent.btnHover} text-foreground shadow-lg transition-[background-color,transform] duration-150 ease-out active:scale-[0.97]`}
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next track"
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.06] can-hover:hover:text-foreground active:scale-[0.97]"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>
      </div>
      {/* Progress bar (mobile) */}
      {progress > 0 && (
        <div className="mt-1.5 flex items-center gap-2 px-1">
          <span className="text-[10px] tabular-nums text-muted-foreground w-8">
            {formatClockMs(displayPosition)}
          </span>
          <div className="flex-1 h-1 rounded-full bg-foreground/10 overflow-hidden cursor-pointer">
            <div
              className="h-full rounded-full transition-[width] duration-1000 ease-linear"
              style={{ width: `${progress * 100}%`, backgroundColor: accent.dot }}
            />
          </div>
          <span className="text-[10px] tabular-nums text-muted-foreground w-8 text-right">
            {formatClockMs(track?.durationMillis ?? 0)}
          </span>
        </div>
      )}
      {/* Secondary controls stay collapsed on phones until requested. */}
      {mobileControlsOpen && (
        <div
          data-testid="sonos-mobile-secondary-controls"
          className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-foreground/[0.03] px-1 py-1"
        >
          <button
            type="button"
            onClick={handleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out can-hover:hover:bg-foreground/[0.06] can-hover:hover:text-foreground active:scale-[0.97]"
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
          <Slider
            variant="media"
            min={0}
            max={100}
            value={[vol]}
            onValueChange={([v = 0]) => handleVolume(v)}
            trackSize="sm"
            thumbSize="sm"
            accentColor={accent.range}
            className="flex-1"
          />
          <span className="w-7 text-right text-[10px] text-muted-foreground">{vol}%</span>
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label={playMode?.shuffle ? 'Disable shuffle' : 'Enable shuffle'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] ${
              playMode?.shuffle
                ? `${accent.text} bg-foreground/10`
                : 'text-muted-foreground can-hover:hover:text-foreground'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={
              playMode?.repeatOne
                ? 'Disable repeat'
                : playMode?.repeat
                  ? 'Enable repeat one'
                  : 'Enable repeat'
            }
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] ${
              playMode?.repeat || playMode?.repeatOne
                ? `${accent.text} bg-foreground/10`
                : 'text-muted-foreground can-hover:hover:text-foreground'
            }`}
          >
            {playMode?.repeatOne ? (
              <Repeat1 className="h-3.5 w-3.5" />
            ) : (
              <Repeat className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
