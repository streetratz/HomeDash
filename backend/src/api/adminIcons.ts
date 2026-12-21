/**
 * Dashboard icon proxy routes (069 / #41).
 */

import type { FastifyInstance } from 'fastify';
import { requireAuthHook } from '../auth/requireRole.js';
import { iconRateLimit } from '../auth/rateLimit.js';
import { Errors } from '../lib/errors.js';
import { getDashboardIcon, listDashboardIcons } from '../services/dashboardIconService.js';

// ── Route registration ────────────────────────────────────────────────────────

export function registerAdminIconsRoutes(app: FastifyInstance): void {
  // ── Dashboard icons ───────────────────────────────────────────────────────

  app.get('/api/icons/dashboard', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const names = await listDashboardIcons();
    return reply.header('Cache-Control', 'private, max-age=86400').send({ names });
  });

  // Public because link icons render on the public dashboard. Upstream content
  // is fixed and not sensitive; the service bounds what can be fetched.
  app.get(
    '/api/public/icons/dashboard/:file',
    { config: { rateLimit: iconRateLimit } },
    async (request, reply) => {
      const file = (request.params as Record<string, string>)['file'] ?? '';
      if (!file.endsWith('.png')) throw Errors.notFound('Icon not found');
      const icon = await getDashboardIcon(file.slice(0, -4));
      return reply
        .type('image/png')
        .header('Cache-Control', 'public, max-age=31536000, immutable')
        .header('X-Content-Type-Options', 'nosniff')
        .send(icon);
    },
  );
}
