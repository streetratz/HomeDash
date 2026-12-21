/**
 * 017: Sonos API routes — local speaker discovery, household/group listing,
 * playback, volume, queue, and library control over the LAN (UPnP).
 */

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAdmin, requireAuthHook } from '../auth/requireRole.js';
import { assertCsrf } from '../auth/csrf.js';
import { Errors } from '../lib/errors.js';
import { getIntegrationConfig, setIntegrationConfig } from '../services/integrationConfigService.js';
import {
  getHouseholds,
  getGroups,
  getPlaybackState,
  getPlaybackMetadata,
  play,
  pause,
  next,
  previous,
  getGroupVolume,
  setGroupVolume,
  setGroupMute,
  getPlayerVolume,
  setPlayerVolume,
  setPlayerMute,
  modifyGroup,
  resetGroup,
  getFavorites,
  getMusicServices,
  loadFavorite,
  getAdapterStatus,
  getDiscoveredSpeakers,
  getQueue,
  clearQueue,
  playFromQueue,
  addToQueue,
  playNext,
  addContainerToQueue,
  replaceQueueAndPlay,
  browseLibrary,
  browseContainer,
  searchLibrary,
  getSonosPlaylists,
  getPlayMode,
  setPlayMode,
  getRadioStations,
  playUri,
  runDiagnostics,
} from '../services/sonos-adapter.js';
import type { PlayModeState } from '../services/sonos-adapter.js';
import { isValidLibraryType } from '../services/sonos-local-service.js';
import { ArtFetchError, artHash, getArt } from '../services/artCacheService.js';
import { isAllowedArtUrl, validateArtRequest } from '../lib/url-validator.js';

// ─── Zod schemas for service label validation ───────────────────────────────

/** Key format: "sn:<number>" */
const serviceLabelKeySchema = z.string().regex(/^sn:\d+$/, 'Key must be "sn:<number>"');

/** Body for PUT /api/sonos/service-labels */
const serviceLabelsBodySchema = z
  .record(serviceLabelKeySchema, z.string().min(1).max(100))
  .refine((obj) => Object.keys(obj).length <= 50, 'Maximum 50 labels');

const servicesQuerySchema = z.object({
  householdId: z.string().trim().min(1).max(200).optional(),
});

const modifyGroupBodySchema = z.object({
  groupId: z.string().trim().min(1).max(200),
  playerIdsToAdd: z.array(z.string().trim().min(1).max(200)).max(50).optional(),
  playerIdsToRemove: z.array(z.string().trim().min(1).max(200)).max(50).optional(),
});

const containerQueueBodySchema = z
  .object({
    objectId: z.string().trim().min(1).max(1_000),
  })
  .strict();

function getSourceHost(sourceUrl: string): string | undefined {
  try {
    return new URL(sourceUrl).hostname;
  } catch {
    return undefined;
  }
}

// ─── Route registration ─────────────────────────────────────────────────────

export function registerSonosRoutes(app: FastifyInstance): void {
  // ── Service Labels: Read account labels (any authed user) ──────────────
  app.get('/api/sonos/service-labels', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const raw = getIntegrationConfig('sonos', 'account_labels');
    let labels: Record<string, string> = {};
    if (raw) {
      try {
        labels = JSON.parse(raw) as Record<string, string>;
      } catch {
        /* corrupt data — return empty */
      }
    }
    return reply.status(200).send({ labels });
  });

  // ── Service Labels: Update account labels (admin only) ─────────────────
  app.put('/api/sonos/service-labels', { preHandler: [requireAdmin, assertCsrf] }, async (request, reply) => {
    const result = serviceLabelsBodySchema.safeParse(request.body);
    if (!result.success) {
      throw Errors.badRequest(result.error.issues.map((i) => i.message).join('; '));
    }

    setIntegrationConfig('sonos', 'account_labels', JSON.stringify(result.data));
    return reply.status(200).send({ labels: result.data });
  });

  // ── Connection status (local discovery) ───────────────────────────────
  app.get('/api/sonos/status', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const status = await getAdapterStatus();
    return reply.status(200).send(status);
  });

  // ── Discover speakers ───────────────────────────────────────────────
  app.get('/api/sonos/discover', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const speakers = await getDiscoveredSpeakers();
    return reply.status(200).send({ speakers });
  });

  // ── Households: List ──────────────────────────────────────────────────
  app.get('/api/sonos/households', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const households = await getHouseholds();
    return reply.status(200).send({ households });
  });

  // ── Groups: List groups + players for a household ─────────────────────
  app.get('/api/sonos/households/:householdId/groups', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const data = await getGroups();

    return reply.status(200).send({
      groups: data.groups.map((g) => ({
        id: g.id,
        name: g.name,
        coordinatorId: g.coordinatorId,
        playbackState: g.playbackState,
        playerIds: g.playerIds,
      })),
      players: data.players.map((p) => ({
        id: p.id,
        name: p.name,
        capabilities: p.capabilities,
      })),
    });
  });

  // ── Playback: Get state for a group ───────────────────────────────────
  app.get('/api/sonos/groups/:groupId/playback', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const state = await getPlaybackState(groupId);
    return reply.status(200).send(state);
  });

  // ── Playback: Get metadata for a group ────────────────────────────────
  app.get('/api/sonos/groups/:groupId/metadata', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const metadata = await getPlaybackMetadata(groupId);
    return reply.status(200).send(metadata);
  });

  // ── Playback: Play ────────────────────────────────────────────────────
  app.post('/api/sonos/groups/:groupId/play', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    await play(groupId);
    return reply.status(204).send();
  });

  // ── Playback: Pause ───────────────────────────────────────────────────
  app.post('/api/sonos/groups/:groupId/pause', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    await pause(groupId);
    return reply.status(204).send();
  });

  // ── Playback: Skip to next ────────────────────────────────────────────
  app.post('/api/sonos/groups/:groupId/next', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    await next(groupId);
    return reply.status(204).send();
  });

  // ── Playback: Skip to previous ────────────────────────────────────────
  app.post('/api/sonos/groups/:groupId/previous', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    await previous(groupId);
    return reply.status(204).send();
  });

  // ── Volume: Get group volume ──────────────────────────────────────────
  app.get('/api/sonos/groups/:groupId/volume', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const volume = await getGroupVolume(groupId);
    return reply.status(200).send(volume);
  });

  // ── Volume: Set group volume ──────────────────────────────────────────
  app.post('/api/sonos/groups/:groupId/volume', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { volume: number };
    const volume = Math.max(0, Math.min(100, Math.round(body.volume)));
    await setGroupVolume(groupId, volume);
    return reply.status(204).send();
  });

  // ── Volume: Mute/unmute group ──────────────────────────────────────────
  app.post('/api/sonos/groups/:groupId/mute', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { muted: boolean };
    await setGroupMute(groupId, body.muted);
    return reply.status(204).send();
  });

  // ── Volume: Get player volume ─────────────────────────────────────────
  app.get('/api/sonos/players/:playerId/volume', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { playerId } = request.params as { playerId: string };
    const volume = await getPlayerVolume(playerId);
    return reply.status(200).send(volume);
  });

  // ── Volume: Set player volume ─────────────────────────────────────────
  app.post('/api/sonos/players/:playerId/volume', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { playerId } = request.params as { playerId: string };
    const body = request.body as { volume: number };
    const volume = Math.max(0, Math.min(100, Math.round(body.volume)));
    await setPlayerVolume(playerId, volume);
    return reply.status(204).send();
  });

  // ── Volume: Mute/unmute player ────────────────────────────────────────
  app.post('/api/sonos/players/:playerId/mute', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { playerId } = request.params as { playerId: string };
    const body = request.body as { muted: boolean };
    await setPlayerMute(playerId, body.muted);
    return reply.status(204).send();
  });

  // ── Groups: Modify group (add/remove players) ─────────────────────────
  app.post('/api/sonos/groups/modify', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const parsed = modifyGroupBodySchema.safeParse(request.body);
    if (!parsed.success) {
      throw Errors.badRequest('Invalid group modification request');
    }

    const result = await modifyGroup(
      parsed.data.groupId,
      parsed.data.playerIdsToAdd ?? [],
      parsed.data.playerIdsToRemove ?? [],
    );
    return reply.status(200).send(result);
  });

  app.post('/api/sonos/groups/:groupId/reset', { preHandler: [requireAdmin, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    if (!groupId || groupId.length > 200) {
      throw Errors.badRequest('groupId is required');
    }
    const result = await resetGroup(groupId);
    return reply.status(200).send(result);
  });

  // ─── Favorites ──────────────────────────────────────────────────────────────

  app.get('/api/sonos/households/:householdId/favorites', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const favorites = await getFavorites();
    return reply.send(favorites);
  });

  app.get('/api/sonos/services', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const parsed = servicesQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.status(400).send({
        error: 'Invalid query parameters',
        details: parsed.error.flatten(),
      });
    }

    try {
      return reply.send(await getMusicServices());
    } catch (err) {
      app.log.error({ err }, 'Failed to discover Sonos music services');
      return reply.status(502).send({ error: 'Failed to discover Sonos music services' });
    }
  });

  app.post('/api/sonos/groups/:groupId/favorites', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { favoriteId: string };
    if (!body.favoriteId) throw Errors.badRequest('favoriteId is required');
    await loadFavorite(groupId, body.favoriteId);
    return reply.status(204).send();
  });

  // ─── Queue ──────────────────────────────────────────────────────────────

  app.get('/api/sonos/groups/:groupId/queue', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const data = await getQueue(groupId);
    return reply.send(data);
  });

  app.delete('/api/sonos/groups/:groupId/queue', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    await clearQueue(groupId);
    return reply.status(204).send();
  });

  app.post('/api/sonos/groups/:groupId/queue/play', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { trackNumber: number };
    if (!body.trackNumber || body.trackNumber < 1) {
      throw Errors.badRequest('trackNumber (1-based) is required');
    }
    await playFromQueue(groupId, body.trackNumber);
    return reply.status(204).send();
  });

  app.post('/api/sonos/groups/:groupId/queue/add', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { uri: string; metadata?: string };
    if (!body.uri) throw Errors.badRequest('uri is required');
    await addToQueue(groupId, body.uri, body.metadata);
    return reply.status(204).send();
  });

  app.post('/api/sonos/groups/:groupId/queue/next', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { uri: string; metadata?: string };
    if (!body.uri) throw Errors.badRequest('uri is required');
    await playNext(groupId, body.uri, body.metadata);
    return reply.status(204).send();
  });

  app.post('/api/sonos/groups/:groupId/queue/add-container', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const parsed = containerQueueBodySchema.safeParse(request.body);
    if (!parsed.success) {
      throw Errors.badRequest('A valid objectId is required');
    }
    const result = await addContainerToQueue(groupId, parsed.data.objectId);
    return reply.send(result);
  });

  app.post('/api/sonos/groups/:groupId/queue/replace', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const parsed = containerQueueBodySchema.safeParse(request.body);
    if (!parsed.success) {
      throw Errors.badRequest('A valid objectId is required');
    }
    const result = await replaceQueueAndPlay(groupId, parsed.data.objectId);
    return reply.send(result);
  });

  // ─── Music Library ──────────────────────────────────────────────────────

  app.get('/api/sonos/library/:type', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { type } = request.params as { type: string };
    if (!isValidLibraryType(type)) {
      throw Errors.badRequest(
        `Invalid library type: ${type}. Valid: artists, albumArtists, albums, genres, tracks, playlists, sonos_playlists, share`,
      );
    }
    const query = request.query as { start?: string; total?: string };
    const start = query.start ? parseInt(query.start, 10) : 0;
    const total = query.total ? parseInt(query.total, 10) : 100;
    const data = await browseLibrary(type, { start, total });
    return reply.send(data);
  });

  app.get('/api/sonos/library/browse', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const query = request.query as { objectId: string; start?: string; total?: string };
    if (!query.objectId) throw Errors.badRequest('objectId is required');
    const start = query.start ? parseInt(query.start, 10) : 0;
    const total = query.total ? parseInt(query.total, 10) : 100;
    const data = await browseContainer(query.objectId, { start, total });
    return reply.send(data);
  });

  app.get('/api/sonos/library/:type/search', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { type } = request.params as { type: string };
    if (!isValidLibraryType(type)) {
      throw Errors.badRequest(`Invalid library type: ${type}`);
    }
    const query = request.query as { q: string; start?: string; total?: string };
    if (!query.q) throw Errors.badRequest('q is required');
    const start = query.start ? parseInt(query.start, 10) : 0;
    const total = query.total ? parseInt(query.total, 10) : 100;
    const data = await searchLibrary(type, query.q, { start, total });
    return reply.send(data);
  });

  app.get('/api/sonos/playlists', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const data = await getSonosPlaylists();
    return reply.send(data);
  });

  // ─── Play Mode ──────────────────────────────────────────────────────────

  app.get('/api/sonos/groups/:groupId/playmode', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const mode = await getPlayMode(groupId);
    return reply.send(mode);
  });

  app.put('/api/sonos/groups/:groupId/playmode', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as PlayModeState;
    await setPlayMode(groupId, {
      shuffle: !!body.shuffle,
      repeat: !!body.repeat,
      repeatOne: !!body.repeatOne,
    });
    return reply.status(204).send();
  });

  // ─── Radio Stations ────────────────────────────────────────────────────

  app.get('/api/sonos/radio/stations', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const data = await getRadioStations();
    return reply.send(data);
  });

  // ─── Play URI (spotify:, radio:, etc.) ──────────────────────────────────

  app.post('/api/sonos/groups/:groupId/play-uri', { preHandler: [requireAuthHook, assertCsrf] }, async (request, reply) => {
    const { groupId } = request.params as { groupId: string };
    const body = request.body as { uri: string; title?: string };
    if (!body.uri) throw Errors.badRequest('uri is required');
    await playUri(groupId, body.uri, body.title);
    return reply.status(204).send();
  });

  // ── Album art proxy ──────────────────────────────────────────────────────
  app.get('/api/sonos/art/:hash', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const { hash } = request.params as { hash: string };
    const { src } = request.query as { src?: string };
    if (!src) throw Errors.badRequest('src query param is required');

    let sourceUrl: string;
    try {
      sourceUrl = Buffer.from(src, 'base64url').toString('utf-8');
    } catch {
      throw Errors.badRequest('Invalid src encoding');
    }

    const expectedHash = artHash(sourceUrl);
    const requestValidation = validateArtRequest(hash, sourceUrl, expectedHash);
    if (!requestValidation.valid) {
      request.log.warn(
        {
          hash,
          expectedHash,
          reason: requestValidation.reason,
          sourceHost: getSourceHost(sourceUrl),
        },
        'Rejected Sonos art request',
      );
      throw Errors.badRequest('Invalid art request');
    }

    const allowedUrl = await isAllowedArtUrl(sourceUrl);
    if (!allowedUrl) {
      request.log.warn(
        {
          hash,
          expectedHash,
          reason: 'art_source_url_not_allowed',
          sourceHost: getSourceHost(sourceUrl),
        },
        'Rejected Sonos art request',
      );
      throw Errors.badRequest('Art source URL is not allowed');
    }

    try {
      const { buffer, contentType } = await getArt(sourceUrl, {
        maxBytes: 5 * 1024 * 1024,
        requireImage: true,
      });
      return reply
        .header('Content-Type', contentType)
        .header('Cache-Control', 'public, max-age=86400, immutable')
        .send(buffer);
    } catch (err) {
      if (err instanceof ArtFetchError) {
        request.log.warn(
          {
            hash,
            expectedHash,
            reason: err.reason,
            sourceHost: getSourceHost(sourceUrl),
            ...err.details,
          },
          'Rejected Sonos art request',
        );

        if (err.statusCode === 413) {
          throw Errors.assetTooLarge(err.message);
        }

        if (err.statusCode === 415) {
          throw Errors.assetTypeInvalid(err.message);
        }
      }

      throw err;
    }
  });

  // ─── Diagnostics (admin-only, for debugging Docker/NAS issues) ──────────────

  app.get('/api/sonos/diagnostics', { preHandler: [requireAdmin] }, async (request, reply) => {
    try {
      const result = await runDiagnostics();
      return reply.send(result);
    } catch (err) {
      request.log.error({ err }, 'Sonos diagnostics failed');
      return reply.status(500).send({ error: 'Diagnostics failed', detail: String(err) });
    }
  });
}
