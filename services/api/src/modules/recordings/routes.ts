import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { meetings, recordings } from '../../db/schema.js';
import { canStartServerEgress } from '../meetings/service.js';

const meetingParams = z.object({ meetingId: z.string().uuid() });

const createRecordingSchema = z.object({
  objectKey: z.string().min(1).max(512),
  durationSeconds: z.number().int().nonnegative().optional(),
  sizeBytes: z.coerce.bigint().nonnegative().optional(),
}).strict();

export async function registerRecordingRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/meetings/:meetingId/recordings', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = meetingParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid meeting id' });

    const items = await db
      .select({
        id: recordings.id,
        meetingId: recordings.meetingId,
        objectKey: recordings.objectKey,
        durationSeconds: recordings.durationSeconds,
        sizeBytes: recordings.sizeBytes,
        createdAt: recordings.createdAt,
      })
      .from(recordings)
      .where(eq(recordings.meetingId, params.data.meetingId));

    return { items: items.map((r) => ({ ...r, sizeBytes: r.sizeBytes?.toString() ?? null })) };
  });

  app.post('/api/meetings/:meetingId/recordings', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = meetingParams.safeParse(request.params);
    const parsed = createRecordingSchema.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid recording payload' });

    const [meeting] = await db
      .select({ id: meetings.id, hostId: meetings.hostId, e2eeEnabled: meetings.e2eeEnabled })
      .from(meetings)
      .where(eq(meetings.id, params.data.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });
    if (meeting.hostId !== request.user!.sub) return reply.code(403).send({ error: 'Host authority required' });
    if (!canStartServerEgress(meeting.e2eeEnabled)) {
      return reply.code(409).send({ error: 'Recording cannot be started for an E2EE meeting' });
    }

    const [recording] = await db
      .insert(recordings)
      .values({
        meetingId: meeting.id,
        objectKey: parsed.data.objectKey,
        durationSeconds: parsed.data.durationSeconds ?? null,
        sizeBytes: parsed.data.sizeBytes ?? null,
      })
      .returning();

    return reply.code(201).send({
      ...recording,
      sizeBytes: recording!.sizeBytes?.toString() ?? null,
    });
  });
}
