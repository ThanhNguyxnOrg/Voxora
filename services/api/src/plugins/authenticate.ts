import type { FastifyInstance, FastifyReply, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { verifyAccessToken } from '../modules/auth/accessTokens.js';
import { verifyRoomJoinToken } from '../modules/auth/roomJoinTokens.js';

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

    const token = authorization.slice('Bearer '.length);
    try {
      request.user = await verifyAccessToken(token, secret);
    } catch {
      try {
        const roomJoinToken = await verifyRoomJoinToken(token, secret);
        if (roomJoinToken.isGuest) return reply.code(403).send({ error: 'Forbidden' });
      } catch {
        // Invalid or non-Guest room tokens remain unauthorized for the API.
      }
      return reply.code(401).send({ error: 'Unauthorized' });
    }
  });
}
