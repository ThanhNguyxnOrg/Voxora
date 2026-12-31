import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import websocket from '@fastify/websocket';
import Fastify from 'fastify';
import type { Redis } from 'ioredis';
import { collectDefaultMetrics, Registry } from '@prometheus-io/client';
import { AuthService } from './modules/auth/service.js';
import { registerAuthRoutes } from './modules/auth/routes.js';
import { registerTurnRoutes } from './modules/turn/routes.js';
import { registerWorkspaceRoutes } from './modules/workspaces/routes.js';
import { registerChannelRoutes } from './modules/channels/routes.js';
import { registerChatRoutes } from './modules/chat/routes.js';
import { registerChatWebSocket } from './modules/chat/ws.js';
import { registerUploadRoutes } from './modules/uploads/routes.js';
import { signUploadPost } from './modules/uploads/s3Storage.js';
import { registerMeetingsRoutes } from './modules/meetings/routes.js';
import { registerBroadcastRoutes } from './modules/broadcasts/routes.js';
import { registerRecordingRoutes } from './modules/recordings/routes.js';
import { registerAuthenticate } from './plugins/authenticate.js';

export interface AppOptions {
  authService: AuthService;
  jwtSecret: string;
  turnSecret: string;
  turnUrls: string[];
  refreshTtlSeconds: number;
  webOrigin: string;
  readyCheck?: () => Promise<void>;
  redis: Redis;
  secureCookies: boolean;
  logger?: boolean;
}

export async function buildApp(options: AppOptions) {
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 1_048_576,
    trustProxy: false,
  });
  const metrics = new Registry();
  collectDefaultMetrics({ register: metrics });

  await app.register(helmet);
  await app.register(cors, { origin: options.webOrigin, credentials: true });
  await app.register(cookie);
  await app.register(rateLimit, {
    global: false,
    redis: options.redis,
    max: 120,
    timeWindow: 60_000,
    skipOnError: false,
  });
  await app.register(websocket);
  registerAuthenticate(app, options.jwtSecret);

  app.get('/health', async (_request, reply) => {
    try {
      await options.readyCheck?.();
      return { status: 'ok' };
    } catch {
      return reply.code(503).send({ status: 'unavailable' });
    }
  });
  app.get('/metrics', async (_request, reply) => {
    reply.type(metrics.contentType);
    return metrics.metrics();
  });

  await app.register(async (routes) => {
    await registerAuthRoutes(routes, {
      service: options.authService,
      secureCookies: options.secureCookies,
      refreshTtlSeconds: options.refreshTtlSeconds,
    });
    await registerTurnRoutes(routes, {
      secret: options.turnSecret,
      urls: options.turnUrls,
    });
    await registerWorkspaceRoutes(routes);
    await registerChannelRoutes(routes);
    await registerChatRoutes(routes, { redis: options.redis });
    await registerChatWebSocket(routes, { redis: options.redis });
    await registerUploadRoutes(routes, { signPost: signUploadPost });
    await registerMeetingsRoutes(routes, { jwtSecret: options.jwtSecret });
    await registerBroadcastRoutes(routes);
    await registerRecordingRoutes(routes);
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, 'Request failed');
    const candidateStatus =
      typeof error === 'object' && error !== null && 'statusCode' in error &&
      typeof error.statusCode === 'number'
        ? error.statusCode
        : undefined;
    const statusCode = candidateStatus && candidateStatus >= 400 && candidateStatus < 500
      ? candidateStatus
      : 500;
    const message = statusCode === 429 ? 'Too many requests' : 'Internal server error';
    return reply.code(statusCode).send({ error: message });
  });

  return app;
}
