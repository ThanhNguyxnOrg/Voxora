import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { meetingInvites, meetings, waitingRoomEntries } from '../../db/schema.js';
import {
  canStartServerEgress,
  generateInviteToken,
  hashInviteToken,
  isInviteActive,
  signRoomJoinToken,
} from './service.js';

const meetingParams = z.object({ meetingId: z.string().uuid() });
const inviteParams = z.object({ token: z.string().min(16).max(128) });
const waitingParams = z.object({ meetingId: z.string().uuid(), entryId: z.string().uuid() });

const createMeetingSchema = z.object({
  title: z.string().trim().min(1).max(160),
  scheduledAt: z.string().datetime().optional(),
  e2eeEnabled: z.boolean().default(false),
  waitingRoomEnabled: z.boolean().default(false),
}).strict();

const createInviteSchema = z.object({
  expiresInSeconds: z.coerce.number().int().min(60).max(2_592_000).optional(),
}).strict();

const guestJoinSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
}).strict();

export async function registerMeetingsRoutes(
  app: FastifyInstance,
  options: { jwtSecret: string },
): Promise<void> {
  app.post('/api/meetings', { preHandler: [app.authenticate] }, async (request, reply) => {
    const parsed = createMeetingSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid meeting request' });

    const [meeting] = await db
      .insert(meetings)
      .values({
        hostId: request.user!.sub,
        title: parsed.data.title,
        status: parsed.data.scheduledAt ? 'scheduled' : 'active',
        scheduledAt: parsed.data.scheduledAt ? new Date(parsed.data.scheduledAt) : null,
        e2eeEnabled: parsed.data.e2eeEnabled,
        waitingRoomEnabled: parsed.data.waitingRoomEnabled,
      })
      .returning();

    return reply.code(201).send(meeting);
  });

  app.get('/api/meetings/:meetingId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = meetingParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid meeting id' });

    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.id, params.data.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });

    return meeting;
  });

  app.post('/api/meetings/:meetingId/join-token', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = meetingParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid meeting id' });

    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.id, params.data.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });

    const isHost = meeting.hostId === request.user!.sub;
    const token = await signRoomJoinToken(
      {
        sub: request.user!.sub,
        displayName: request.user!.email.split('@')[0] || 'Participant',
        roomId: meeting.id,
        role: isHost ? 'host' : 'participant',
        isGuest: false,
        e2eeEnabled: meeting.e2eeEnabled,
      },
      options.jwtSecret,
    );

    return {
      roomId: meeting.id,
      token,
      role: isHost ? 'host' : 'participant',
      e2eeEnabled: meeting.e2eeEnabled,
      canRecord: canStartServerEgress(meeting.e2eeEnabled),
      canBroadcast: canStartServerEgress(meeting.e2eeEnabled),
    };
  });

  app.post('/api/meetings/:meetingId/invites', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = meetingParams.safeParse(request.params);
    const parsed = createInviteSchema.safeParse(request.body ?? {});
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid invite request' });

    const [meeting] = await db
      .select({ id: meetings.id, hostId: meetings.hostId })
      .from(meetings)
      .where(eq(meetings.id, params.data.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });
    if (meeting.hostId !== request.user!.sub) return reply.code(403).send({ error: 'Host authority required' });

    const { rawToken, tokenHash } = generateInviteToken();
    const expiresAt = parsed.data.expiresInSeconds
      ? new Date(Date.now() + parsed.data.expiresInSeconds * 1000)
      : null;

    const [invite] = await db
      .insert(meetingInvites)
      .values({ meetingId: meeting.id, tokenHash, expiresAt })
      .returning({ id: meetingInvites.id, meetingId: meetingInvites.meetingId, expiresAt: meetingInvites.expiresAt });

    return reply.code(201).send({ ...invite, token: rawToken });
  });

  app.post('/api/meetings/invites/:token/join', async (request, reply) => {
    const params = inviteParams.safeParse(request.params);
    const parsed = guestJoinSchema.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid guest join request' });

    const tokenHash = hashInviteToken(params.data.token);
    const [invite] = await db
      .select({
        id: meetingInvites.id,
        meetingId: meetingInvites.meetingId,
        expiresAt: meetingInvites.expiresAt,
        revokedAt: meetingInvites.revokedAt,
      })
      .from(meetingInvites)
      .where(eq(meetingInvites.tokenHash, tokenHash))
      .limit(1);

    if (!invite || !isInviteActive(invite)) {
      return reply.code(404).send({ error: 'Invite is invalid, expired, or revoked' });
    }

    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.id, invite.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });

    const guestId = `guest:${generateInviteToken().tokenHash.slice(0, 24)}`;

    if (meeting.waitingRoomEnabled) {
      const [entry] = await db
        .insert(waitingRoomEntries)
        .values({
          meetingId: meeting.id,
          guestTokenId: guestId,
          displayName: parsed.data.displayName,
        })
        .returning();
      return reply.code(202).send({
        status: 'waiting',
        meetingId: meeting.id,
        entryId: entry!.id,
      });
    }

    const token = await signRoomJoinToken(
      {
        sub: guestId,
        displayName: parsed.data.displayName,
        roomId: meeting.id,
        role: 'guest',
        isGuest: true,
        e2eeEnabled: meeting.e2eeEnabled,
      },
      options.jwtSecret,
    );

    return {
      status: 'admitted',
      roomId: meeting.id,
      token,
      e2eeEnabled: meeting.e2eeEnabled,
    };
  });

  app.get('/api/meetings/:meetingId/waiting-room', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = meetingParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid meeting id' });

    const [meeting] = await db
      .select({ id: meetings.id, hostId: meetings.hostId })
      .from(meetings)
      .where(eq(meetings.id, params.data.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });
    if (meeting.hostId !== request.user!.sub) return reply.code(403).send({ error: 'Host authority required' });

    const entries = await db
      .select()
      .from(waitingRoomEntries)
      .where(eq(waitingRoomEntries.meetingId, meeting.id));

    return { items: entries };
  });

  app.post('/api/meetings/:meetingId/waiting-room/:entryId/admit', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = waitingParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid waiting room request' });

    const [meeting] = await db
      .select()
      .from(meetings)
      .where(eq(meetings.id, params.data.meetingId))
      .limit(1);
    if (!meeting) return reply.code(404).send({ error: 'Meeting not found' });
    if (meeting.hostId !== request.user!.sub) return reply.code(403).send({ error: 'Host authority required' });

    const [removed] = await db
      .delete(waitingRoomEntries)
      .where(
        and(
          eq(waitingRoomEntries.id, params.data.entryId),
          eq(waitingRoomEntries.meetingId, meeting.id),
        ),
      )
      .returning();
    if (!removed) return reply.code(404).send({ error: 'Waiting room entry not found' });

    const token = await signRoomJoinToken(
      {
        sub: removed.guestTokenId,
        displayName: removed.displayName,
        roomId: meeting.id,
        role: 'guest',
        isGuest: true,
        e2eeEnabled: meeting.e2eeEnabled,
      },
      options.jwtSecret,
    );

    return { status: 'admitted', roomId: meeting.id, token, displayName: removed.displayName };
  });
}
