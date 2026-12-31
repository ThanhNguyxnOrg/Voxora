import { describe, expect, it } from 'vitest';
import { Permission } from '@voxora/shared';
import { canGrantPermissions, effectivePermissionMask, hasEffectivePermission } from '../rbac.js';

describe('workspace RBAC', () => {
  it('combines Member Roles and applies Channel overrides', () => {
    const effective = effectivePermissionMask(
      [Permission.CONNECT_VOICE, Permission.SPEAK],
      { allowMask: Permission.SHARE_SCREEN, denyMask: Permission.SPEAK },
    );

    expect(effective & Permission.CONNECT_VOICE).toBe(Permission.CONNECT_VOICE);
    expect(effective & Permission.SHARE_SCREEN).toBe(Permission.SHARE_SCREEN);
    expect(effective & Permission.SPEAK).toBe(0n);
  });

  it('makes a Channel deny win over an allow for the same permission', () => {
    const effective = effectivePermissionMask(
      [Permission.SEND_MESSAGES],
      { allowMask: Permission.SEND_MESSAGES, denyMask: Permission.SEND_MESSAGES },
    );

    expect(hasEffectivePermission(effective, Permission.SEND_MESSAGES)).toBe(false);
  });

  it('prevents a Role manager from granting permissions they do not have', () => {
    const managerMask = Permission.MANAGE_ROLES | Permission.SEND_MESSAGES;

    expect(canGrantPermissions(managerMask, Permission.SEND_MESSAGES)).toBe(true);
    expect(canGrantPermissions(managerMask, Permission.MANAGE_WORKSPACE)).toBe(false);
  });

  it('keeps the Member Role permissions when no Channel override exists', () => {
    const effective = effectivePermissionMask([Permission.MANAGE_CHANNELS, Permission.SPEAK]);

    expect(hasEffectivePermission(effective, Permission.MANAGE_CHANNELS)).toBe(true);
    expect(hasEffectivePermission(effective, Permission.SHARE_SCREEN)).toBe(false);
  });
});
