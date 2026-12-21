/**
 * Sonos response shapes shared by the local UPnP service, the adapter, and the API routes.
 */

export interface SonosHousehold {
  id: string;
  name: string;
}

export interface SonosPlayer {
  id: string;
  name: string;
  websocketUrl?: string;
  softwareVersion?: string;
  apiVersion?: string;
  minApiVersion?: string;
  capabilities?: string[];
  deviceIds?: string[];
}

export interface SonosGroup {
  id: string;
  name: string;
  coordinatorId: string;
  playbackState?: string;
  playerIds: string[];
}

export interface SonosGroupsResponse {
  groups: SonosGroup[];
  players: SonosPlayer[];
}

export interface SonosPlaybackState {
  playbackState: string; // PLAYBACK_STATE_IDLE, PLAYBACK_STATE_PLAYING, PLAYBACK_STATE_PAUSED, etc.
  positionMillis?: number;
  itemId?: string;
}

export interface SonosVolumeState {
  volume: number;
  muted: boolean;
  fixed?: boolean;
}

export interface SonosMetadata {
  container?: Record<string, unknown>;
  currentItem?: {
    track?: {
      name?: string;
      artist?: { name?: string };
      album?: { name?: string };
      imageUrl?: string;
      durationMillis?: number;
      service?: { name?: string; sn?: number; accountLabel?: string };
      type?: string;
    };
  };
}

export interface SonosFavorite {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  service?: { name: string; id: string };
}
