import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { registerAuthenticate } from '../authenticate.js';
import { signRoomJoinToken } from '../../modules/auth/roomJoinTokens.js';

const secret = 'a-jwt-secret-used-by-this-unit-test-at-least-32';

describe('API authentication scopes', () => {
  it('forbids a Guest room-join token from authenticated API routes', async () => {
    const app = Fastify();
    registerAuthenticate(app, secret);
    app.get('/api/workspaces/:workspaceId', { preHandler: [app.authenticate] }, async () => ({ ok: true }));
    await app.ready();

    try {
      const token = await signRoomJoinToken({
        sub: 'guest-123',
        displayName: 'Guest',
        roomId: 'meeting-123',
        role: 'guest',
        isGuest: true,
        e2eeEnabled: false,
      }, secret);
      const response = await app.inject({
        method: 'GET',
        url: '/api/workspaces/workspace-123',
        headers: { authorization: `Bearer ${token}` },
      });

      expect(response.statusCode).toBe(403);
    } finally {
      await app.close();
    }
  });
});
