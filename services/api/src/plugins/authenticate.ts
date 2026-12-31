import type { FastifyInstance, FastifyReply, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { verifyAccessToken } from '../modules/auth/accessTokens.js';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  displayName: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AccessTokenClaims | null;
  }

  interface FastifyInstance {
    authenticate: preHandlerHookHandler;
  }
}

export function registerAuthenticate(app: FastifyInstance, secret: string): void {
  app.decorateRequest('user', null);
  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    const authorization = request.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    try {
      request.user = await verifyAccessToken(authorization.slice('Bearer '.length), secret);
    } catch {
      return reply.code(401).send({ error: 'Unauthorized' });
    }
  });
}
