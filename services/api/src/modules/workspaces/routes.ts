import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Permission } from '@voxora/shared';
import { db } from '../../db/index.js';
import { memberRoles, roles, users, workspaceMembers, workspaces } from '../../db/schema.js';
import { getWorkspacePermissionMask } from './access.js';
import { canGrantPermissions, hasEffectivePermission } from './rbac.js';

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
const userParams = workspaceParams.extend({ userId: z.string().uuid() });
const roleParams = workspaceParams.extend({ roleId: z.string().uuid() });
const memberRoleParams = userParams.extend({ roleId: z.string().uuid() });
const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100),
}).strict();
const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100).optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
const memberBodySchema = z.object({ userId: z.string().uuid() }).strict();
const roleBodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  permissions: z.array(z.enum(permissionNames)).max(permissionNames.length),
}).strict();

const ownerMask = Object.values(Permission).reduce((mask, permission) => mask | permission, 0n);
const defaultMemberMask = Permission.SEND_MESSAGES | Permission.ATTACH_FILES | Permission.CONNECT_VOICE | Permission.SPEAK;

function permissionMask(names: readonly (typeof permissionNames)[number][]): bigint {
  return names.reduce((mask, name) => mask | Permission[name], 0n);
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
}

function requireWorkspaceId(params: unknown): { workspaceId: string } | null {
  const parsed = workspaceParams.safeParse(params);
  return parsed.success ? parsed.data : null;
}

async function getMembershipMask(workspaceId: string, userId: string): Promise<bigint | null> {
  return getWorkspacePermissionMask(workspaceId, userId);
}

async function requirePermission(
  workspaceId: string,
  userId: string,
  permission: Permission,
): Promise<boolean> {
  const mask = await getMembershipMask(workspaceId, userId);
  return mask !== null && hasEffectivePermission(mask, permission);
}

export async function registerWorkspaceRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/workspaces', { preHandler: [app.authenticate] }, async (request) => {
    const rows = await db
      .select({ id: workspaces.id, name: workspaces.name, slug: workspaces.slug, ownerId: workspaces.ownerId })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(eq(workspaceMembers.userId, request.user!.sub));
    return { workspaces: rows };
  });

  app.post('/api/workspaces', { preHandler: [app.authenticate] }, async (request, reply) => {
    const parsed = createWorkspaceSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid Workspace details' });

    try {
      const workspace = await db.transaction(async (tx) => {
        const [created] = await tx.insert(workspaces).values({
          ...parsed.data,
          ownerId: request.user!.sub,
        }).returning();
        if (!created) throw new Error('Workspace insert did not return a row');

        const [ownerRole] = await tx.insert(roles).values({
          workspaceId: created.id,
          name: 'Owner',
          permissions: ownerMask,
        }).returning();
        const [memberRole] = await tx.insert(roles).values({
          workspaceId: created.id,
          name: 'Member',
          permissions: defaultMemberMask,
        }).returning();
        if (!ownerRole || !memberRole) throw new Error('Default Workspace Roles were not created');

        await tx.insert(workspaceMembers).values({ workspaceId: created.id, userId: request.user!.sub });
        await tx.insert(memberRoles).values({
          workspaceId: created.id,
          userId: request.user!.sub,
          roleId: ownerRole.id,
        });
        return created;
      });
      return reply.code(201).send({ workspace });
    } catch (error) {
      if (isUniqueViolation(error)) return reply.code(409).send({ error: 'Workspace slug is already in use' });
      throw error;
    }
  });

  app.get('/api/workspaces/:workspaceId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    if (!params) return reply.code(400).send({ error: 'Invalid Workspace id' });
    if ((await getMembershipMask(params.workspaceId, request.user!.sub)) === null) {
      return reply.code(403).send({ error: 'Workspace access denied' });
    }
    const [workspace] = await db.select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      ownerId: workspaces.ownerId,
      createdAt: workspaces.createdAt,
    }).from(workspaces).where(eq(workspaces.id, params.workspaceId)).limit(1);
    if (!workspace) return reply.code(404).send({ error: 'Workspace not found' });
    return { workspace };
  });

  app.patch('/api/workspaces/:workspaceId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    const parsed = updateWorkspaceSchema.safeParse(request.body);
    if (!params || !parsed.success) return reply.code(400).send({ error: 'Invalid Workspace update' });
    if (!(await requirePermission(params.workspaceId, request.user!.sub, Permission.MANAGE_WORKSPACE))) {
      return reply.code(403).send({ error: 'Workspace management permission required' });
    }
    try {
      const [workspace] = await db.update(workspaces)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(workspaces.id, params.workspaceId))
        .returning();
      if (!workspace) return reply.code(404).send({ error: 'Workspace not found' });
      return { workspace };
    } catch (error) {
      if (isUniqueViolation(error)) return reply.code(409).send({ error: 'Workspace slug is already in use' });
      throw error;
    }
  });

  app.delete('/api/workspaces/:workspaceId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    if (!params) return reply.code(400).send({ error: 'Invalid Workspace id' });
    if (!(await requirePermission(params.workspaceId, request.user!.sub, Permission.MANAGE_WORKSPACE))) {
      return reply.code(403).send({ error: 'Workspace management permission required' });
    }
    await db.delete(workspaces).where(eq(workspaces.id, params.workspaceId));
    return reply.code(204).send();
  });

  app.get('/api/workspaces/:workspaceId/members', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    if (!params) return reply.code(400).send({ error: 'Invalid Workspace id' });
    if ((await getMembershipMask(params.workspaceId, request.user!.sub)) === null) {
      return reply.code(403).send({ error: 'Workspace access denied' });
    }
    const members = await db.select({
      userId: users.id,
      email: users.email,
      displayName: users.displayName,
      joinedAt: workspaceMembers.joinedAt,
    }).from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(eq(workspaceMembers.workspaceId, params.workspaceId));
    return { members };
  });

  app.post('/api/workspaces/:workspaceId/members', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    const parsed = memberBodySchema.safeParse(request.body);
    if (!params || !parsed.success) return reply.code(400).send({ error: 'Invalid Member details' });
    if (!(await requirePermission(params.workspaceId, request.user!.sub, Permission.MANAGE_WORKSPACE))) {
      return reply.code(403).send({ error: 'Workspace management permission required' });
    }

    try {
      await db.transaction(async (tx) => {
        const [defaultRole] = await tx.select({ id: roles.id }).from(roles).where(and(
          eq(roles.workspaceId, params.workspaceId),
          eq(roles.name, 'Member'),
        )).limit(1);
        if (!defaultRole) throw new Error('Default Member Role not found');
        await tx.insert(workspaceMembers).values({ workspaceId: params.workspaceId, userId: parsed.data.userId });
        await tx.insert(memberRoles).values({
          workspaceId: params.workspaceId,
          userId: parsed.data.userId,
          roleId: defaultRole.id,
        });
      });
      return reply.code(201).send({ member: { userId: parsed.data.userId, workspaceId: params.workspaceId } });
    } catch (error) {
      if (isUniqueViolation(error)) return reply.code(409).send({ error: 'User is already a Workspace Member' });
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
        return reply.code(404).send({ error: 'User not found' });
      }
      throw error;
    }
  });

  app.delete('/api/workspaces/:workspaceId/members/:userId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = userParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Member id' });
    if (!(await requirePermission(params.data.workspaceId, request.user!.sub, Permission.KICK_MEMBERS))) {
      return reply.code(403).send({ error: 'Member moderation permission required' });
    }
    const [workspace] = await db.select({ ownerId: workspaces.ownerId }).from(workspaces)
      .where(eq(workspaces.id, params.data.workspaceId)).limit(1);
    if (!workspace) return reply.code(404).send({ error: 'Workspace not found' });
    if (workspace.ownerId === params.data.userId) {
      return reply.code(409).send({ error: 'The Workspace owner cannot be removed as a Member' });
    }
    await db.delete(workspaceMembers).where(and(
      eq(workspaceMembers.workspaceId, params.data.workspaceId),
      eq(workspaceMembers.userId, params.data.userId),
    ));
    return reply.code(204).send();
  });

  app.get('/api/workspaces/:workspaceId/roles', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    if (!params) return reply.code(400).send({ error: 'Invalid Workspace id' });
    if ((await getMembershipMask(params.workspaceId, request.user!.sub)) === null) {
      return reply.code(403).send({ error: 'Workspace access denied' });
    }
    const rows = await db.select({ id: roles.id, name: roles.name, permissions: roles.permissions })
      .from(roles).where(eq(roles.workspaceId, params.workspaceId));
    return { roles: rows.map((role) => ({ ...role, permissions: role.permissions.toString() })) };
  });

  app.post('/api/workspaces/:workspaceId/roles', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = requireWorkspaceId(request.params);
    const parsed = roleBodySchema.safeParse(request.body);
    if (!params || !parsed.success) return reply.code(400).send({ error: 'Invalid Role details' });
    const actorMask = await getWorkspacePermissionMask(params.workspaceId, request.user!.sub);
    if (actorMask === null || !hasEffectivePermission(actorMask, Permission.MANAGE_ROLES)) {
      return reply.code(403).send({ error: 'Role management permission required' });
    }
    const requestedMask = permissionMask(parsed.data.permissions);
    if (!canGrantPermissions(actorMask, requestedMask)) {
      return reply.code(403).send({ error: 'Cannot grant permissions you do not have' });
    }
    try {
      const [role] = await db.insert(roles).values({
        workspaceId: params.workspaceId,
        name: parsed.data.name,
        permissions: requestedMask,
      }).returning();
      return reply.code(201).send({ role: role && { ...role, permissions: role.permissions.toString() } });
    } catch (error) {
      if (isUniqueViolation(error)) return reply.code(409).send({ error: 'Role name is already in use' });
      throw error;
    }
  });

  app.patch('/api/workspaces/:workspaceId/roles/:roleId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = roleParams.safeParse(request.params);
    const parsed = roleBodySchema.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid Role update' });
    const actorMask = await getWorkspacePermissionMask(params.data.workspaceId, request.user!.sub);
    if (actorMask === null || !hasEffectivePermission(actorMask, Permission.MANAGE_ROLES)) {
      return reply.code(403).send({ error: 'Role management permission required' });
    }
    const requestedMask = permissionMask(parsed.data.permissions);
    if (!canGrantPermissions(actorMask, requestedMask)) {
      return reply.code(403).send({ error: 'Cannot grant permissions you do not have' });
    }
    const [existingRole] = await db.select({ name: roles.name }).from(roles).where(and(
      eq(roles.workspaceId, params.data.workspaceId),
      eq(roles.id, params.data.roleId),
    )).limit(1);
    if (!existingRole) return reply.code(404).send({ error: 'Role not found' });
    if (existingRole.name === 'Owner') return reply.code(409).send({ error: 'The Owner Role cannot be modified' });
    try {
      const [role] = await db.update(roles).set({
        name: parsed.data.name,
        permissions: requestedMask,
      }).where(and(
        eq(roles.workspaceId, params.data.workspaceId),
        eq(roles.id, params.data.roleId),
      )).returning();
      if (!role) return reply.code(404).send({ error: 'Role not found' });
      return { role: { ...role, permissions: role.permissions.toString() } };
    } catch (error) {
      if (isUniqueViolation(error)) return reply.code(409).send({ error: 'Role name is already in use' });
      throw error;
    }
  });

  app.delete('/api/workspaces/:workspaceId/roles/:roleId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = roleParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Role id' });
    if (!(await requirePermission(params.data.workspaceId, request.user!.sub, Permission.MANAGE_ROLES))) {
      return reply.code(403).send({ error: 'Role management permission required' });
    }
    const [role] = await db.select({ name: roles.name }).from(roles).where(and(
      eq(roles.workspaceId, params.data.workspaceId),
      eq(roles.id, params.data.roleId),
    )).limit(1);
    if (!role) return reply.code(404).send({ error: 'Role not found' });
    if (role.name === 'Owner' || role.name === 'Member') {
      return reply.code(409).send({ error: 'Default Workspace Roles cannot be deleted' });
    }
    await db.delete(roles).where(and(
      eq(roles.workspaceId, params.data.workspaceId),
      eq(roles.id, params.data.roleId),
    ));
    return reply.code(204).send();
  });

  app.put('/api/workspaces/:workspaceId/members/:userId/roles/:roleId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = memberRoleParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Member Role assignment' });
    const actorMask = await getWorkspacePermissionMask(params.data.workspaceId, request.user!.sub);
    if (actorMask === null || !hasEffectivePermission(actorMask, Permission.MANAGE_ROLES)) {
      return reply.code(403).send({ error: 'Role management permission required' });
    }
    const [targetRole] = await db.select({ id: roles.id, name: roles.name, permissions: roles.permissions })
      .from(roles).where(and(
        eq(roles.workspaceId, params.data.workspaceId),
        eq(roles.id, params.data.roleId),
      )).limit(1);
    if (!targetRole) return reply.code(404).send({ error: 'Role not found' });
    if (!canGrantPermissions(actorMask, targetRole.permissions)) {
      return reply.code(403).send({ error: 'Cannot assign permissions you do not have' });
    }
    if (targetRole.name === 'Owner') {
      const [workspace] = await db.select({ ownerId: workspaces.ownerId }).from(workspaces)
        .where(eq(workspaces.id, params.data.workspaceId)).limit(1);
      if (workspace?.ownerId !== request.user!.sub) {
        return reply.code(403).send({ error: 'Only the Workspace owner may assign the Owner Role' });
      }
    }
    try {
      await db.insert(memberRoles).values({
        workspaceId: params.data.workspaceId,
        userId: params.data.userId,
        roleId: params.data.roleId,
      }).onConflictDoNothing();
      return reply.code(204).send();
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
        return reply.code(404).send({ error: 'Member or Role not found in this Workspace' });
      }
      throw error;
    }
  });

  app.delete('/api/workspaces/:workspaceId/members/:userId/roles/:roleId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = memberRoleParams.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'Invalid Member Role assignment' });
    if (!(await requirePermission(params.data.workspaceId, request.user!.sub, Permission.MANAGE_ROLES))) {
      return reply.code(403).send({ error: 'Role management permission required' });
    }
    await db.delete(memberRoles).where(and(
      eq(memberRoles.workspaceId, params.data.workspaceId),
      eq(memberRoles.userId, params.data.userId),
      eq(memberRoles.roleId, params.data.roleId),
    ));
    return reply.code(204).send();
  });
}
