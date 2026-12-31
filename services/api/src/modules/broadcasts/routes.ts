import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { broadcasts } from '../../db/schema.js';
import { canStartServerEgress } from '../meetings/service.js';

const slugParams = z.object({ slug: z.string().min(2).max(120) });
const idParams = z.object({ id: z.string().uuid() });

const createBroadcastSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(1).max(160),
  e2eeEnabled: z.boolean().default(false),
}).strict();

export async function registerBroadcastRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/broadcasts/:slug', async (request, reply) => {
    const params = slugParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid broadcast slug' });

    const [broadcast] = await db
      .select({
        id: broadcasts.id,
        slug: broadcasts.slug,
        title: broadcasts.title,
        status: broadcasts.status,
        startedAt: broadcasts.startedAt,
        endedAt: broadcasts.endedAt,
      })
      .from(broadcasts)
      .where(eq(broadcasts.slug, params.data.slug))
      .limit(1);
    if (!broadcast) return reply.code(404).send({ error: 'Broadcast not found' });

    return broadcast;
  });

  app.post('/api/broadcasts', { preHandler: [app.authenticate] }, async (request, reply) => {
    const parsed = createBroadcastSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid broadcast request' });

    if (!canStartServerEgress(parsed.data.e2eeEnabled)) {
      return reply.code(409).send({ error: 'Broadcast cannot be started for an E2EE session' });
    }

    const [broadcast] = await db
      .insert(broadcasts)
      .values({
        hostId: request.user!.sub,
        slug: parsed.data.slug,
        title: parsed.data.title,
        status: 'scheduled',
        e2eeEnabled: false,
      })
      .returning();

    return reply.code(201).send(broadcast);
  });

  app.post('/api/broadcasts/:id/start', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = idParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid broadcast id' });

    const [existing] = await db
      .select()
      .from(broadcasts)
      .where(eq(broadcasts.id, params.data.id))
      .limit(1);
    if (!existing) return reply.code(404).send({ error: 'Broadcast not found' });
    if (existing.hostId !== request.user!.sub) return reply.code(403).send({ error: 'Host authority required' });
    if (!canStartServerEgress(existing.e2eeEnabled)) {
      return reply.code(409).send({ error: 'Broadcast cannot be started for an E2EE session' });
    }

    const [updated] = await db
      .update(broadcasts)
      .set({ status: 'live', startedAt: new Date() })
      .where(eq(broadcasts.id, existing.id))
      .returning();

    return updated;
  });

  app.post('/api/broadcasts/:id/stop', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = idParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid broadcast id' });

    const [existing] = await db
      .select()
      .from(broadcasts)
      .where(eq(broadcasts.id, params.data.id))
      .limit(1);
    if (!existing) return reply.code(404).send({ error: 'Broadcast not found' });
    if (existing.hostId !== request.user!.sub) return reply.code(403).send({ error: 'Host authority required' });

    const [updated] = await db
      .update(broadcasts)
      .set({ status: 'ended', endedAt: new Date() })
      .where(eq(broadcasts.id, existing.id))
      .returning();

    return updated;
  });
}
