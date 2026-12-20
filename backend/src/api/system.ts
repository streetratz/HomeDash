/**
 * System info API — signed-in users get the version; admins also get runtime details.
 * GET /api/system/info → version[, nodeVersion, environment, uptime]
 */

import type { FastifyInstance } from 'fastify';
import { requireAuthHook } from '../auth/requireRole.js';
import { getEnv } from '../config/env.js';
import { getAppVersion } from '../lib/appVersion.js';

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  parts.push(`${m}m`);
  return parts.join(' ');
}

export function registerSystemRoutes(app: FastifyInstance): void {
  const version = getAppVersion();

  app.get('/api/system/info', { preHandler: [requireAuthHook] }, (request) => {
    const isAdmin = request.user!.isAdmin ?? request.user!.role === 'admin';
    if (!isAdmin) return { version };
    const uptimeSeconds = Math.floor(process.uptime());
    return {
      version,
      nodeVersion: process.version,
      environment: getEnv().NODE_ENV,
      uptime: uptimeSeconds,
      uptimeHuman: formatUptime(uptimeSeconds),
    };
  });
}
