import { createHash, randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import type { RoomJoinTokenPayload } from '@voxora/shared';

export function generateInviteToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(24).toString('base64url');
  return { rawToken, tokenHash: hashInviteToken(rawToken) };
}

export function hashInviteToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function isInviteActive(
  invite: { expiresAt: Date | null; revokedAt: Date | null },
  now: Date = new Date(),
): boolean {
  if (invite.revokedAt !== null) return false;
  if (invite.expiresAt !== null && invite.expiresAt.getTime() <= now.getTime()) return false;
  return true;
}

export function canStartServerEgress(e2eeEnabled: boolean): boolean {
  return !e2eeEnabled;
}

export async function signRoomJoinToken(
  payload: Omit<RoomJoinTokenPayload, 'exp'>,
  jwtSecret: string,
  ttlSeconds = 60,
): Promise<string> {
  const secretKey = new TextEncoder().encode(jwtSecret);
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  return new SignJWT({ ...payload, exp })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('voxora-api')
    .setAudience('voxora-media')
    .setExpirationTime(exp)
    .sign(secretKey);
}
