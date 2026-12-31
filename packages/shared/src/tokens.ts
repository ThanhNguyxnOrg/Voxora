import { z } from 'zod';

export const RoomJoinTokenPayloadSchema = z
  .object({
    sub: z.string().min(1),
    displayName: z.string().trim().min(1).max(80),
    roomId: z.string().min(1),
    role: z.string().min(1),
    isGuest: z.boolean(),
    e2eeEnabled: z.boolean(),
    exp: z.number().int().positive(),
  })
  .strict();

export type RoomJoinTokenPayload = z.infer<typeof RoomJoinTokenPayloadSchema>;
