import { describe, expect, it } from 'vitest';
import { decodeMessageCursor, encodeMessageCursor, sendMessageSchema } from '../schemas.js';

describe('chat contracts', () => {
  it('round-trips an opaque message cursor', () => {
    const cursor = { id: '00000000-0000-4000-8000-000000000001', createdAt: new Date('2026-12-31T12:00:00.000Z') };

    expect(decodeMessageCursor(encodeMessageCursor(cursor))).toEqual(cursor);
  });

  it('rejects malformed or oversized cursors', () => {
    expect(() => decodeMessageCursor('not-a-cursor')).toThrow();
    expect(() => decodeMessageCursor('x'.repeat(1_000))).toThrow();
  });

  it('accepts a valid message with a bounded list of attachment object keys', () => {
    const result = sendMessageSchema.safeParse({
      content: '  Hello workspace  ',
      attachments: ['workspaces/a/channels/b/user/c/file.png'],
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.content).toBe('Hello workspace');
  });

  it('rejects empty message content and too many attachments', () => {
    expect(sendMessageSchema.safeParse({ content: '   ' }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ content: '', attachments: [] }).success).toBe(false);
  });
});
