/**
 * Admin uploads for shell branding: logo and dashboard background images.
 */

import type { FastifyInstance, FastifyRequest } from 'fastify';
import { requireAdmin } from '../auth/requireRole.js';
import { assertCsrf } from '../auth/csrf.js';
import { uploadBackground, uploadLogo } from '../services/assetService.js';

type MultipartRequest = FastifyRequest & {
  file: () => Promise<{ toBuffer: () => Promise<Buffer>; filename: string } | undefined>;
};

export function registerAdminAssetRoutes(app: FastifyInstance): void {
  const routes = [
    { path: '/api/admin/assets/logo', fallbackName: 'logo', upload: uploadLogo },
    { path: '/api/admin/assets/background', fallbackName: 'background', upload: uploadBackground },
  ] as const;

  for (const { path, fallbackName, upload } of routes) {
    app.post(path, { preHandler: [requireAdmin, assertCsrf] }, async (request, reply) => {
      const data = await (request as MultipartRequest).file();
      if (!data) {
        return reply.status(400).send({ error: 'BAD_REQUEST', message: 'No file uploaded' });
      }
      const asset = upload(await data.toBuffer(), data.filename || fallbackName);
      return reply.status(201).send(asset);
    });
  }
}
