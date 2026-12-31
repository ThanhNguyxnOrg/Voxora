import { describe, expect, it } from 'vitest';
import { hasPermission, Permission } from '../permissions.js';
import { RoomJoinTokenPayloadSchema } from '../tokens.js';
import { ClientSignalRequestSchema, ServerSignalResponseSchema } from '../signaling.js';

describe('shared contracts', () => {
  it('checks individual permission bits in a combined mask', () => {
    const mask = Permission.CONNECT_VOICE | Permission.SEND_MESSAGES;

    expect(hasPermission(mask, Permission.CONNECT_VOICE)).toBe(true);
    expect(hasPermission(mask, Permission.MANAGE_WORKSPACE)).toBe(false);
  });

  it('accepts a valid room-join token payload', () => {
    const result = RoomJoinTokenPayloadSchema.safeParse({
      sub: 'user-123',
      displayName: 'Ada',
      roomId: 'room-456',
      role: 'participant',
      isGuest: false,
      e2eeEnabled: false,
      exp: 1_798_761_600,
    });

    expect(result.success).toBe(true);
  });

  it('rejects a room-join token payload with missing claims', () => {
    const result = RoomJoinTokenPayloadSchema.safeParse({
      sub: 'user-123',
      roomId: 'room-456',
    });

    expect(result.success).toBe(false);
  });

  it('accepts a correlated signaling response envelope', () => {
    const result = ServerSignalResponseSchema.safeParse({
      requestId: 'request-1',
      ok: true,
      payload: { transportId: 'transport-1' },
    });

    expect(result.success).toBe(true);
  });

  it('accepts a structured signaling error response', () => {
    const result = ServerSignalResponseSchema.safeParse({
      requestId: 'request-1',
      ok: false,
      error: { code: 'forbidden', message: 'Host permission required' },
    });

    expect(result.success).toBe(true);
  });

  it('rejects unknown signaling request types', () => {
    const result = ClientSignalRequestSchema.safeParse({
      type: 'launchRocket',
      requestId: 'request-1',
      payload: {},
    });

    expect(result.success).toBe(false);
  });
});
