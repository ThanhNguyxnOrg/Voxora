import { Permission } from '@voxora/shared';

export interface ChannelPermissionOverride {
  allowMask: bigint;
  denyMask: bigint;
}

export function effectivePermissionMask(
  roleMasks: readonly bigint[],
  override?: ChannelPermissionOverride,
): bigint {
  const roleMask = roleMasks.reduce((combined, permissions) => combined | permissions, 0n);
  if (!override) return roleMask;
  return (roleMask | override.allowMask) & ~override.denyMask;
}

export function hasEffectivePermission(mask: bigint, permission: Permission): boolean {
  return (mask & permission) === permission;
}

export function hasAnyPermission(mask: bigint, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => hasEffectivePermission(mask, permission));
}

export function canGrantPermissions(actorMask: bigint, requestedMask: bigint): boolean {
  return (requestedMask & ~actorMask) === 0n;
}
