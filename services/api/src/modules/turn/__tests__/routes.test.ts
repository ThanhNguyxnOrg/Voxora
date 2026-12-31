import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { signAccessToken } from '../../auth/accessTokens.js';
import { registerAuthenticate } from '../../../plugins/authenticate.js';
import { registerTurnRoutes } from '../routes.js';

const jwtSecret = 'a-jwt-secret-used-by-this-unit-test-at-least-32';
const turnSecret = 'a-turn-secret-used-by-this-unit-test-at-least-32';

async function createTurnApp() {
  const app = Fastify();
  registerAuthenticate(app, jwtSecret);
  await registerTurnRoutes(app, {
    secret: turnSecret,
    urls: ['turn:turn.example.test:3478?transport=udp'],
  });
  await app.ready();
  return app;
}

describe('TURN credentials route', () => {
  it('requires an authenticated User and returns expiring credentials', async () => {
    const app = await createTurnApp();
    try {
      const denied = await app.inject({ method: 'GET', url: '/api/turn/credentials' });
      expect(denied.statusCode).toBe(401);

      const accessToken = await signAccessToken(
        { id: randomUUID(), email: 'ada@example.test', displayName: 'Ada' },
        jwtSecret,
      );
      const allowed = await app.inject({
        method: 'GET',
        url: '/api/turn/credentials',
        headers: { authorization: `Bearer ${accessToken}` },
      });

      expect(allowed.statusCode).toBe(200);
      expect(allowed.json()).toMatchObject({
        username: expect.stringMatching(/^\d+:[0-9a-f-]{36}$/),
        credential: expect.any(String),
        ttl: 43_200,
        urls: ['turn:turn.example.test:3478?transport=udp'],
      });
    } finally {
      await app.close();
    }
  });
});
