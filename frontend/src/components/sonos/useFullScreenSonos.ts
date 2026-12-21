/**
 * State, polling and transport handlers for the fullscreen Sonos controller.
 */

import { useCallback, useMemo, useState } from 'react';
import {
  useLoadFavorite,
  useServiceLabels,
  useSetPlayMode,
  useSonosControls,
  useSonosFavorites,
  useSonosGroupVolume,
  useSonosGroups,
  useSonosMetadata,
  useSonosModifyGroup,
  useSonosPlayMode,
  useSonosPlaybackState,
} from '../../hooks/useSonos.js';
import { useDocumentVisibility } from '../../hooks/useDocumentVisibility.js';
import { useAdaptivePoll } from '../../hooks/useAdaptivePoll.js';
import { usePositionTimer } from '../../hooks/usePositionTimer.js';
import { useSwipeGesture } from '../../hooks/useSwipeGesture.js';
import { getServiceAccent } from './sonos-theme.js';

export function useFullScreenSonos(householdId: string, initialGroupId: string | undefined) {
  // ── Adaptive polling + visibility ─────────────────────────────────────────
  const { isVisible } = useDocumentVisibility();
  const [lastPlaybackState, setLastPlaybackState] = useState<string | undefined>();
  const intervals = useAdaptivePoll(lastPlaybackState, isVisible, 'fullscreen');

  const {
    data: groupsData,
    refetch: refetchGroups,
    isFetching: groupsFetching,
  } = useSonosGroups(householdId, true, intervals.groupsInterval);
  const groups = useMemo(() => groupsData?.groups ?? [], [groupsData]);
  const players = useMemo(() => groupsData?.players ?? [], [groupsData]);

  // Derive initial active group
  const defaultGroupId = groups[0]?.id ?? null;
  const [activeGroupId, setActiveGroupId] = useState<string | null>(
    initialGroupId && groups.some((g) => g.id === initialGroupId) ? initialGroupId : defaultGroupId,
  );

  // Derive effective group: user selection if still valid, else match by
  // coordinator prefix (group IDs change on regroup), else fall back to first
  const effectiveGroupId = useMemo(() => {
    if (!groups.length) return null;
    // Current selection still exists
    if (activeGroupId && groups.some((g) => g.id === activeGroupId)) return activeGroupId;
    // Match by RINCON prefix (group IDs are like RINCON_xxxx:nnn)
    if (activeGroupId) {
      const prefix = activeGroupId.split(':')[0];
      if (prefix) {
        const match = groups.find((g) => g.id.startsWith(prefix));
        if (match) return match.id;
      }
    }
    return defaultGroupId;
  }, [groups, activeGroupId, defaultGroupId]);

  // Active group data (adaptive intervals)
  const { data: playbackState } = useSonosPlaybackState(
    effectiveGroupId ?? undefined,
    true,
    intervals.playbackInterval,
  );
  const { data: metadata } = useSonosMetadata(
    effectiveGroupId ?? undefined,
    true,
    intervals.metadataInterval,
  );
  const { data: volumeData } = useSonosGroupVolume(
    effectiveGroupId ?? undefined,
    true,
    intervals.volumeInterval,
  );
  const controls = useSonosControls();
  const modifyGroup = useSonosModifyGroup();

  // Sync playback state for adaptive polling
  const currentPlaybackState = playbackState?.playbackState;
  if (currentPlaybackState !== lastPlaybackState) {
    setLastPlaybackState(currentPlaybackState);
  }

  // Play mode
  const { data: playMode } = useSonosPlayMode(
    effectiveGroupId ?? undefined,
    true,
    intervals.playModeInterval,
  );
  const setPlayModeMut = useSetPlayMode();

  const isPlaying = playbackState?.playbackState === 'PLAYBACK_STATE_PLAYING';
  const track = metadata?.currentItem?.track;
  const trackName = track?.name ?? 'Nothing playing';
  const artistName = track?.artist?.name ?? '';
  const albumName = track?.album?.name ?? '';
  const imageUrl = track?.imageUrl ?? metadata?.container?.imageUrl ?? null;
  const serviceName = track?.service?.name ?? metadata?.container?.service?.name ?? '';
  const accountLabel = track?.service?.accountLabel;
  const accent = getServiceAccent(serviceName);

  const vol = volumeData?.volume ?? 50;
  const isMuted = volumeData?.muted ?? false;

  // Position timer (client-side interpolation)
  const { displayPosition, progress } = usePositionTimer({
    positionMillis: playbackState?.positionMillis,
    durationMillis: track?.durationMillis,
    isPlaying,
  });

  // Favorites
  const {
    data: favorites,
    isLoading: favsLoading,
    refetch: refetchFavorites,
    isFetching: favsFetching,
    isError: favsError,
  } = useSonosFavorites(householdId);
  const loadFav = useLoadFavorite();
  const { data: serviceLabelsData } = useServiceLabels();
  const serviceLabels = serviceLabelsData?.labels ?? {};

  // Party mode: group all players into one group
  const handlePartyMode = useCallback(() => {
    if (!groups.length || !effectiveGroupId) return;
    const allPlayerIds = players.map((p) => p.id);
    const activeGroup = groups.find((g) => g.id === effectiveGroupId);
    const coordPlayers = activeGroup?.playerIds ?? [];
    const toAdd = allPlayerIds.filter((id) => !coordPlayers.includes(id));
    if (toAdd.length === 0) return;
    modifyGroup.mutate({ groupId: effectiveGroupId, playerIdsToAdd: toAdd });
  }, [groups, players, effectiveGroupId, modifyGroup]);

  // Transport handlers
  const handlePlayPause = () => {
    if (!effectiveGroupId) return;
    if (isPlaying) controls.pause.mutate({ groupId: effectiveGroupId });
    else controls.play.mutate({ groupId: effectiveGroupId });
  };

  const handleNext = () => {
    if (effectiveGroupId) controls.next.mutate({ groupId: effectiveGroupId });
  };

  const handlePrev = () => {
    if (effectiveGroupId) controls.previous.mutate({ groupId: effectiveGroupId });
  };

  const handleVolume = (value: number) => {
    if (effectiveGroupId)
      controls.setGroupVolume.mutate({ groupId: effectiveGroupId, volume: value });
  };

  const handleMute = () => {
    if (effectiveGroupId)
      controls.setGroupMute.mutate({ groupId: effectiveGroupId, muted: !isMuted });
  };

  const swipe = useSwipeGesture({
    onSwipeLeft: handleNext,
    onSwipeRight: handlePrev,
  });

  // Play mode handlers
  const toggleShuffle = () => {
    if (!effectiveGroupId || !playMode) return;
    setPlayModeMut.mutate({
      groupId: effectiveGroupId,
      state: { ...playMode, shuffle: !playMode.shuffle },
    });
  };

  const cycleRepeat = () => {
    if (!effectiveGroupId || !playMode) return;
    // OFF → REPEAT_ALL → REPEAT_ONE → OFF
    let nextRepeat = false;
    let nextRepeatOne = false;
    if (!playMode.repeat && !playMode.repeatOne) {
      nextRepeat = true;
    } else if (playMode.repeat && !playMode.repeatOne) {
      nextRepeatOne = true;
    }
    // else: repeatOne → OFF (both false)
    setPlayModeMut.mutate({
      groupId: effectiveGroupId,
      state: { ...playMode, repeat: nextRepeat, repeatOne: nextRepeatOne },
    });
  };

  return {
    groups,
    players,
    effectiveGroupId,
    setActiveGroupId,
    refetchGroups,
    groupsFetching,
    metadata,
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
    favsLoading,
    favsFetching,
    favsError,
    refetchFavorites,
    loadFav,
    serviceLabels,
    modifyGroup,
    handlePartyMode,
    handlePlayPause,
    handleNext,
    handlePrev,
    handleVolume,
    handleMute,
    swipe,
    toggleShuffle,
    cycleRepeat,
  };
}

export type FullScreenSonosState = ReturnType<typeof useFullScreenSonos>;
