import { and, eq, gt, isNull } from 'drizzle-orm';
import { refreshTokens } from './schema.js';
import type { RefreshTokenRecord, RefreshTokenStore } from '../modules/auth/refreshTokens.js';
import { db } from './index.js';

export class DrizzleRefreshTokenStore implements RefreshTokenStore {
  async save(record: RefreshTokenRecord): Promise<void> {
    await db.insert(refreshTokens).values(record);
  }

  async rotate(
    oldTokenHash: string,
    replacement: Omit<RefreshTokenRecord, 'userId'>,
  ): Promise<string | null> {
    return db.transaction(async (tx) => {
      const [oldToken] = await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(refreshTokens.tokenHash, oldTokenHash),
            isNull(refreshTokens.revokedAt),
            gt(refreshTokens.expiresAt, new Date()),
          ),
        )
        .returning({ userId: refreshTokens.userId });

      if (!oldToken) return null;

      await tx.insert(refreshTokens).values({ ...replacement, userId: oldToken.userId });
      return oldToken.userId;
    });
  }

  async revoke(tokenHash: string): Promise<void> {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)));
  }
}
