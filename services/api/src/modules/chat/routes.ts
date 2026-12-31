import { and, desc, eq, lt, or } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import { Permission } from '@voxora/shared';
import { db } from '../../db/index.js';
import { attachments, channels, messageReactions, messages } from '../../db/schema.js';
import { getWorkspacePermissionMask } from '../workspaces/access.js';
import { hasEffectivePermission } from '../workspaces/rbac.js';
import {
  decodeMessageCursor,
  encodeMessageCursor,
  listMessagesQuerySchema,
  reactionSchema,
  sendMessageSchema,
} from './schemas.js';

const channelParams = z.object({ channelId: z.string().uuid() });
const messageParams = z.object({ channelId: z.string().uuid(), messageId: z.string().uuid() });

export function chatChannelTopic(channelId: string): string {
  return `chat:channel:${channelId}`;
}

export async function registerChatRoutes(
  app: FastifyInstance,
  options: { redis: Redis },
): Promise<void> {
  app.get('/api/channels/:channelId/messages', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = channelParams.safeParse(request.params);
    const query = listMessagesQuerySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return reply.code(400).send({ error: 'Invalid message query' });
    }

    const [channel] = await db
      .select({ id: channels.id, workspaceId: channels.workspaceId })
      .from(channels)
      .where(eq(channels.id, params.data.channelId))
      .limit(1);
    if (!channel) return reply.code(404).send({ error: 'Channel not found' });

    const permissions = await getWorkspacePermissionMask(channel.workspaceId, request.user!.sub, channel.id);
    if (permissions === null) return reply.code(403).send({ error: 'Workspace membership required' });

    let cursorFilter;
    if (query.data.cursor) {
      try {
        const cursor = decodeMessageCursor(query.data.cursor);
        cursorFilter = or(
          lt(messages.createdAt, cursor.createdAt),
          and(eq(messages.createdAt, cursor.createdAt), lt(messages.id, cursor.id)),
        );
      } catch {
        return reply.code(400).send({ error: 'Invalid cursor' });
      }
    }

    const whereClause = cursorFilter
      ? and(eq(messages.channelId, channel.id), cursorFilter)
      : eq(messages.channelId, channel.id);

    const rows = await db
      .select({
        id: messages.id,
        channelId: messages.channelId,
        authorId: messages.authorId,
        replyToId: messages.replyToId,
        content: messages.content,
        createdAt: messages.createdAt,
        editedAt: messages.editedAt,
      })
      .from(messages)
      .where(whereClause)
      .orderBy(desc(messages.createdAt), desc(messages.id))
      .limit(query.data.limit + 1);

    const hasMore = rows.length > query.data.limit;
    const items = hasMore ? rows.slice(0, query.data.limit) : rows;
    const last = items.at(-1);
    const nextCursor = hasMore && last
      ? encodeMessageCursor({ id: last.id, createdAt: last.createdAt })
      : null;

    return { items, nextCursor };
  });

  app.post('/api/channels/:channelId/messages', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = channelParams.safeParse(request.params);
    const parsed = sendMessageSchema.safeParse(request.body);
    if (!params.success || !parsed.success) {
      return reply.code(400).send({ error: 'Invalid message payload' });
    }

    const [channel] = await db
      .select({ id: channels.id, workspaceId: channels.workspaceId })
      .from(channels)
      .where(eq(channels.id, params.data.channelId))
      .limit(1);
    if (!channel) return reply.code(404).send({ error: 'Channel not found' });

    const permissions = await getWorkspacePermissionMask(channel.workspaceId, request.user!.sub, channel.id);
    if (permissions === null || !hasEffectivePermission(permissions, Permission.SEND_MESSAGES)) {
      return reply.code(403).send({ error: 'Send message permission required' });
    }

    if (parsed.data.attachments && parsed.data.attachments.length > 0) {
      if (!hasEffectivePermission(permissions, Permission.ATTACH_FILES)) {
        return reply.code(403).send({ error: 'Attachment permission required' });
      }
      const expectedPrefix = `workspaces/${channel.workspaceId}/channels/${channel.id}/`;
      if (parsed.data.attachments.some((key) => !key.startsWith(expectedPrefix))) {
        return reply.code(400).send({ error: 'Invalid attachment object key' });
      }
    }

    const created = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(messages)
        .values({
          channelId: channel.id,
          authorId: request.user!.sub,
          replyToId: parsed.data.replyToId ?? null,
          content: parsed.data.content,
        })
        .returning();

      if (inserted && parsed.data.attachments && parsed.data.attachments.length > 0) {
        await tx.insert(attachments).values(
          parsed.data.attachments.map((objectKey) => ({
            messageId: inserted.id,
            objectKey,
            contentType: 'application/octet-stream',
            sizeBytes: 0,
          })),
        );
      }

      return inserted!;
    });

    await options.redis.publish(
      chatChannelTopic(channel.id),
      JSON.stringify({ type: 'messageCreated', payload: created }),
    );

    return reply.code(201).send(created);
  });

  app.post('/api/channels/:channelId/messages/:messageId/reactions', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = messageParams.safeParse(request.params);
    const parsed = reactionSchema.safeParse(request.body);
    if (!params.success || !parsed.success) {
      return reply.code(400).send({ error: 'Invalid reaction request' });
    }

    const [channel] = await db
      .select({ id: channels.id, workspaceId: channels.workspaceId })
      .from(channels)
      .where(eq(channels.id, params.data.channelId))
      .limit(1);
    if (!channel) return reply.code(404).send({ error: 'Channel not found' });

    const permissions = await getWorkspacePermissionMask(channel.workspaceId, request.user!.sub, channel.id);
    if (permissions === null || !hasEffectivePermission(permissions, Permission.SEND_MESSAGES)) {
      return reply.code(403).send({ error: 'Permission required' });
    }

    const [existing] = await db
      .select()
      .from(messageReactions)
      .where(
        and(
          eq(messageReactions.messageId, params.data.messageId),
          eq(messageReactions.userId, request.user!.sub),
          eq(messageReactions.emoji, parsed.data.emoji),
        ),
      )
      .limit(1);

    if (existing) {
      await db
        .delete(messageReactions)
        .where(
          and(
            eq(messageReactions.messageId, params.data.messageId),
            eq(messageReactions.userId, request.user!.sub),
            eq(messageReactions.emoji, parsed.data.emoji),
          ),
        );
      await options.redis.publish(
        chatChannelTopic(channel.id),
        JSON.stringify({
          type: 'reactionRemoved',
          payload: { messageId: params.data.messageId, userId: request.user!.sub, emoji: parsed.data.emoji },
        }),
      );
      return { added: false };
    }

    await db.insert(messageReactions).values({
      messageId: params.data.messageId,
      userId: request.user!.sub,
      emoji: parsed.data.emoji,
    });
    await options.redis.publish(
      chatChannelTopic(channel.id),
      JSON.stringify({
        type: 'reactionAdded',
        payload: { messageId: params.data.messageId, userId: request.user!.sub, emoji: parsed.data.emoji },
      }),
    );
    return reply.code(201).send({ added: true });
  });
}
