import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AuthService } from './service.js';

const credentialsSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(128),
}).strict();

const registerSchema = credentialsSchema.extend({
  displayName: z.string().trim().min(1).max(80),
}).strict();

export async function registerAuthRoutes(
  app: FastifyInstance,
  options: { service: AuthService; secureCookies: boolean; refreshTtlSeconds: number },
): Promise<void> {
  const cookieOptions = {
    httpOnly: true,
    secure: options.secureCookies,
    sameSite: 'lax' as const,
    path: '/api/auth',
    maxAge: options.refreshTtlSeconds,
  };

  app.post('/api/auth/register', { config: { rateLimit: { max: 5, timeWindow: 900_000 } } }, async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid registration details' });

    const session = await options.service.register(parsed.data);
    if (!session) return reply.code(409).send({ error: 'Unable to create account with those details' });

    reply.setCookie('voxora_refresh', session.refreshToken, cookieOptions);
    return reply.code(201).send({ accessToken: session.accessToken, user: session.user });
  });

  app.post('/api/auth/login', { config: { rateLimit: { max: 10, timeWindow: 900_000 } } }, async (request, reply) => {
    const parsed = credentialsSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid email or password' });

    const session = await options.service.login(parsed.data.email, parsed.data.password);
    if (!session) return reply.code(401).send({ error: 'Invalid email or password' });

    reply.setCookie('voxora_refresh', session.refreshToken, cookieOptions);
    return { accessToken: session.accessToken, user: session.user };
  });

  app.post('/api/auth/refresh', { config: { rateLimit: { max: 20, timeWindow: 900_000 } } }, async (request, reply) => {
    const token = request.cookies.voxora_refresh;
    if (!token) return reply.code(401).send({ error: 'Unauthorized' });

    const session = await options.service.refresh(token);
    if (!session) {
      reply.clearCookie('voxora_refresh', { path: '/api/auth' });
      return reply.code(401).send({ error: 'Unauthorized' });
    }

    reply.setCookie('voxora_refresh', session.refreshToken, cookieOptions);
    return { accessToken: session.accessToken, user: session.user };
  });

  app.post('/api/auth/logout', { config: { rateLimit: { max: 20, timeWindow: 900_000 } } }, async (request, reply) => {
    const token = request.cookies.voxora_refresh;
    if (token) await options.service.logout(token);
    reply.clearCookie('voxora_refresh', { path: '/api/auth' });
    return reply.code(204).send();
  });

  app.get('/api/auth/me', { preHandler: [app.authenticate] }, async (request, reply) => {
    const user = request.user;
    if (!user) return reply.code(401).send({ error: 'Unauthorized' });
    return { user: { id: user.sub, email: user.email, displayName: user.displayName } };
  });
}
