import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Permission } from '@voxora/shared';
import { db } from '../../db/index.js';
import { channelPermissionOverrides, channels, roles } from '../../db/schema.js';
import { getWorkspacePermissionMask } from '../workspaces/access.js';
import { canGrantPermissions, hasEffectivePermission } from '../workspaces/rbac.js';

const permissionNames = [
  'MANAGE_WORKSPACE',
  'MANAGE_CHANNELS',
  'MANAGE_ROLES',
  'KICK_MEMBERS',
  'SEND_MESSAGES',
  'ATTACH_FILES',
  'CONNECT_VOICE',
  'SPEAK',
  'SHARE_SCREEN',
  'START_BROADCAST',
  'START_RECORDING',
] as const;

const workspaceParams = z.object({ workspaceId: z.string().uuid() });
const channelParams = workspaceParams.extend({ channelId: z.string().uuid() });
const overrideParams = channelParams.extend({ roleId: z.string().uuid() });
const createChannelSchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(['text', 'voice', 'stage']),
  position: z.number().int().min(0).max(10_000).default(0),
}).strict();
const updateChannelSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  position: z.number().int().min(0).max(10_000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
const overrideSchema = z.object({
  allow: z.array(z.enum(permissionNames)).max(permissionNames.length),
  deny: z.array(z.enum(permissionNames)).max(permissionNames.length),
}).strict();

function permissionMask(names: readonly (typeof permissionNames)[number][]): bigint {
  return names.reduce((mask, name) => mask | Permission[name], 0n);
}

async function hasWorkspacePermission(workspaceId: string, userId: string, permission: Permission): Promise<boolean> {
  const mask = await getWorkspacePermissionMask(workspaceId, userId);
  return mask !== null && (mask & permission) === permission;
}

async function isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
  return (await getWorkspacePermissionMask(workspaceId, userId)) !== null;
}

export async function registerChannelRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/workspaces/:workspaceId/channels', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = workspaceParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Workspace id' });
    if (!(await isWorkspaceMember(params.data.workspaceId, request.user!.sub))) {
      return reply.code(403).send({ error: 'Workspace access denied' });
    }
    const result = await db.select({
      id: channels.id,
      workspaceId: channels.workspaceId,
      name: channels.name,
      type: channels.type,
      position: channels.position,
    }).from(channels)
      .where(eq(channels.workspaceId, params.data.workspaceId))
      .orderBy(channels.position, channels.createdAt);
    return { channels: result };
  });

  app.post('/api/workspaces/:workspaceId/channels', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = workspaceParams.safeParse(request.params);
    const parsed = createChannelSchema.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid Channel details' });
    if (!(await hasWorkspacePermission(params.data.workspaceId, request.user!.sub, Permission.MANAGE_CHANNELS))) {
      return reply.code(403).send({ error: 'Channel management permission required' });
    }
    const [channel] = await db.insert(channels).values({
      ...parsed.data,
      workspaceId: params.data.workspaceId,
    }).returning();
    return reply.code(201).send({ channel });
  });

  app.patch('/api/workspaces/:workspaceId/channels/:channelId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = channelParams.safeParse(request.params);
    const parsed = updateChannelSchema.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid Channel update' });
    if (!(await hasWorkspacePermission(params.data.workspaceId, request.user!.sub, Permission.MANAGE_CHANNELS))) {
      return reply.code(403).send({ error: 'Channel management permission required' });
    }
    const [channel] = await db.update(channels).set(parsed.data).where(and(
      eq(channels.id, params.data.channelId),
      eq(channels.workspaceId, params.data.workspaceId),
    )).returning();
    if (!channel) return reply.code(404).send({ error: 'Channel not found' });
    return { channel };
  });

  app.delete('/api/workspaces/:workspaceId/channels/:channelId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = channelParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Channel id' });
    if (!(await hasWorkspacePermission(params.data.workspaceId, request.user!.sub, Permission.MANAGE_CHANNELS))) {
      return reply.code(403).send({ error: 'Channel management permission required' });
    }
    await db.delete(channels).where(and(
      eq(channels.id, params.data.channelId),
      eq(channels.workspaceId, params.data.workspaceId),
    ));
    return reply.code(204).send();
  });

  app.put('/api/workspaces/:workspaceId/channels/:channelId/permissions/:roleId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = overrideParams.safeParse(request.params);
    const parsed = overrideSchema.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid Channel permission override' });
    const actorMask = await getWorkspacePermissionMask(params.data.workspaceId, request.user!.sub);
    if (actorMask === null || !hasEffectivePermission(actorMask, Permission.MANAGE_ROLES)) {
      return reply.code(403).send({ error: 'Role management permission required' });
    }
    const allowMask = permissionMask(parsed.data.allow);
    if (!canGrantPermissions(actorMask, allowMask)) {
      return reply.code(403).send({ error: 'Cannot allow permissions you do not have' });
    }
    const roleExists = await db.select({ id: roles.id }).from(roles).where(and(
      eq(roles.id, params.data.roleId),
      eq(roles.workspaceId, params.data.workspaceId),
    )).limit(1);
    if (!roleExists.length) return reply.code(404).send({ error: 'Role not found' });

    const values = {
      workspaceId: params.data.workspaceId,
      channelId: params.data.channelId,
      roleId: params.data.roleId,
      allowMask,
      denyMask: permissionMask(parsed.data.deny),
    };
    try {
      const [override] = await db.insert(channelPermissionOverrides).values(values).onConflictDoUpdate({
        target: [channelPermissionOverrides.channelId, channelPermissionOverrides.roleId],
        set: { workspaceId: values.workspaceId, allowMask: values.allowMask, denyMask: values.denyMask },
      }).returning();
      return { override: override && {
        ...override,
        allowMask: override.allowMask.toString(),
        denyMask: override.denyMask.toString(),
      } };
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
        return reply.code(404).send({ error: 'Channel or Role not found in this Workspace' });
      }
      throw error;
    }
  });

  app.get('/api/workspaces/:workspaceId/channels/:channelId/permissions', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = channelParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Channel id' });
    if (!(await isWorkspaceMember(params.data.workspaceId, request.user!.sub))) {
      return reply.code(403).send({ error: 'Workspace access denied' });
    }
    const [channel] = await db.select({ id: channels.id }).from(channels).where(and(
      eq(channels.id, params.data.channelId),
      eq(channels.workspaceId, params.data.workspaceId),
    )).limit(1);
    if (!channel) return reply.code(404).send({ error: 'Channel not found' });
    const mask = await getWorkspacePermissionMask(
      params.data.workspaceId,
      request.user!.sub,
      params.data.channelId,
    );
    if (mask === null) return reply.code(403).send({ error: 'Workspace access denied' });
    return { effectivePermissions: mask.toString() };
  });
}
