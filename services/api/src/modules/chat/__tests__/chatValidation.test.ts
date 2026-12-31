import { describe, expect, it } from 'vitest';
import {
  MAX_MESSAGE_ATTACHMENTS,
  decodeMessageCursor,
  encodeMessageCursor,
  listMessagesQuerySchema,
  reactionSchema,
  sendMessageSchema,
} from '../schemas.js';

describe('chat schemas extended cases', () => {
  it('enforces attachment count limit', () => {
    const tooMany = Array.from({ length: MAX_MESSAGE_ATTACHMENTS + 1 }, (_, i) => `workspaces/w/channels/c/u/f${i}.png`);
    expect(sendMessageSchema.safeParse({ content: 'hello', attachments: tooMany }).success).toBe(false);
  });

  it('rejects negative, zero, or oversized page limits', () => {
    expect(listMessagesQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
    expect(listMessagesQuerySchema.safeParse({ limit: -5 }).success).toBe(false);
    expect(listMessagesQuerySchema.safeParse({ limit: 101 }).success).toBe(false);
    expect(listMessagesQuerySchema.safeParse({ limit: 50 }).success).toBe(true);
  });

  it('validates reaction emoji payloads', () => {
    expect(reactionSchema.safeParse({ emoji: '  👍  ' }).success).toBe(true);
    expect(reactionSchema.safeParse({ emoji: '' }).success).toBe(false);
    expect(reactionSchema.safeParse({ emoji: '   ' }).success).toBe(false);
    expect(reactionSchema.safeParse({ emoji: 'x'.repeat(65) }).success).toBe(false);
  });

  it('rejects tampered cursor with invalid datetime', () => {
    const bad = Buffer.from(
      JSON.stringify({ id: '00000000-0000-4000-8000-000000000001', createdAt: 'not-a-date' }),
      'utf8',
    ).toString('base64url');
    expect(() => decodeMessageCursor(bad)).toThrow();
  });

  it('rejects cursor missing required fields', () => {
    const good = encodeMessageCursor({
      id: '00000000-0000-4000-8000-000000000001',
      createdAt: new Date('2026-12-31T00:00:00.000Z'),
    });
    expect(decodeMessageCursor(good).id).toBe('00000000-0000-4000-8000-000000000001');
    const missingId = Buffer.from(
      JSON.stringify({ createdAt: '2026-12-31T00:00:00.000Z' }),
      'utf8',
    ).toString('base64url');
    expect(() => decodeMessageCursor(missingId)).toThrow();
  });
});
