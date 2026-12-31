export const Permission = {
  MANAGE_WORKSPACE: 1n << 0n,
  MANAGE_CHANNELS: 1n << 1n,
  MANAGE_ROLES: 1n << 2n,
  KICK_MEMBERS: 1n << 3n,
  SEND_MESSAGES: 1n << 4n,
  ATTACH_FILES: 1n << 5n,
  CONNECT_VOICE: 1n << 6n,
  SPEAK: 1n << 7n,
  SHARE_SCREEN: 1n << 8n,
  START_BROADCAST: 1n << 9n,
  START_RECORDING: 1n << 10n,
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export function hasPermission(mask: bigint, permission: Permission): boolean {
  return (mask & permission) === permission;
}
