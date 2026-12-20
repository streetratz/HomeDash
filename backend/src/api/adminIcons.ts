/**
 * Dashboard icon proxy routes (069 / #41) and admin background upload.
 */

import type { FastifyInstance, FastifyRequest } from 'fastify';
import { requireAdmin, requireAuth } from '../auth/requireRole.js';
import { assertCsrf } from '../auth/csrf.js';
import { iconRateLimit } from '../auth/rateLimit.js';
import { Errors } from '../lib/errors.js';
import { getDashboardIcon, listDashboardIcons } from '../services/dashboardIconService.js';
import { uploadBackground } from '../services/assetService.js';

// ── Route registration ────────────────────────────────────────────────────────

export function registerAdminIconsRoutes(app: FastifyInstance): void {
  // ── Dashboard icons ───────────────────────────────────────────────────────

  app.get('/api/icons/dashboard', async (request, reply) => {
    requireAuth(request, reply);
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

  // ── Background upload ─────────────────────────────────────────────────────

  app.post('/api/admin/assets/background', async (request: FastifyRequest, reply) => {
    await requireAdmin(request, reply);
    await assertCsrf(request, reply);

    const data = await (
      request as FastifyRequest & {
        file: () => Promise<{ toBuffer: () => Promise<Buffer>; filename: string } | undefined>;
      }
    ).file();
    if (!data) {
      return reply.status(400).send({ error: 'BAD_REQUEST', message: 'No file uploaded' });
    }

    const fileBuffer: Buffer = await data.toBuffer();
    const originalFilename: string = data.filename || 'background';

    const asset = uploadBackground(fileBuffer, originalFilename);
    return reply.status(201).send(asset);
  });
}
