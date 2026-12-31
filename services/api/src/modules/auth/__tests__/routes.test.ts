import { randomUUID } from 'node:crypto';
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { registerAuthenticate } from '../../../plugins/authenticate.js';
import { registerAuthRoutes } from '../routes.js';
import type { AuthUser, AuthUserStore } from '../service.js';
import { AuthService } from '../service.js';
import { RefreshTokenService } from '../refreshTokens.js';
import type { RefreshTokenRecord, RefreshTokenStore } from '../refreshTokens.js';

const jwtSecret = 'a-jwt-secret-used-by-this-unit-test-at-least-32';

class MemoryUsers implements AuthUserStore {
  private readonly rows = new Map<string, AuthUser>();

  async findByEmail(email: string): Promise<AuthUser | null> {
    return [...this.rows.values()].find((user) => user.email === email) ?? null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    return this.rows.get(id) ?? null;
  }

  async create(input: { email: string; displayName: string; passwordHash: string }): Promise<AuthUser> {
    const user = { id: randomUUID(), ...input };
    this.rows.set(user.id, user);
    return user;
  }
}

class MemoryRefreshTokens implements RefreshTokenStore {
  private readonly rows = new Map<string, RefreshTokenRecord>();

  async save(record: RefreshTokenRecord): Promise<void> {
    this.rows.set(record.tokenHash, record);
  }

  async rotate(
    oldTokenHash: string,
    replacement: Omit<RefreshTokenRecord, 'userId'>,
  ): Promise<string | null> {
    const old = this.rows.get(oldTokenHash);
    if (!old || old.expiresAt <= new Date()) return null;
    this.rows.delete(oldTokenHash);
    this.rows.set(replacement.tokenHash, { ...replacement, userId: old.userId });
    return old.userId;
  }

  async revoke(tokenHash: string): Promise<void> {
    this.rows.delete(tokenHash);
  }
}

async function createTestApp() {
  const app = Fastify();
  const service = new AuthService(
    new MemoryUsers(),
    new RefreshTokenService(new MemoryRefreshTokens(), 3_600),
    jwtSecret,
  );
  await app.register(cookie);
  registerAuthenticate(app, jwtSecret);
  await registerAuthRoutes(app, { service, secureCookies: false, refreshTtlSeconds: 3_600 });
  await app.ready();
  return app;
}

describe('authentication routes', () => {
  it('sets the refresh token only in an HttpOnly cookie and returns an access token', async () => {
    const app = await createTestApp();
    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'Ada@Example.test',
          displayName: 'Ada',
          password: 'a-correct-password',
        },
      });
      const body = response.json();

      expect(response.statusCode).toBe(201);
      expect(body.accessToken).toEqual(expect.any(String));
      expect(body.refreshToken).toBeUndefined();
      expect(response.headers['set-cookie']).toContain('HttpOnly');
      expect(response.headers['set-cookie']).toContain('SameSite=Lax');

      const me = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: { authorization: `Bearer ${body.accessToken}` },
      });
      expect(me.statusCode).toBe(200);
      expect(me.json().user.email).toBe('ada@example.test');

      const setCookie = response.headers['set-cookie'];
      const refreshCookie = (Array.isArray(setCookie) ? setCookie[0] : setCookie)?.split(';', 1)[0];
      const rotated = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        headers: { cookie: refreshCookie },
      });
      expect(rotated.statusCode).toBe(200);
      expect(rotated.headers['set-cookie']).toContain('HttpOnly');

      const staleTokenReuse = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        headers: { cookie: refreshCookie },
      });
      expect(staleTokenReuse.statusCode).toBe(401);
    } finally {
      await app.close();
    }
  });

  it('rejects invalid credentials with a generic response', async () => {
    const app = await createTestApp();
    try {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: { email: 'ada@example.test', password: 'not-the-password' },
      });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({ error: 'Invalid email or password' });
    } finally {
      await app.close();
    }
  });
});
