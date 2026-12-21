/**
 * Room card for the fullscreen Sonos controller: group summary, now-playing,
 * group volume, per-player volume rows and add/remove/reset grouping actions.
 */

import { useState } from 'react';
import {
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  Settings2,
  Speaker,
  Unlink,
  Users,
  Volume2,
} from 'lucide-react';
import {
  useResetSonosGroup,
  useSonosControls,
  useSonosGroupVolume,
  useSonosMetadata,
  useSonosModifyGroup,
  useSonosPlaybackState,
  useSonosPlayerVolume,
} from '../../hooks/useSonos.js';
import type { SonosGroup, SonosPlayer as SonosPlayerType } from '../../hooks/useSonos.js';
import { getServiceAccent, DEFAULT_ACCENT, type ServiceAccent } from './sonos-theme.js';
import { Slider } from '../ui/slider.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../ui/alert-dialog.js';
// ─── Per-player volume row (needs own hooks) ───────────────────────────────

interface PlayerVolumeRowProps {
  player: SonosPlayerType;
  groupId: string;
  coordinatorId: string | undefined;
  accent: ServiceAccent;
  onRemove: () => void;
  removeDisabled: boolean;
}

function PlayerVolumeRow({
  player,
  groupId,
  coordinatorId,
  accent,
  onRemove,
  removeDisabled,
}: PlayerVolumeRowProps) {
  const { data: pvol } = useSonosPlayerVolume(player.id, true);
  const controls = useSonosControls();
  const isCoordinator = player.id === coordinatorId;
  // Only show per-player volume when the group has multiple members
  // (single-player groups use the group volume slider)
  void groupId; // used for future per-group context if needed

  return (
    <div className="py-0.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Speaker className={`h-3.5 w-3.5 ${accent.text}`} />
          <span className="text-sm text-white/80">{player.name}</span>
          {isCoordinator && (
            <span className={`text-[8px] ${accent.text} opacity-60 px-1 rounded bg-white/5`}>
              coordinator
            </span>
          )}
        </div>
        {!isCoordinator && (
          <button
            type="button"
            onClick={onRemove}
            disabled={removeDisabled}
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/30 transition-[background-color,color,transform] can-hover:hover:bg-white/[0.06] can-hover:hover:text-red-400 active:scale-[0.97]"
            title="Remove from group"
          >
            <Minus className="h-3 w-3" />
          </button>
        )}
      </div>
      {pvol != null && (
        <div className="flex items-center gap-1.5 ml-4.5 mt-0.5">
          <Volume2 className="h-3 w-3 text-white/20 shrink-0" />
          <Slider
            variant="media"
            min={0}
            max={100}
            value={[pvol.volume ?? 50]}
            onValueChange={([v = 0]) =>
              controls.setPlayerVolume.mutate({ playerId: player.id, volume: v })
            }
            trackSize="xs"
            thumbSize="xs"
            accentColor={accent.range}
            className="flex-1"
          />
          <span className="text-[10px] text-white/30 w-5 text-right tabular-nums">
            {pvol.volume ?? '–'}
          </span>
        </div>
      )}
    </div>
  );
}

// ─── Room card sub-component ────────────────────────────────────────────────

interface RoomCardProps {
  group: SonosGroup;
  isActive: boolean;
  players: SonosPlayerType[];
  accent: ServiceAccent;
  onSelect: () => void;
  canReset: boolean;
}

export function RoomCard({ group, isActive, players, accent, onSelect, canReset }: RoomCardProps) {
  // Non-active rooms poll at IDLE rate (30s) to stay current without hammering
  const { data: meta } = useSonosMetadata(group.id, true, 30_000);
  const { data: vol } = useSonosGroupVolume(group.id, true, 15_000);
  const { data: pb } = useSonosPlaybackState(group.id, true, 30_000);
  const controls = useSonosControls();
  const modify = useSonosModifyGroup();
  const reset = useResetSonosGroup();
  const [showGrouping, setShowGrouping] = useState(false);

  const isPlaying = pb?.playbackState === 'PLAYBACK_STATE_PLAYING';
  const track = meta?.currentItem?.track;
  const roomPlayers = players.filter((p) => group.playerIds?.includes(p.id));
  const roomAccent = track?.service?.name ? getServiceAccent(track.service.name) : DEFAULT_ACCENT;

  const inGroup = players.filter((p) => group.playerIds?.includes(p.id));
  const available = players.filter((p) => !group.playerIds?.includes(p.id));

  return (
    <div
      className={`w-full text-left p-3 transition-[background-color] duration-150 ease-out cursor-pointer ${
        isActive ? `${accent.bg} bg-white/[0.06]` : 'can-hover:hover:bg-white/[0.06]'
      }`}
      onClick={onSelect}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`h-2 w-2 rounded-full shrink-0 ${isPlaying ? roomAccent.dot : 'bg-white/20'}`}
          />
          <span className="text-base font-medium text-white truncate">{group.name}</span>
          {roomPlayers.length > 1 && (
            <span className="text-xs text-white/40 shrink-0">
              <Users className="h-3 w-3 inline -mt-0.5" /> {roomPlayers.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowGrouping(!showGrouping);
            }}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-[background-color,color,transform] active:scale-[0.97] ${
              showGrouping
                ? accent.text + ' bg-white/10'
                : 'text-white/40 hover:text-white/60 hover:bg-white/10'
            }`}
            title="Edit group speakers"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isPlaying) {
                controls.pause.mutate({ groupId: group.id });
              } else {
                controls.play.mutate({ groupId: group.id });
              }
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full transition-[background-color,transform] can-hover:hover:bg-white/10 active:scale-[0.97]"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 text-white/60" />
            ) : (
              <Play className="h-3.5 w-3.5 text-white/60 ml-0.5" />
            )}
          </button>
        </div>
      </div>

      {track ? (
        <div className="flex items-center gap-2 min-w-0">
          {track.imageUrl && (
            <img src={track.imageUrl} alt="" className="h-10 w-10 rounded shrink-0 object-cover" />
          )}
          <div className="min-w-0">
            <p className="text-sm text-white/80 truncate">{track.name}</p>
            <p className="text-xs text-white/40 truncate">{track.artist?.name}</p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-white/30 italic">Nothing playing</p>
      )}

      {/* Inline volume */}
      <div className="flex items-center gap-1.5 mt-2">
        <Volume2 className="h-3 w-3 text-white/30 shrink-0" />
        <Slider
          variant="media"
          min={0}
          max={100}
          value={[vol?.volume ?? 50]}
          onValueChange={([v = 0]) => {
            controls.setGroupVolume.mutate({ groupId: group.id, volume: v });
          }}
          onClick={(e) => e.stopPropagation()}
          trackSize="sm"
          thumbSize="sm"
          accentColor={roomAccent.range}
          className="flex-1"
        />
        <span className="text-xs text-white/30 w-6 text-right">{vol?.volume ?? '–'}%</span>
      </div>

      {/* Grouping panel */}
      {showGrouping && (
        <div
          className="mt-3 pt-3 border-t border-white/10 space-y-2 text-xs"
          onClick={(e) => e.stopPropagation()}
        >
          {/* In group */}
          <div className="space-y-1">
            <span className="text-xs text-white/40 uppercase tracking-wider">In group</span>
            {inGroup.map((p) => (
              <PlayerVolumeRow
                key={p.id}
                player={p}
                groupId={group.id}
                coordinatorId={group.coordinatorId}
                accent={accent}
                onRemove={() => modify.mutate({ groupId: group.id, playerIdsToRemove: [p.id] })}
                removeDisabled={modify.isPending}
              />
            ))}
          </div>

          {/* Available speakers */}
          {available.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-white/5">
              <span className="text-xs text-white/40 uppercase tracking-wider">Available</span>
              {available.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-1.5">
                    <Speaker className="h-3 w-3 text-white/30" />
                    <span className="text-white/50">{p.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => modify.mutate({ groupId: group.id, playerIdsToAdd: [p.id] })}
                    disabled={modify.isPending}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-white/30 transition-[background-color,color,transform] can-hover:hover:bg-white/[0.06] can-hover:hover:text-green-400 active:scale-[0.97]"
                    title="Add to group"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {modify.isPending && (
            <div className="flex items-center gap-1 text-[10px] text-white/40">
              <Loader2 className="h-3 w-3 animate-spin" /> Updating…
            </div>
          )}

          {canReset && inGroup.length > 1 && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  disabled={reset.isPending}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-red-400/20 bg-red-500/[0.06] px-3 text-xs font-medium text-red-200 transition-[background-color,border-color,transform] duration-150 ease-out can-hover:hover:border-red-400/40 can-hover:hover:bg-red-500/10 active:scale-[0.98]"
                >
                  {reset.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Unlink className="h-4 w-4" />
                  )}
                  Separate group
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Separate {group.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Every room except the coordinator will leave this group. Bonded stereo pairs
                    stay together.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep group</AlertDialogCancel>
                  <AlertDialogAction
                    type="button"
                    onClick={() => reset.mutate({ groupId: group.id })}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Separate rooms
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}
    </div>
  );
}
