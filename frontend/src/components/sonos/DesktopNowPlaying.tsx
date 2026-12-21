/**
 * Full now-playing column for tablet/desktop (>= sm): artwork, track info,
 * progress, transport, volume and the service legend.
 */

import {
  Pause,
  Play,
  Repeat,
  Repeat1,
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
import { getServiceAccent } from './sonos-theme.js';
import { formatClockMs } from '../../lib/format.js';
import type { FullScreenSonosState } from './useFullScreenSonos.js';

export function DesktopNowPlaying({ sonos }: { sonos: FullScreenSonosState }) {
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
    serviceName,
    accountLabel,
    accent,
    vol,
    isMuted,
    displayPosition,
    progress,
    favorites,
    serviceLabels,
    handlePlayPause,
    handleNext,
    handlePrev,
    handleVolume,
    handleMute,
    swipe,
    toggleShuffle,
    cycleRepeat,
  } = sonos;

  return (
    <div className="hidden sm:flex flex-col items-center lg:w-2/5 shrink-0">
      {/* Active group indicator */}
      {(() => {
        const ag = groups.find((g) => g.id === effectiveGroupId);
        return ag ? (
          <div className="flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded-full bg-foreground/[0.06] border border-border">
            <Speaker className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">{ag.name}</span>
            {ag.playerIds.length > 1 && (
              <span className="text-xs text-muted-foreground">· {ag.playerIds.length} speakers</span>
            )}
          </div>
        ) : null;
      })()}
      {/* Album art */}
      <div
        className="relative w-56 h-56 lg:w-72 lg:h-72 rounded-2xl overflow-hidden shadow-2xl mb-5 shrink-0 touch-pan-y"
        {...swipe}
      >
        <SonosArtworkFrame
          imageUrl={imageUrl}
          alt={albumName}
          className="h-full w-full rounded-none"
          iconClassName="h-16 w-16"
        />
      </div>

      {/* Track info */}
      <div className="text-center mb-3 w-full max-w-md">
        <MarqueeText
          key={trackName}
          text={trackName}
          isPlaying={isPlaying}
          className="text-lg lg:text-xl font-semibold text-foreground"
        />
        <MarqueeText
          key={`${artistName}-${albumName}`}
          text={artistName + (albumName ? ` · ${albumName}` : '')}
          isPlaying={isPlaying}
          className="text-sm text-muted-foreground"
        />
        {serviceName && (
          <span
            className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full text-xs font-semibold ${accent.bg} ${accent.text} uppercase tracking-wider`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
            {accountLabel ?? accent.label}
          </span>
        )}
      </div>

      {/* Progress bar */}
      {track && (
        <div className="w-full max-w-md mb-3">
          <div className="h-1 rounded-full bg-foreground/10 overflow-hidden">
            <div
              className={`h-full rounded-full ${accent.dot} transition-[width] duration-1000 ease-linear`}
              style={{ width: `${(progress * 100).toFixed(1)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1 text-xs text-muted-foreground">
            <span>{formatClockMs(displayPosition)}</span>
            <span>{formatClockMs(track.durationMillis ?? 0)}</span>
          </div>
        </div>
      )}

      {/* Transport controls with shuffle/repeat */}
      <div className="flex items-center gap-4 mb-3">
        <button
          onClick={toggleShuffle}
          className={`p-1.5 rounded-full transition-colors ${
            playMode?.shuffle ? `${accent.text} bg-foreground/10` : 'text-muted-foreground hover:text-foreground'
          }`}
          title="Shuffle"
        >
          <Shuffle className="h-5 w-5" />
        </button>
        <button
          onClick={handlePrev}
          className="p-2.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <SkipBack className="h-6 w-6" />
        </button>
        <button
          onClick={handlePlayPause}
          className={`p-4 rounded-full ${accent.btnBg} ${accent.btnHover} text-foreground shadow-lg transition-[background-color,transform] duration-150 ease-out active:scale-95`}
        >
          {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7 ml-0.5" />}
        </button>
        <button
          onClick={handleNext}
          className="p-2.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <SkipForward className="h-6 w-6" />
        </button>
        <button
          onClick={cycleRepeat}
          className={`p-1.5 rounded-full transition-colors ${
            playMode?.repeat || playMode?.repeatOne
              ? `${accent.text} bg-foreground/10`
              : 'text-muted-foreground hover:text-foreground'
          }`}
          title={
            playMode?.repeatOne ? 'Repeat One' : playMode?.repeat ? 'Repeat All' : 'Repeat Off'
          }
        >
          {playMode?.repeatOne ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
        </button>
      </div>

      {/* Volume */}
      <div className="flex items-center gap-3 w-full max-w-xs">
        <button
          onClick={handleMute}
          className="p-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        <Slider
          variant="media"
          min={0}
          max={100}
          value={[vol]}
          onValueChange={([v = 0]) => handleVolume(v)}
          trackSize="md"
          thumbSize="md"
          accentColor={accent.range}
          className="flex-1"
        />
        <span className="text-sm text-muted-foreground w-8 text-right">{vol}%</span>
      </div>

      {/* Service legend — visible on all tabs */}
      {favorites &&
        (() => {
          // Dedupe by service+sn to show per-account entries
          const seen = new Set<string>();
          const entries: { name: string; label: string }[] = [];
          for (const f of favorites) {
            const svc = f.service;
            if (!svc?.name || svc.name === 'Sonos') continue;
            const key = svc.sn != null ? `${svc.name}:${svc.sn}` : svc.name;
            if (seen.has(key)) continue;
            seen.add(key);
            const acctLabel = svc.sn != null ? serviceLabels[`sn:${svc.sn}`] : undefined;
            entries.push({
              name: svc.name,
              label: acctLabel ?? getServiceAccent(svc.name).label,
            });
          }
          if (!entries.length) return null;
          return (
            <div className="flex flex-wrap items-center gap-3 mt-auto pt-4">
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                Services
              </span>
              {entries.map((e) => (
                <div key={e.label} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${getServiceAccent(e.name).btnBg}`} />
                  <span className="text-[10px] text-muted-foreground">{e.label}</span>
                </div>
              ))}
            </div>
          );
        })()}
    </div>
  );
}
