import { describe, expect, it } from 'vitest';
import { jwtVerify } from 'jose';
import { RoomJoinTokenPayloadSchema } from '@voxora/shared';
import {
  canStartServerEgress,
  generateInviteToken,
  hashInviteToken,
  isInviteActive,
  signRoomJoinToken,
} from '../service.js';

describe('meetings service', () => {
  it('generates and hashes opaque invite tokens', () => {
    const first = generateInviteToken();
    const second = generateInviteToken();

    expect(first.rawToken).not.toBe(second.rawToken);
    expect(hashInviteToken(first.rawToken)).toBe(first.tokenHash);
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('validates invite expiry and revocation', () => {
    const now = new Date('2026-12-31T12:00:00.000Z');
    expect(isInviteActive({ expiresAt: null, revokedAt: null }, now)).toBe(true);
    expect(isInviteActive({ expiresAt: new Date('2026-12-31T12:05:00.000Z'), revokedAt: null }, now)).toBe(true);
    expect(isInviteActive({ expiresAt: new Date('2026-12-31T11:55:00.000Z'), revokedAt: null }, now)).toBe(false);
    expect(isInviteActive({ expiresAt: null, revokedAt: new Date('2026-12-31T11:00:00.000Z') }, now)).toBe(false);
  });

  it('blocks server egress when E2EE is enabled', () => {
    expect(canStartServerEgress(false)).toBe(true);
    expect(canStartServerEgress(true)).toBe(false);
  });

  it('signs a valid RoomJoinTokenPayload JWT', async () => {
    const secret = 'test-secret-key-that-is-at-least-32-chars-long';
    const token = await signRoomJoinToken(
      {
        sub: 'guest:abc123',
        displayName: 'Alex Guest',
        roomId: '00000000-0000-4000-8000-000000000099',
        role: 'guest',
        isGuest: true,
        e2eeEnabled: true,
      },
      secret,
      60,
    );

    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ['HS256'],
      issuer: 'voxora-api',
      audience: 'voxora-media',
    });
    const parsed = RoomJoinTokenPayloadSchema.safeParse({
      sub: payload.sub,
      displayName: payload.displayName,
      roomId: payload.roomId,
      role: payload.role,
      isGuest: payload.isGuest,
      e2eeEnabled: payload.e2eeEnabled,
      exp: payload.exp,
    });
    expect(parsed.success).toBe(true);
  });
});
