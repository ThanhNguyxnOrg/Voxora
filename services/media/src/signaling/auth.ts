import type { IncomingMessage } from 'node:http';
import { RoomJoinTokenPayloadSchema } from '@voxora/shared';
import type { RoomJoinTokenPayload } from '@voxora/shared';
import { jwtVerify } from 'jose';

export const SIGNALING_PROTOCOL = 'voxora.v1';
const TOKEN_PROTOCOL_PREFIX = 'voxora.auth.';
const ISSUER = 'voxora-api';
const AUDIENCE = 'voxora-media';
const MAX_TOKEN_LENGTH = 4_096;

export function extractRoomJoinToken(request: IncomingMessage): string | null {
  const header = request.headers['sec-websocket-protocol'];
  const values = Array.isArray(header) ? header : header ? [header] : [];
  const protocols: string[] = values.flatMap((value: string) =>
    value.split(',').map((protocol: string) => protocol.trim()));
  const tokenProtocols = protocols.filter((protocol) => protocol.startsWith(TOKEN_PROTOCOL_PREFIX));

  if (!protocols.includes(SIGNALING_PROTOCOL) || tokenProtocols.length !== 1) return null;
  const token = tokenProtocols[0]?.slice(TOKEN_PROTOCOL_PREFIX.length);
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  return token;
}

export async function verifyRoomJoinToken(token: string, secret: string): Promise<RoomJoinTokenPayload> {
  const secretKey = new TextEncoder().encode(secret);
  if (secretKey.byteLength < 32) throw new Error('JWT secret must be at least 32 bytes');

  const { payload } = await jwtVerify(token, secretKey, {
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
