import dotenv from 'dotenv';
import { sql } from 'drizzle-orm';

dotenv.config({ path: '../../.env' });

const [{ env }, { db, closeDatabase }, { DrizzleAuthUserStore }, { DrizzleRefreshTokenStore }, { RefreshTokenService }, { AuthService }, { buildApp }, { Redis }] = await Promise.all([
  import('./env.js'),
  import('./db/index.js'),
  import('./modules/auth/userStore.js'),
  import('./db/refreshTokenStore.js'),
  import('./modules/auth/refreshTokens.js'),
  import('./modules/auth/service.js'),
  import('./app.js'),
  import('ioredis'),
]);

const redis = new Redis(env.REDIS_URL, {
  connectTimeout: 5_000,
  maxRetriesPerRequest: 1,
  lazyConnect: true,
});
await redis.connect();

const authService = new AuthService(
  new DrizzleAuthUserStore(),
  new RefreshTokenService(new DrizzleRefreshTokenStore(), env.REFRESH_TOKEN_TTL_SECONDS),
  env.JWT_SECRET,
  env.ACCESS_TOKEN_TTL_SECONDS,
);

const app = await buildApp({
  authService,
  jwtSecret: env.JWT_SECRET,
  turnSecret: env.TURN_SECRET,
  turnUrls: env.TURN_URLS,
  refreshTtlSeconds: env.REFRESH_TOKEN_TTL_SECONDS,
  webOrigin: env.WEB_ORIGIN,
  readyCheck: async () => {
    await db.execute(sql`select 1`);
    if ((await redis.ping()) !== 'PONG') throw new Error('Redis readiness check failed');
  },
  redis,
  secureCookies: env.NODE_ENV === 'production',
  logger: env.NODE_ENV !== 'test',
});

app.addHook('onClose', async () => {
  await redis.quit();
  await closeDatabase();
});

const shutdown = () => {
  void app.close().catch((error: unknown) => app.log.error(error, 'Graceful shutdown failed'));
};
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

try {
  await app.listen({ host: env.HOST, port: env.PORT });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}
