import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../password.js';
import { RefreshTokenService } from '../refreshTokens.js';
import { signRoomJoinToken, verifyRoomJoinToken } from '../roomJoinTokens.js';

describe('password hashing', () => {
  it('stores an Argon2id hash and verifies only the matching password', async () => {
    const passwordHash = await hashPassword('correct horse battery staple');

    expect(passwordHash).toMatch(/^\$argon2id\$/);
    await expect(verifyPassword(passwordHash, 'correct horse battery staple')).resolves.toBe(true);
    await expect(verifyPassword(passwordHash, 'wrong password')).resolves.toBe(false);
  });
});

describe('room join tokens', () => {
  it('signs a short-lived token that verifies against the expected claims', async () => {
    const secret = 'a-room-join-secret-at-least-thirty-two-bytes';
    const token = await signRoomJoinToken(
      {
        sub: 'user-123',
        displayName: 'Ada',
        roomId: 'room-456',
        role: 'participant',
        isGuest: false,
        e2eeEnabled: true,
      },
      secret,
    );

    await expect(verifyRoomJoinToken(token, secret)).resolves.toMatchObject({
      sub: 'user-123',
      roomId: 'room-456',
      e2eeEnabled: true,
    });
    await expect(verifyRoomJoinToken(token, 'a-different-secret-at-least-thirty-two-bytes')).rejects.toThrow();
  });
});

describe('refresh token rotation', () => {
  it('replaces a refresh token and rejects its reuse', async () => {
    const records = new Map<string, { userId: string; expiresAt: Date }>();
    const store = {
      async save(record: { userId: string; tokenHash: string; expiresAt: Date }) {
        records.set(record.tokenHash, { userId: record.userId, expiresAt: record.expiresAt });
      },
      async rotate(oldTokenHash: string, replacement: { tokenHash: string; expiresAt: Date }) {
        const existing = records.get(oldTokenHash);
        if (!existing || existing.expiresAt <= new Date()) return null;
        records.delete(oldTokenHash);
        records.set(replacement.tokenHash, {
          userId: existing.userId,
          expiresAt: replacement.expiresAt,
        });
        return existing.userId;
      },
      async revoke(tokenHash: string) {
        records.delete(tokenHash);
      },
    };
    const service = new RefreshTokenService(store, 60);
    const first = await service.issue('user-123');

    const second = await service.rotate(first);
    const reused = await service.rotate(first);

    expect(second).not.toBeNull();
    expect(second?.token).not.toBe(first);
    expect(second?.userId).toBe('user-123');
    expect(reused).toBeNull();
  });
});
