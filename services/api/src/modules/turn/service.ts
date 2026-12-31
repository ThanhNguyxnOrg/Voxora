import { createHmac } from 'node:crypto';

const MAX_TTL_SECONDS = 12 * 60 * 60;
const DEFAULT_TURN_URLS = ['turn:localhost:3478?transport=udp'];

export interface TurnCredentials {
  username: string;
  credential: string;
  ttl: number;
  urls: string[];
}

export function generateTurnCredentials(
  userId: string,
  secret: string,
  ttlSeconds: number,
  urls: string[] = DEFAULT_TURN_URLS,
): TurnCredentials {
  if (!userId.trim()) throw new Error('userId is required');
  if (Buffer.byteLength(secret, 'utf8') < 32) throw new Error('TURN secret must be at least 32 bytes');
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 1 || ttlSeconds > MAX_TTL_SECONDS) {
    throw new Error(`TURN credential lifetime must be between 1 and ${MAX_TTL_SECONDS} seconds`);
  }
  if (urls.length === 0 || urls.some((url) => !url.startsWith('turn:') && !url.startsWith('turns:'))) {
    throw new Error('At least one valid TURN URL is required');
  }

  const username = `${Math.floor(Date.now() / 1_000) + ttlSeconds}:${userId}`;
  // Use a strong MAC algorithm; ensure TURN server configuration expects SHA-256 credentials.
  const credential = createHmac('sha256', secret).update(username).digest('base64');

  return { username, credential, ttl: ttlSeconds, urls: [...urls] };
}
