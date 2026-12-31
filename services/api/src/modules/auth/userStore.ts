import { eq } from 'drizzle-orm';
import type { AuthUser, AuthUserStore } from './service.js';
import { db } from '../../db/index.js';
import { users } from '../../db/schema.js';

function toAuthUser(row: typeof users.$inferSelect): AuthUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    passwordHash: row.passwordHash,
  };
}

export class DrizzleAuthUserStore implements AuthUserStore {
  async findByEmail(email: string): Promise<AuthUser | null> {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return user ? toAuthUser(user) : null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user ? toAuthUser(user) : null;
  }

  async create(input: { email: string; displayName: string; passwordHash: string }): Promise<AuthUser> {
    const [user] = await db.insert(users).values(input).returning();
    if (!user) throw new Error('User insert did not return a row');
    return toAuthUser(user);
  }
}
