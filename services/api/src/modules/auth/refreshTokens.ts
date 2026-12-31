import { createHash, randomBytes } from 'node:crypto';

export interface RefreshTokenRecord {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface RefreshTokenStore {
  save(record: RefreshTokenRecord): Promise<void>;
  /** Must consume oldTokenHash and insert the replacement atomically. */
  rotate(oldTokenHash: string, replacement: Omit<RefreshTokenRecord, 'userId'>): Promise<string | null>;
  revoke(tokenHash: string): Promise<void>;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export class RefreshTokenService {
  constructor(
    private readonly store: RefreshTokenStore,
    private readonly ttlSeconds: number,
  ) {
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds < 1) {
      throw new Error('Refresh token lifetime must be a positive number of seconds');
    }
  }

  async issue(userId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.store.save({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + this.ttlSeconds * 1_000),
    });
    return token;
  }

  async rotate(token: string): Promise<{ token: string; userId: string } | null> {
    if (!token) return null;

    const replacement = randomBytes(32).toString('base64url');
    const userId = await this.store.rotate(hashToken(token), {
      tokenHash: hashToken(replacement),
      expiresAt: new Date(Date.now() + this.ttlSeconds * 1_000),
    });

    return userId === null ? null : { token: replacement, userId };
  }

  async revoke(token: string): Promise<void> {
    if (token) await this.store.revoke(hashToken(token));
  }
}
