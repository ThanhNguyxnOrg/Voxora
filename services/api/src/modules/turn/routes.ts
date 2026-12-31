import type { FastifyInstance } from 'fastify';
import { generateTurnCredentials } from './service.js';

export async function registerTurnRoutes(
  app: FastifyInstance,
  options: { secret: string; urls: string[]; ttlSeconds?: number },
): Promise<void> {
  app.get('/api/turn/credentials', { preHandler: [app.authenticate] }, async (request, reply) => {
    const user = request.user;
    if (!user) return reply.code(401).send({ error: 'Unauthorized' });
    return generateTurnCredentials(
      user.sub,
      options.secret,
      options.ttlSeconds ?? 43_200,
      options.urls,
    );
  });
}
