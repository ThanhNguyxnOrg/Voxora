import { and, eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { channelPermissionOverrides, memberRoles, roles, workspaceMembers } from '../../db/schema.js';
import { effectivePermissionMask } from './rbac.js';

export async function getWorkspacePermissionMask(
  workspaceId: string,
  userId: string,
  channelId?: string,
): Promise<bigint | null> {
  const [member] = await db
    .select({ userId: workspaceMembers.userId })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId)))
    .limit(1);
  if (!member) return null;

  if (channelId) {
    const rows = await db
      .select({
        roleMask: roles.permissions,
        allowMask: channelPermissionOverrides.allowMask,
        denyMask: channelPermissionOverrides.denyMask,
      })
      .from(memberRoles)
      .innerJoin(roles, and(eq(memberRoles.roleId, roles.id), eq(memberRoles.workspaceId, roles.workspaceId)))
      .leftJoin(channelPermissionOverrides, and(
        eq(channelPermissionOverrides.workspaceId, memberRoles.workspaceId),
        eq(channelPermissionOverrides.channelId, channelId),
        eq(channelPermissionOverrides.roleId, memberRoles.roleId),
      ))
      .where(and(eq(memberRoles.workspaceId, workspaceId), eq(memberRoles.userId, userId)));

    return effectivePermissionMask(
      rows.map((row) => row.roleMask),
      {
        allowMask: rows.reduce((mask, row) => mask | (row.allowMask ?? 0n), 0n),
        denyMask: rows.reduce((mask, row) => mask | (row.denyMask ?? 0n), 0n),
      },
    );
  }

  const rows = await db
    .select({ permissions: roles.permissions })
    .from(memberRoles)
    .innerJoin(roles, and(eq(memberRoles.roleId, roles.id), eq(memberRoles.workspaceId, roles.workspaceId)))
    .where(and(eq(memberRoles.workspaceId, workspaceId), eq(memberRoles.userId, userId)));
  return effectivePermissionMask(rows.map((row) => row.permissions));
}
