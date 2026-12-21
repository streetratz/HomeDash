/**
 * SpotifyWidget — Now-playing display with transport controls, volume, device picker,
 * playlist browsing, and search.
 *
 * States: not connected → connected/idle → now playing
 */

import { useState, useCallback } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Speaker,
  Music,
  Search,
  Loader2,
  ListMusic,
  RefreshCw,
  Lock,
  ChevronDown,
} from 'lucide-react';
import { Button } from '../ui/button.js';
import { Slider } from '../ui/slider.js';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import {
  useSpotifyStatus,
  useNowPlaying,
  useSpotifyDevices,
  useSpotifyPlaylists,
  useSpotifyControls,
  useSpotifySearch,
  spotifyKeys,
  type SpotifyDevice,
  type SpotifyTrackResult,
  type SpotifyPlaylist,
} from '../../hooks/useSpotify.js';
import { useWidgetActive } from '../../hooks/usePolledQuery.js';
import { queryClient } from '../../state/queryClient.js';
import { WidgetSkeleton } from './WidgetSkeleton.js';
import { formatClockMs } from '../../lib/format.js';
import { ApiRequestError } from '../../lib/apiClient.js';

// ─── Config type ────────────────────────────────────────────────────────────

interface SpotifyConfig {
  showAlbumArt?: boolean;
  compactMode?: boolean;
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function ProgressBar({
  progressMs,
  durationMs,
  accentColor = 'green',
}: {
  progressMs: number;
  durationMs: number;
  accentColor?: 'green' | 'orange';
}) {
  const pct = durationMs > 0 ? (progressMs / durationMs) * 100 : 0;
  const barColor = accentColor === 'orange' ? 'bg-warning-fg' : 'bg-success-fg';
  const textColor = accentColor === 'orange' ? 'text-warning-fg' : 'text-muted-foreground';
  return (
    <div className={`flex items-center gap-2 text-xs ${textColor}`}>
      <span className="w-8 text-right tabular-nums">{formatClockMs(progressMs)}</span>
      <div className="relative h-1 flex-1 rounded-full bg-foreground/20">
        <div
          className={`absolute left-0 top-0 h-full rounded-full ${barColor} transition-[width] duration-1000 ease-linear`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className="w-8 tabular-nums">{formatClockMs(durationMs)}</span>
    </div>
  );
}

/** Merge the active device from player state into the device list.
 *  The /me/player endpoint reliably returns the active device even when
 *  /me/player/devices doesn't include it (common with Spotify Connect speakers). */
function mergeActiveDevice(
  apiDevices: SpotifyDevice[],
  playerDevice: SpotifyDevice | null,
): SpotifyDevice[] {
  if (!playerDevice) return apiDevices;
  // If the active device is already in the list, return as-is
  if (apiDevices.some((d) => d.id === playerDevice.id)) return apiDevices;
  // Prepend the active device from player state
  return [playerDevice, ...apiDevices];
}

function TransportControls({
  isPlaying,
  onPlay,
  onPause,
  onNext,
  onPrev,
  loading,
  disabled,
  accentColor = 'green',
  onVolumeClick,
  onBrowseClick,
}: {
  isPlaying: boolean;
  onPlay: () => void | Promise<void>;
  onPause: () => void | Promise<void>;
  onNext: () => void | Promise<void>;
  onPrev: () => void | Promise<void>;
  loading: boolean;
  disabled?: boolean;
  accentColor?: 'green' | 'orange';
  onVolumeClick?: () => void;
  onBrowseClick?: () => void;
}) {
  const playBtnBg = accentColor === 'orange'
    ? 'bg-warning hover:bg-warning/90'
    : 'bg-foreground hover:bg-foreground/90';
  const playBtnText = accentColor === 'orange' ? 'text-warning-on' : 'text-background';

  return (
    <div className="flex items-center justify-center gap-3">
      {onVolumeClick && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-foreground/10"
          onClick={onVolumeClick}
          aria-label="Volume"
        >
          <Volume2 className="h-4 w-4" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-foreground hover:text-foreground hover:bg-foreground/10 disabled:opacity-30"
        onClick={() => void onPrev()}
        disabled={disabled}
        aria-label="Previous track"
      >
        <SkipBack className="h-4 w-4" />
      </Button>
      <button
        className={`h-11 w-11 rounded-full ${playBtnBg} ${playBtnText} flex items-center justify-center shadow-lg transition-colors disabled:opacity-30`}
        onClick={() => void (isPlaying ? onPause : onPlay)()}
        disabled={loading || disabled}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        aria-busy={loading || undefined}
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : isPlaying ? (
          <Pause className="h-5 w-5 fill-current" />
        ) : (
          <Play className="h-5 w-5 fill-current ml-0.5" />
        )}
      </button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-foreground hover:text-foreground hover:bg-foreground/10 disabled:opacity-30"
        onClick={() => void onNext()}
        disabled={disabled}
        aria-label="Next track"
      >
        <SkipForward className="h-4 w-4" />
      </Button>
      {onBrowseClick && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-foreground/10"
          onClick={onBrowseClick}
          aria-label="Browse music"
        >
          <ListMusic className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function VolumeSlider({
  volume,
  onVolumeChange,
}: {
  volume: number | null;
  onVolumeChange: (v: number) => void;
}) {
  const vol = volume ?? 50;
  return (
    <div className="flex items-center gap-1.5">
      {vol === 0 ? (
        <VolumeX className="h-3 w-3 text-muted-foreground shrink-0" />
      ) : (
        <Volume2 className="h-3 w-3 text-muted-foreground shrink-0" />
      )}
      <Slider
        variant="media"
        min={0}
        max={100}
        value={[vol]}
        onValueChange={([v = 0]) => onVolumeChange(v)}
        trackSize="xs"
        thumbSize="xs"
        accentColor="hsl(var(--success-fg))"
        className="flex-1"
      />
    </div>
  );
}

/** Actionable banner when now-playing fails: reconnect for expired sign-in, otherwise retry. */
function PlaybackErrorBanner({
  error,
  retrying,
  onRetry,
}: {
  error: Error;
  retrying: boolean;
  onRetry: () => void;
}) {
  const signInExpired =
    error instanceof ApiRequestError && error.body.error === 'SPOTIFY_REAUTH_REQUIRED';
  return (
    <div
      role="alert"
      className="absolute top-0 left-0 right-0 z-30 flex items-center justify-center gap-2 bg-warning/15 border-b border-warning/25 px-3 py-1"
    >
      <span className="text-xs text-warning-fg truncate">
        {signInExpired ? 'Spotify sign-in expired' : "Spotify isn't responding"}
      </span>
      {signInExpired ? (
        <a
          href="/settings?tab=integrations"
          className="rounded px-2 py-1 -my-1 text-xs font-medium text-success-fg hover:text-foreground whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Reconnect
        </a>
      ) : (
        <button
          className="rounded px-2 py-1 -my-1 text-xs font-medium text-success-fg hover:text-foreground whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          onClick={onRetry}
          disabled={retrying}
        >
          Retry
        </button>
      )}
    </div>
  );
}

function DevicePicker({
  devices,
  onTransfer,
  onRefresh,
  refreshing,
}: {
  devices: SpotifyDevice[];
  onTransfer: (deviceId: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const [open, setOpen] = useState(false);
  const activeDevice = devices.find((d) => d.isActive);

  return (
    <div className="relative">
      <button
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors min-h-[44px] min-w-[44px] justify-center"
        onClick={() => setOpen(!open)}
        title={activeDevice ? activeDevice.name : 'Devices'}
        aria-label={activeDevice ? `Devices, playing on ${activeDevice.name}` : 'Devices'}
        aria-expanded={open}
      >
        <Speaker className="h-3.5 w-3.5" />
      </button>
      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-56 rounded-md bg-popover/95 border border-border shadow-lg py-1 z-10">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-border">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Devices ({devices.length})
            </span>
            <button
              className="text-muted-foreground hover:text-foreground transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                onRefresh();
              }}
              aria-label="Refresh devices"
              aria-busy={refreshing || undefined}
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
          {devices.map((d) => (
            <button
              key={d.id}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-foreground/10 transition-colors flex items-center gap-2 ${
                d.isActive ? 'text-success-fg' : 'text-foreground'
              }`}
              onClick={() => {
                onTransfer(d.id);
                setOpen(false);
              }}
              aria-current={d.isActive || undefined}
            >
              {d.isRestricted ? (
                <Lock className="h-3 w-3 shrink-0 text-warning-fg" />
              ) : (
                <Speaker className="h-3 w-3 shrink-0" />
              )}
              <span className="truncate">
                {d.name}
              </span>
              {d.isActive && (
                <span className="ml-auto text-xs text-success-fg shrink-0">
                  <span aria-hidden="true">●</span>
                  <span className="sr-only">Playing here</span>
                </span>
              )}
              {d.isRestricted && !d.isActive && (
                <span className="ml-auto text-xs text-warning-fg shrink-0">restricted</span>
              )}
            </button>
          ))}
          {devices.length === 0 && (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              No devices found. Open Spotify on a phone, computer or speaker, then refresh.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Browse overlay (Search + Playlists tabs) ───────────────────────────────

type BrowseTab = 'search' | 'playlists';

function BrowsePanel({
  onPlayUri,
  onPlayContext,
  onClose,
}: {
  onPlayUri: (uri: string) => void;
  onPlayContext: (contextUri: string) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<BrowseTab>('playlists');

  return (
    <div className="flex flex-col h-full p-2 gap-2">
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          <button
            className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
              tab === 'playlists'
                ? 'bg-success/20 text-success-fg'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setTab('playlists')}
            aria-pressed={tab === 'playlists'}
          >
            <ListMusic className="inline h-3 w-3 mr-1" />
            Playlists
          </button>
          <button
            className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
              tab === 'search'
                ? 'bg-success/20 text-success-fg'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setTab('search')}
            aria-pressed={tab === 'search'}
          >
            <Search className="inline h-3 w-3 mr-1" />
            Search
          </button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-muted-foreground hover:text-foreground hover:bg-foreground/10"
          onClick={onClose}
          aria-label="Close browse"
        >
          <span aria-hidden="true">✕</span>
        </Button>
      </div>

      {tab === 'search' ? (
        <SearchPanel onPlay={onPlayUri} />
      ) : (
        <PlaylistsPanel onPlay={onPlayContext} />
      )}
    </div>
  );
}

function SearchPanel({
  onPlay,
}: {
  onPlay: (uri: string) => void;
}) {
  const [query, setQuery] = useState('');
  const { data, isLoading } = useSpotifySearch(query, 'track', 10, query.length >= 2);

  return (
    <div className="flex flex-col gap-2 flex-1 min-h-0">
      <div className="relative">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Spotify…"
          autoFocus
          className="w-full bg-foreground/10 rounded-md pl-7 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 space-y-0.5">
        {isLoading && (
          <div className="flex justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}
        {!isLoading &&
          data?.tracks.map((track: SpotifyTrackResult) => (
            <button
              key={track.uri}
              className="w-full text-left px-2 py-1.5 rounded hover:bg-foreground/10 transition-colors flex items-center gap-2"
              onClick={() => onPlay(track.uri)}
            >
              {track.albumArtUrl ? (
                <img
                  src={track.albumArtUrl}
                  alt=""
                  className="h-8 w-8 rounded shrink-0 object-cover"
                />
              ) : (
                <div className="h-8 w-8 rounded bg-foreground/10 shrink-0 flex items-center justify-center">
                  <Music className="h-3 w-3 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs text-foreground truncate">{track.name}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {track.artist}
                </div>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {formatClockMs(track.durationMs)}
              </span>
            </button>
          ))}
        {!isLoading && query.length >= 2 && data?.tracks.length === 0 && (
          <div className="text-center py-4 text-xs text-muted-foreground">
            No results found
          </div>
        )}
      </div>
    </div>
  );
}

function PlaylistsPanel({
  onPlay,
}: {
  onPlay: (contextUri: string) => void;
}) {
  const { data, isLoading } = useSpotifyPlaylists();

  return (
    <div className="flex-1 overflow-y-auto min-h-0 space-y-0.5">
      {isLoading && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        </div>
      )}
      {data?.playlists.map((pl: SpotifyPlaylist) => (
        <button
          key={pl.id}
          className="w-full text-left px-2 py-1.5 rounded hover:bg-foreground/10 transition-colors flex items-center gap-2"
          onClick={() => onPlay(pl.uri)}
        >
          {pl.imageUrl ? (
            <img
              src={pl.imageUrl}
              alt=""
              className="h-8 w-8 rounded shrink-0 object-cover"
            />
          ) : (
            <div className="h-8 w-8 rounded bg-foreground/10 shrink-0 flex items-center justify-center">
              <ListMusic className="h-3 w-3 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs text-foreground truncate">{pl.name}</div>
            <div className="text-xs text-muted-foreground truncate">
              {pl.owner} · {pl.trackCount} tracks
            </div>
          </div>
        </button>
      ))}
      {!isLoading && (data?.playlists.length ?? 0) === 0 && (
        <div className="text-center py-4 text-xs text-muted-foreground">
          No playlists found
        </div>
      )}
    </div>
  );
}

// ─── Main Widget ────────────────────────────────────────────────────────────

export function SpotifyWidget({ widget }: WidgetDisplayProps) {
  const config = (widget.config ?? {}) as SpotifyConfig;
  const showAlbumArt = config.showAlbumArt !== false;

  // Visibility-aware adaptive polling
  const isActive = useWidgetActive();

  const {
    data: status,
    isLoading: statusLoading,
    isError: statusError,
    isRefetching: statusRetrying,
    refetch: retryStatus,
  } = useSpotifyStatus();
  const connected = status?.connected ?? false;
  const {
    data: nowPlaying,
    error: nowPlayingError,
    isRefetching: nowPlayingRetrying,
    refetch: retryNowPlaying,
  } = useNowPlaying(connected, isActive);
  const { data: devicesData, isFetching: devicesRefreshing } = useSpotifyDevices(connected, isActive);
  const controls = useSpotifyControls();
  const [showBrowse, setShowBrowse] = useState(false);

  const refreshDevices = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: spotifyKeys.devices });
  }, []);

  // ── Derived state (must be before any returns — React hooks rule) ────────
  const isPlaying = nowPlaying?.isPlaying ?? false;
  const hasTrack = !!nowPlaying?.trackName;
  const apiDevices = devicesData?.devices ?? [];
  const playerDevice = nowPlaying?.activeDevice ?? null;
  const devices = mergeActiveDevice(apiDevices, playerDevice);
  const activeDevice = devices.find((d) => d.isActive);
  const activeIsRestricted = activeDevice?.isRestricted ?? false;
  const currentVolume = activeDevice?.volumePercent ?? null;

  const handlePlay = useCallback(() => {
    controls.play.mutate({});
  }, [controls.play]);

  const handlePause = useCallback(() => {
    controls.pause.mutate({});
  }, [controls.pause]);

  const handleNext = useCallback(() => {
    controls.next.mutate({});
  }, [controls.next]);

  const handlePrev = useCallback(() => {
    controls.previous.mutate({});
  }, [controls.previous]);

  // Volume panel toggle
  const [showVolume, setShowVolume] = useState(false);
  // Compact ↔ Expanded mode
  const [expanded, setExpanded] = useState(false);

  // ── Not connected state ──────────────────────────────────────────────────
  if (statusLoading) {
    return (
      <div className="h-full">
        <WidgetSkeleton variant="media" />
      </div>
    );
  }

  // Only replace the player when there is no cached status; a failed background
  // refetch keeps a working player on screen.
  if (statusError && !status) {
    return (
      <WidgetState
        kind="error"
        message="Couldn’t check your Spotify connection"
        detail="Make sure HomeDash is running, then try again."
        onRetry={() => void retryStatus()}
        retrying={statusRetrying}
      />
    );
  }

  if (!connected) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={Music}
        message="Spotify isn’t connected"
        detail="Connect your account in Settings → Integrations."
        action={{ label: 'Open Settings', href: '/settings?tab=integrations' }}
      />
    );
  }

  // ── Browse overlay (playlists + search) ─────────────────────────────────
  if (showBrowse) {
    return (
      <div className="h-full">
        <BrowsePanel
          onPlayUri={(uri) => {
            controls.play.mutate({ uri });
            setShowBrowse(false);
          }}
          onPlayContext={(contextUri) => {
            controls.play.mutate({ context_uri: contextUri });
            setShowBrowse(false);
          }}
          onClose={() => setShowBrowse(false)}
        />
      </div>
    );
  }

  const accentColor = 'green';
  const activeRoomName = activeDevice?.name;

  const controlsLoading =
    controls.play.isPending || controls.pause.isPending;
  const controlsDisabled = activeIsRestricted;

  // ── Compact mode (default) ──────────────────────────────────────────────
  if (!expanded) {
    const marqueeText = hasTrack
      ? `${nowPlaying.trackName}  ·  ${nowPlaying.artistName}`
      : '';

    return (
      <div className="dark bg-card relative flex flex-col h-full overflow-hidden">
        {/* Ambient background from album art — prominent color wash */}
        {showAlbumArt && nowPlaying?.albumArtUrl ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center blur-3xl scale-[2] opacity-50"
              style={{ backgroundImage: `url(${nowPlaying.albumArtUrl})` }}
            />
            <div className="absolute inset-0 bg-media/40" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-media/80 to-media/95" />
        )}

        {/* Opener: covers the tile; the content above it lets clicks through. */}
        <button
          type="button"
          aria-label={activeRoomName ? `Open Spotify player for ${activeRoomName}` : 'Open Spotify player'}
          className="absolute inset-0 z-[5] focus-visible:outline-offset-[-2px]"
          onClick={() => setExpanded(true)}
        />

        {/* Centered album art with play/pause overlay */}
        <div className="media-art-box pointer-events-none relative z-10 flex-1 flex items-center justify-center min-h-0 p-2">
          {hasTrack && showAlbumArt && nowPlaying?.albumArtUrl ? (
            <div className="media-art relative">
              <img
                src={nowPlaying.albumArtUrl}
                alt={nowPlaying.albumName ?? ''}
                className="h-full w-full rounded-lg shadow-2xl object-cover"
              />
              {/* Play/pause overlay on art */}
              <button
                type="button"
                className="pointer-events-auto absolute bottom-1.5 right-1.5 h-9 w-9 rounded-full flex items-center justify-center shadow-lg transition-colors disabled:opacity-30 bg-foreground/90 hover:bg-foreground text-background"
                onClick={() => void (isPlaying ? handlePause : handlePlay)()}
                disabled={controlsLoading || controlsDisabled}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                aria-busy={controlsLoading || undefined}
              >
                {controlsLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                )}
              </button>
            </div>
          ) : (
            <div className="media-art rounded-lg bg-foreground/5 flex items-center justify-center">
              <Music aria-hidden="true" className="h-8 w-8 text-foreground/15" />
            </div>
          )}
        </div>

        {/* Track info — marquee only when playing, static when paused */}
        {hasTrack ? (
          <div className="pointer-events-none relative z-10 shrink-0 overflow-hidden px-2 pb-1.5">
            {isPlaying ? (
              <div className="w-[200%] flex whitespace-nowrap animate-marquee">
                <span className="w-1/2 text-center text-xs text-foreground font-medium">{marqueeText}</span>
                <span className="w-1/2 text-center text-xs text-foreground font-medium">{marqueeText}</span>
              </div>
            ) : (
              <div className="text-xs text-foreground font-medium truncate text-center">
                {marqueeText}
              </div>
            )}
          </div>
        ) : (
          <div className="pointer-events-none relative z-10 shrink-0 px-2 pb-1.5 text-center">
            <span className="text-xs text-muted-foreground">Tap to open player</span>
          </div>
        )}

        {nowPlayingError && (
          <PlaybackErrorBanner
            error={nowPlayingError}
            retrying={nowPlayingRetrying}
            onRetry={() => void retryNowPlaying()}
          />
        )}

        {/* Restricted banner */}
        {activeIsRestricted && activeDevice && (
          <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-center bg-warning/15 px-2 py-0.5">
            <span className="text-xs text-warning-fg truncate">
              ⚠ {activeDevice.name} can’t be controlled remotely. Pick another device.
            </span>
          </div>
        )}
      </div>
    );
  }

  // ── Expanded mode ───────────────────────────────────────────────────────
  return (
    <div className="dark bg-card relative flex flex-col h-full overflow-hidden">
      {/* Ambient background from album art */}
      {showAlbumArt && nowPlaying?.albumArtUrl ? (
        <>
          <div
            className="absolute inset-0 bg-cover bg-center blur-3xl scale-[2] opacity-50"
            style={{ backgroundImage: `url(${nowPlaying.albumArtUrl})` }}
          />
          <div className="absolute inset-0 bg-media/40" />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-b from-media/90 to-media/95" />
      )}

      <div className="relative z-10 flex flex-col h-full">
        {/* Collapse button */}
        <div className="flex justify-end px-2 pt-1">
          <button
            className="h-8 w-8 flex items-center justify-center text-muted-foreground hover:text-foreground"
            onClick={() => { setExpanded(false); setShowVolume(false); }}
            title="Collapse player"
            aria-label="Collapse player"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        {/* Album art (centered, takes available space) */}
        <div className="flex-1 flex items-center justify-center px-4 min-h-0">
          {hasTrack && showAlbumArt && nowPlaying?.albumArtUrl ? (
            <img
              src={nowPlaying.albumArtUrl}
              alt={nowPlaying.albumName ?? ''}
              className="max-h-full max-w-full aspect-square rounded-lg shadow-2xl object-cover"
            />
          ) : hasTrack ? (
            <div className="h-24 w-24 rounded-lg bg-foreground/5 flex items-center justify-center">
              <Music aria-hidden="true" className="h-10 w-10 text-foreground/20" />
            </div>
          ) : (
            <button
              onClick={() => setShowBrowse(true)}
              className="flex flex-col items-center gap-2"
            >
              <Music aria-hidden="true" className="h-10 w-10 text-foreground/15" />
              <span className="text-xs text-muted-foreground">Browse or search…</span>
            </button>
          )}
        </div>

        {/* Bottom controls */}
        <div className="shrink-0 px-4 pb-3 space-y-2">
          {/* Track info */}
          {hasTrack && (
            <div className="text-center">
              <div className="text-sm font-semibold text-foreground truncate">
                {nowPlaying.trackName}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {nowPlaying.artistName}
              </div>
            </div>
          )}

          {/* Progress */}
          {hasTrack && (
            <ProgressBar
              progressMs={nowPlaying.progressMs ?? 0}
              durationMs={nowPlaying.durationMs ?? 0}
              accentColor={accentColor}
            />
          )}

          {/* Transport */}
          <TransportControls
            isPlaying={isPlaying}
            onPlay={handlePlay}
            onPause={handlePause}
            onNext={handleNext}
            onPrev={handlePrev}
            loading={controlsLoading}
            disabled={controlsDisabled}
            accentColor={accentColor}
            onVolumeClick={() => setShowVolume(!showVolume)}
            onBrowseClick={() => setShowBrowse(true)}
          />

          {/* Volume (toggleable) */}
          {showVolume && (
            <div className="px-1">
              <VolumeSlider
                volume={currentVolume}
                onVolumeChange={(v) => controls.volume.mutate({ volume_percent: v })}
              />
            </div>
          )}

          {/* Device row */}
          <div className="flex items-center justify-between">
            {/* Status dot + name */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              {activeDevice && (
                <span className="h-1.5 w-1.5 rounded-full bg-success-fg shrink-0" />
              )}
              <span className="truncate">{activeRoomName ?? 'No device'}</span>
            </div>

            {/* Icon-only pickers */}
            <div className="flex items-center">
              <DevicePicker
                devices={devices}
                onTransfer={(id) => controls.transfer.mutate({ device_id: id, play: true })}
                onRefresh={refreshDevices}
                refreshing={devicesRefreshing}
              />
            </div>
          </div>
        </div>
      </div>

      {nowPlayingError && (
        <PlaybackErrorBanner
          error={nowPlayingError}
          retrying={nowPlayingRetrying}
          onRetry={() => void retryNowPlaying()}
        />
      )}

      {/* Restricted banner */}
      {activeIsRestricted && activeDevice && (
        <div className="absolute top-8 left-0 right-0 z-20 flex items-center justify-center bg-warning/10 border-b border-warning/20 px-3 py-1">
          <span className="text-xs text-warning-fg truncate">
            ⚠ {activeDevice.name} can’t be controlled remotely. Pick another device.
          </span>
        </div>
      )}
    </div>
  );
}
