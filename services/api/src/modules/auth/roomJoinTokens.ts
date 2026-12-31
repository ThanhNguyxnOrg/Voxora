import { RoomJoinTokenPayloadSchema } from '@voxora/shared';
import type { RoomJoinTokenPayload } from '@voxora/shared';
import { SignJWT, jwtVerify } from 'jose';

const ISSUER = 'voxora-api';
const AUDIENCE = 'voxora-media';
const TOKEN_TTL_SECONDS = 60;

function secretKey(secret: string): Uint8Array {
  const key = new TextEncoder().encode(secret);
  if (key.byteLength < 32) throw new Error('JWT secret must be at least 32 bytes');
  return key;
}

export async function signRoomJoinToken(
  payload: Omit<RoomJoinTokenPayload, 'exp'>,
  secret: string,
): Promise<string> {
  const exp = Math.floor(Date.now() / 1_000) + TOKEN_TTL_SECONDS;
  const claims = RoomJoinTokenPayloadSchema.parse({ ...payload, exp });
  const { sub, ...customClaims } = claims;

  return new SignJWT(customClaims)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(sub)
    .setExpirationTime(exp)
    .sign(secretKey(secret));
}

export async function verifyRoomJoinToken(token: string, secret: string): Promise<RoomJoinTokenPayload> {
  const { payload } = await jwtVerify(token, secretKey(secret), {
    algorithms: ['HS256'],
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  return RoomJoinTokenPayloadSchema.parse({
    sub: payload.sub,
    displayName: payload.displayName,
    roomId: payload.roomId,
    role: payload.role,
    isGuest: payload.isGuest,
    e2eeEnabled: payload.e2eeEnabled,
    exp: payload.exp,
  });
}
