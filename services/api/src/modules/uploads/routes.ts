import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Permission } from '@voxora/shared';
import { db } from '../../db/index.js';
import { channels } from '../../db/schema.js';
import { getWorkspacePermissionMask } from '../workspaces/access.js';
import { hasEffectivePermission } from '../workspaces/rbac.js';
import { createUploadIntent, UploadIntentError } from './service.js';
import type { SignUploadPost } from './service.js';

const channelParams = z.object({ channelId: z.string().uuid() });
const uploadBody = z.object({
  contentType: z.string().min(1).max(127),
  sizeBytes: z.number().int().positive(),
}).strict();

export async function registerUploadRoutes(
  app: FastifyInstance,
  options: { signPost: SignUploadPost },
): Promise<void> {
  app.post('/api/channels/:channelId/uploads/presign', { preHandler: [app.authenticate] }, async (request, reply) => {
    const params = channelParams.safeParse(request.params);
    const parsed = uploadBody.safeParse(request.body);
    if (!params.success || !parsed.success) return reply.code(400).send({ error: 'Invalid upload request' });

    const [channel] = await db.select({ id: channels.id, workspaceId: channels.workspaceId })
      .from(channels).where(eq(channels.id, params.data.channelId)).limit(1);
    if (!channel) return reply.code(404).send({ error: 'Channel not found' });

    const permissions = await getWorkspacePermissionMask(
      channel.workspaceId,
      request.user!.sub,
      channel.id,
    );
    if (permissions === null || !hasEffectivePermission(permissions, Permission.ATTACH_FILES)) {
      return reply.code(403).send({ error: 'Attachment permission required' });
    }

    try {
      const intent = await createUploadIntent({
        userId: request.user!.sub,
        workspaceId: channel.workspaceId,
        channelId: channel.id,
        ...parsed.data,
      }, options.signPost);
      return reply.code(201).send(intent);
    } catch (error) {
      if (error instanceof UploadIntentError) return reply.code(400).send({ error: error.message });
      throw error;
    }
  });
}
