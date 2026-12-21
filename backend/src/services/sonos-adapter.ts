/**
 * Sonos Adapter — the API-facing Sonos surface, backed by local UPnP control.
 *
 * Speakers are discovered on the LAN via SSDP; no Sonos account or cloud API is used.
 * This layer adds cross-cutting behaviour on top of the local service, such as routing
 * artwork through the art proxy and mapping local errors to HTTP errors.
 */

import * as local from './sonos-local-service.js';
import { artProxyPath } from './artCacheService.js';
import { Errors } from '../lib/errors.js';
import type {
  SonosHousehold,
  SonosGroupsResponse,
  SonosPlaybackState,
  SonosVolumeState,
  SonosMetadata,
  SonosFavorite,
} from './sonos-types.js';

// ─── Households ──────────────────────────────────────────────────────────────

export async function getHouseholds(): Promise<SonosHousehold[]> {
  return local.getHouseholds();
}

// ─── Groups + Players ────────────────────────────────────────────────────────

export async function getGroups(): Promise<SonosGroupsResponse> {
  return local.getGroups();
}

// ─── Playback state + metadata ───────────────────────────────────────────────

export async function getPlaybackState(groupId: string): Promise<SonosPlaybackState> {
  return local.getPlaybackState(groupId);
}

export async function getPlaybackMetadata(groupId: string): Promise<SonosMetadata> {
  const meta = await local.getPlaybackMetadata(groupId);

  // Rewrite imageUrl to route through our art proxy
  const imgUrl = meta.currentItem?.track?.imageUrl;
  if (imgUrl && meta.currentItem?.track) {
    meta.currentItem.track.imageUrl = artProxyPath(imgUrl);
  }

  return meta;
}

// ─── Playback commands ───────────────────────────────────────────────────────

export async function play(groupId: string): Promise<void> {
  return local.play(groupId);
}

export async function pause(groupId: string): Promise<void> {
  return local.pause(groupId);
}

export async function next(groupId: string): Promise<void> {
  return local.next(groupId);
}

export async function previous(groupId: string): Promise<void> {
  return local.previous(groupId);
}

// ─── Volume ──────────────────────────────────────────────────────────────────

export async function getGroupVolume(groupId: string): Promise<SonosVolumeState> {
  return local.getGroupVolume(groupId);
}

export async function setGroupVolume(groupId: string, volume: number): Promise<void> {
  return local.setGroupVolume(groupId, volume);
}

export async function setGroupMute(groupId: string, muted: boolean): Promise<void> {
  return local.setGroupMute(groupId, muted);
}

export async function getPlayerVolume(playerId: string): Promise<SonosVolumeState> {
  return local.getPlayerVolume(playerId);
}

export async function setPlayerVolume(playerId: string, volume: number): Promise<void> {
  return local.setPlayerVolume(playerId, volume);
}

export async function setPlayerMute(playerId: string, muted: boolean): Promise<void> {
  return local.setPlayerMute(playerId, muted);
}

// ─── Group management ────────────────────────────────────────────────────────

export async function modifyGroup(
  groupId: string,
  playerIdsToAdd: string[],
  playerIdsToRemove: string[],
): Promise<local.SonosGroupMutationResult> {
  return local.modifyGroup(groupId, playerIdsToAdd, playerIdsToRemove);
}

export async function resetGroup(groupId: string): Promise<local.SonosGroupMutationResult> {
  try {
    return await local.resetGroup(groupId);
  } catch (error) {
    if (error instanceof local.SonosGroupNotFoundError) {
      throw Errors.notFound('Sonos group not found');
    }
    throw error;
  }
}

// ─── Favorites ───────────────────────────────────────────────────────────────

export async function getFavorites(): Promise<SonosFavorite[]> {
  const favs = await local.getFavorites();

  // Proxy art URLs through our cache to avoid CORS / mixed-content issues
  for (const fav of favs) {
    if (fav.imageUrl) fav.imageUrl = artProxyPath(fav.imageUrl);
  }
  return favs;
}

export async function getMusicServices(): Promise<local.SonosMusicServicesResult> {
  return local.getMusicServices();
}

export async function loadFavorite(groupId: string, favoriteId: string): Promise<void> {
  await local.loadFavorite(groupId, parseInt(favoriteId, 10));
}

// ─── Queue ───────────────────────────────────────────────────────────────────

export type {
  QueueItem,
  LibraryItem,
  LibraryBrowseResult,
  LibraryType,
  PlayModeState,
  DetectedService,
  DiscoveredSpeaker,
  StereoPairInfo,
  SonosMusicService,
  SonosMusicServicesResult,
  SonosServiceAccount,
  SonosServiceDiscoverySource,
  ContainerQueueRequest,
  ContainerQueueResponse,
  ResolvedTrack,
} from './sonos-local-service.js';

export async function getQueue(
  groupId: string,
): Promise<{ items: local.QueueItem[]; currentTrack: number }> {
  return local.getQueue(groupId);
}

export async function clearQueue(groupId: string): Promise<void> {
  await local.clearQueue(groupId);
}

export async function playFromQueue(groupId: string, trackNumber: number): Promise<void> {
  await local.playFromQueue(groupId, trackNumber);
}

export async function addToQueue(groupId: string, uri: string, metadata?: string): Promise<void> {
  await local.addToQueue(groupId, uri, metadata);
}

export async function playNext(groupId: string, uri: string, metadata?: string): Promise<void> {
  await local.playNext(groupId, uri, metadata);
}

export async function addContainerToQueue(
  groupId: string,
  objectId: string,
): Promise<local.ContainerQueueResponse> {
  return local.addContainerToQueue(groupId, objectId);
}

export async function replaceQueueAndPlay(
  groupId: string,
  objectId: string,
): Promise<local.ContainerQueueResponse> {
  return local.replaceQueueAndPlay(groupId, objectId);
}

// ─── Music Library ───────────────────────────────────────────────────────────

export async function browseLibrary(
  type: string,
  options?: { start?: number; total?: number },
): Promise<local.LibraryBrowseResult> {
  return local.browseLibrary(type, options);
}

export async function browseContainer(
  objectId: string,
  options?: { start?: number; total?: number },
): Promise<local.LibraryBrowseResult> {
  return local.browseContainer(objectId, options);
}

export async function searchLibrary(
  type: string,
  searchTerm: string,
  options?: { start?: number; total?: number },
): Promise<local.LibraryBrowseResult> {
  return local.searchLibrary(type, searchTerm, options);
}

export async function getSonosPlaylists(): Promise<local.LibraryBrowseResult> {
  return local.getSonosPlaylists();
}

// ─── Radio Stations ──────────────────────────────────────────────────────────

export async function getRadioStations(): Promise<{ items: local.RadioStation[]; total: number }> {
  return local.getFavoritesRadioStations();
}

// ─── Play URI ────────────────────────────────────────────────────────────────

export async function playUri(groupId: string, uri: string, title?: string): Promise<void> {
  await local.playUri(groupId, uri, title);
}

// ─── Play Mode ───────────────────────────────────────────────────────────────

export async function getPlayMode(groupId: string): Promise<local.PlayModeState> {
  return local.getPlayMode(groupId);
}

export async function setPlayMode(groupId: string, state: local.PlayModeState): Promise<void> {
  await local.setPlayMode(groupId, state);
}

// ─── Discovery info ──────────────────────────────────────────────────────────

export { getDiscoveredSpeakers, runDiagnostics } from './sonos-local-service.js';

// ─── Status helper ───────────────────────────────────────────────────────────

export interface SonosAdapterStatus {
  connected: boolean;
  displayName: string;
  householdId: string;
  speakerCount: number;
}

export async function getAdapterStatus(): Promise<SonosAdapterStatus> {
  const speakers = await local.getDiscoveredSpeakers();
  return {
    connected: speakers.length > 0,
    displayName: 'Local Network',
    householdId: 'local',
    speakerCount: speakers.length,
  };
}
