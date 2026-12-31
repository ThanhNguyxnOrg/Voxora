import { SignJWT, jwtVerify } from 'jose';

const ISSUER = 'voxora-api';
const AUDIENCE = 'voxora-web';

function keyFromSecret(secret: string): Uint8Array {
  const key = new TextEncoder().encode(secret);
  if (key.byteLength < 32) throw new Error('JWT secret must be at least 32 bytes');
  return key;
}

export async function signAccessToken(
  user: { id: string; email: string; displayName: string },
  secret: string,
  ttlSeconds = 900,
): Promise<string> {
  return new SignJWT({ email: user.email, displayName: user.displayName })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(user.id)
    .setExpirationTime(`${ttlSeconds}s`)
    .sign(keyFromSecret(secret));
}

export async function verifyAccessToken(token: string, secret: string): Promise<{
  sub: string;
  email: string;
  displayName: string;
}> {
  const { payload } = await jwtVerify(token, keyFromSecret(secret), {
    algorithms: ['HS256'],
    issuer: ISSUER,
    audience: AUDIENCE,
  });

  if (
    typeof payload.sub !== 'string' ||
    typeof payload.email !== 'string' ||
    typeof payload.displayName !== 'string'
  ) {
    throw new Error('Invalid access token claims');
  }

  return { sub: payload.sub, email: payload.email, displayName: payload.displayName };
}
