import { z } from 'zod';

const MAX_CURSOR_LENGTH = 512;
export const MAX_MESSAGE_ATTACHMENTS = 10;

export interface MessageCursor {
  id: string;
  createdAt: Date;
}

const cursorPayloadSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
}).strict();

export function encodeMessageCursor(cursor: MessageCursor): string {
  const payload = JSON.stringify({
    id: cursor.id,
    createdAt: cursor.createdAt.toISOString(),
  });
  return Buffer.from(payload, 'utf8').toString('base64url');
}

export function decodeMessageCursor(raw: string): MessageCursor {
  if (raw.length === 0 || raw.length > MAX_CURSOR_LENGTH) {
    throw new Error('Invalid message cursor');
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
  } catch {
    throw new Error('Invalid message cursor');
  }
  const parsed = cursorPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error('Invalid message cursor');
  }
  const createdAt = new Date(parsed.data.createdAt);
  if (Number.isNaN(createdAt.getTime())) {
    throw new Error('Invalid message cursor');
  }
  return { id: parsed.data.id, createdAt };
}

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(4000),
  replyToId: z.string().uuid().optional(),
  attachments: z.array(z.string().min(1).max(512)).max(MAX_MESSAGE_ATTACHMENTS).optional(),
}).strict();

export const reactionSchema = z.object({
  emoji: z.string().trim().min(1).max(64),
}).strict();

export const listMessagesQuerySchema = z.object({
  cursor: z.string().min(1).max(MAX_CURSOR_LENGTH).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict();
