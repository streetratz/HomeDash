/**
 * 069 (#42): UniFi connections pin the controller certificate on first use,
 * fail closed when it changes, and let an admin re-trust it.
 *
 * A local HTTPS server stands in for the controller. Throwaway self-signed
 * certificates are generated per run, so no key material lives in the repo.
 */

import { execFileSync } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { Test } from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  csrfHeader,
  extractCookies,
  extractCsrfToken,
  type TestApp,
} from '../helpers/http.js';
import { createStandardUser } from './dockerFixtures.js';
import { CERTIFICATE_CHANGED_MESSAGE } from '../../src/services/unifi-service.js';

interface Pem {
  key: string;
  cert: string;
  fingerprint: string;
}

function selfSigned(dir: string, name: string): Pem {
  const key = path.join(dir, `${name}.key`);
  const cert = path.join(dir, `${name}.crt`);
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      key,
      '-out',
      cert,
      '-days',
      '1',
      '-subj',
      `/CN=${name}`,
    ],
    { stdio: 'ignore' },
  );
  const pem = { key: fs.readFileSync(key, 'utf8'), cert: fs.readFileSync(cert, 'utf8') };
  return { ...pem, fingerprint: new X509Certificate(pem.cert).fingerprint256 };
}

describe('UniFi certificate pinning', () => {
  let testApp: TestApp;
  let cookie: string;
  let csrf: string;
  let widgetId: string;
  let controller: https.Server;
  let baseUrl: string;
  let certA: Pem;
  let certB: Pem;
  let tmp: string;

  const admin = (req: Test) => req.set('Cookie', cookie).set(csrfHeader(csrf));
  const getConfig = async () =>
    (await testApp.request.get(`/api/unifi/config/${widgetId}`).set('Cookie', cookie)).body as {
      baseUrl: string;
      certificateFingerprint: string | null;
    };
  const credentials = () => ({ baseUrl, username: 'u', password: 'p' });

  beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hd-unifi-'));
    certA = selfSigned(tmp, 'controller-a');
    certB = selfSigned(tmp, 'controller-b');

    controller = https.createServer({ key: certA.key, cert: certA.cert }, (req, res) => {
      if (req.url === '/api/auth/login') {
        res.setHeader('Set-Cookie', 'TOKEN=abc; Path=/');
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ data: [] }));
    });
    await new Promise<void>((resolve) => controller.listen(0, '127.0.0.1', resolve));
    baseUrl = `https://127.0.0.1:${(controller.address() as AddressInfo).port}`;

    testApp = await createTestApp();
    await testApp.request
      .post('/api/first-run/admin')
      .send({ username: 'admin', displayName: 'Admin', password: 'supersecurepass1' });
    const login = await testApp.request
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'supersecurepass1' });
    cookie = extractCookies(login.headers);
    csrf = extractCsrfToken(login.body as Record<string, unknown>);

    const dashboardId = (
      await admin(testApp.request.post('/api/admin/dashboards')).send({ name: 'U' })
    ).body.id;
    const placeholderId = (
      await admin(testApp.request.post(`/api/admin/dashboards/${dashboardId}/placeholders`)).send({
        x: 0,
        y: 0,
        w: 4,
        h: 3,
      })
    ).body.id;
    widgetId = (
      await admin(testApp.request.post(`/api/admin/placeholders/${placeholderId}/widgets`)).send({
        type: 'unifi',
      })
    ).body.id;
    const saved = await admin(testApp.request.put(`/api/unifi/config/${widgetId}`)).send(
      credentials(),
    );
    expect(saved.status).toBe(200);
  });

  afterAll(async () => {
    await testApp.close();
    controller.closeAllConnections();
    await new Promise<void>((resolve) => controller.close(() => resolve()));
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('pins the controller certificate on the first successful login', async () => {
    expect((await getConfig()).certificateFingerprint).toBeNull();
    const stats = await testApp.request.get(`/api/unifi/stats/${widgetId}`).set('Cookie', cookie);
    expect(stats.status).toBe(200);
    expect((await getConfig()).certificateFingerprint).toBe(certA.fingerprint);
  });

  it('fails closed with a clear message when the certificate changes', async () => {
    controller.setSecureContext({ key: certB.key, cert: certB.cert });
    controller.closeAllConnections();

    const stats = await testApp.request.get(`/api/unifi/stats/${widgetId}`).set('Cookie', cookie);
    expect(stats.status).toBe(502);
    expect(stats.body.error).toBe(CERTIFICATE_CHANGED_MESSAGE);

    const test = await admin(testApp.request.post(`/api/unifi/config/${widgetId}/test`)).send(
      credentials(),
    );
    expect(test.body).toMatchObject({ success: false, message: CERTIFICATE_CHANGED_MESSAGE });
    expect((await getConfig()).certificateFingerprint).toBe(certA.fingerprint);
  });

  it('lets only an admin re-trust, after which the new certificate is pinned', async () => {
    const viewer = await createStandardUser(testApp, { cookie, csrfToken: csrf }, 'viewer');
    const denied = await testApp.request
      .post(`/api/unifi/config/${widgetId}/trust-reset`)
      .set('Cookie', viewer.cookie)
      .set(csrfHeader(viewer.csrfToken));
    expect(denied.status).toBe(403);

    const reset = await admin(
      testApp.request.post(`/api/unifi/config/${widgetId}/trust-reset`),
    ).send();
    expect(reset.status).toBe(200);
    expect(reset.body.certificateFingerprint).toBeNull();

    const stats = await testApp.request.get(`/api/unifi/stats/${widgetId}`).set('Cookie', cookie);
    expect(stats.status).toBe(200);
    expect((await getConfig()).certificateFingerprint).toBe(certB.fingerprint);
  });

  it('keeps the pin when credentials change and clears it when the URL changes', async () => {
    await admin(testApp.request.put(`/api/unifi/config/${widgetId}`)).send({
      ...credentials(),
      password: 'p2',
    });
    expect((await getConfig()).certificateFingerprint).toBe(certB.fingerprint);

    const moved = baseUrl.replace('127.0.0.1', 'localhost');
    await admin(testApp.request.put(`/api/unifi/config/${widgetId}`)).send({
      ...credentials(),
      baseUrl: moved,
    });
    expect((await getConfig()).certificateFingerprint).toBeNull();
  });
});
