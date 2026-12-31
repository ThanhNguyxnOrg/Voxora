import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import { extractRoomJoinToken, SIGNALING_PROTOCOL, verifyRoomJoinToken } from '../auth.js';

const secret = 'a-media-jwt-secret-used-by-signaling-tests-32';
const claims = {
  displayName: 'Ada',
  roomId: 'room-123',
  role: 'participant',
  isGuest: false,
  e2eeEnabled: false,
};

async function createToken(expiry = Math.floor(Date.now() / 1_000) + 60): Promise<string> {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setIssuer('voxora-api')
    .setAudience('voxora-media')
    .setSubject('user-123')
    .setExpirationTime(expiry)
    .sign(new TextEncoder().encode(secret));
}

describe('signaling handshake authentication', () => {
  it('extracts the short-lived token from the authenticated subprotocol', async () => {
    const token = await createToken();
    const request = {
      headers: { 'sec-websocket-protocol': `${SIGNALING_PROTOCOL}, voxora.auth.${token}` },
    } as never;

    expect(extractRoomJoinToken(request)).toBe(token);
    await expect(verifyRoomJoinToken(token, secret)).resolves.toMatchObject({
      sub: 'user-123',
      roomId: 'room-123',
    });
  });

  it('rejects a handshake missing the expected signaling protocol', () => {
    const request = {
      headers: { 'sec-websocket-protocol': 'voxora.auth.some-token' },
    } as never;

    expect(extractRoomJoinToken(request)).toBeNull();
  });

  it('rejects expired, forged, and wrong-key room-join tokens', async () => {
    const expiredToken = await createToken(Math.floor(Date.now() / 1_000) - 1);
    const validToken = await createToken();
    const parts = validToken.split('.');
    const signature = parts[2] ?? '';
    parts[2] = `${signature.startsWith('A') ? 'B' : 'A'}${signature.slice(1)}`;
    const forgedToken = parts.join('.');

    await expect(verifyRoomJoinToken(expiredToken, secret)).rejects.toThrow();
    await expect(verifyRoomJoinToken(forgedToken, secret)).rejects.toThrow();
    await expect(verifyRoomJoinToken(validToken, `${secret}-wrong`)).rejects.toThrow();
  });
});
