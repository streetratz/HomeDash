/**
 * Weather and geocoding proxy routes (signed-in and admin). Logged-out viewers
 * use the widget-scoped weather routes in public.ts.
 */

import type { FastifyInstance } from 'fastify';
import { requireAdmin, requireAuthHook } from '../auth/requireRole.js';
import { assertCsrf } from '../auth/csrf.js';
import { geocodeRateLimit } from '../auth/rateLimit.js';
import { validate } from '../lib/validation.js';
import { fetchWeather, WeatherRequestSchema } from '../services/weatherProxyService.js';

export function registerWeatherRoutes(app: FastifyInstance): void {
  app.post(
    '/api/admin/weather',
    { preHandler: [requireAdmin, assertCsrf] },
    async (request, reply) => {
      const body = validate(WeatherRequestSchema, request.body);
      const data = await fetchWeather(body);
      return reply.status(200).send(data);
    },
  );

  // Signed-in read-only route (logged-out viewers use the scoped routes in public.ts)
  app.get('/api/weather', { preHandler: [requireAuthHook] }, async (request, reply) => {
    const query = request.query as Record<string, string>;
    const lat = parseFloat(query['lat'] ?? '');
    const lon = parseFloat(query['lon'] ?? '');
    const unit = (query['unit'] ?? 'C') as 'C' | 'F';
    if (isNaN(lat) || isNaN(lon)) {
      return reply.status(400).send({ error: 'lat and lon query params required' });
    }
    const parsed = WeatherRequestSchema.safeParse({
      latitude: lat,
      longitude: lon,
      temperatureUnit: unit,
    });
    if (!parsed.success) {
      return reply.status(422).send({ error: parsed.error.flatten() });
    }
    const data = await fetchWeather(parsed.data);
    return reply.status(200).send(data);
  });

  // Signed-in geocoding proxy (Open-Meteo, no API key needed), rate limited per user
  app.get(
    '/api/geocode',
    { preHandler: [requireAuthHook], config: { rateLimit: geocodeRateLimit } },
    async (request, reply) => {
      const query = request.query as Record<string, string>;
      const name = (query['name'] ?? '').trim();
      if (name.length < 2 || name.length > 100) {
        return reply.status(400).send({ error: 'name query param required (2-100 chars)' });
      }
      const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
      url.searchParams.set('name', name);
      url.searchParams.set('count', '5');
      url.searchParams.set('language', 'en');
      url.searchParams.set('format', 'json');
      const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10_000) });
      if (!res.ok) {
        return reply.status(502).send({ error: `Geocoding API responded with ${res.status}` });
      }
      const json = await res.json();
      return reply.status(200).send(json);
    },
  );
}
