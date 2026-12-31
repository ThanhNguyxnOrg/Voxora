import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const MAX_ATTACHMENT_BYTES = 25 * 1_024 * 1_024;

const extensionByContentType = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
} as const;

const uploadIntentSchema = z.object({
  userId: z.string().uuid(),
  workspaceId: z.string().uuid(),
  channelId: z.string().uuid(),
  contentType: z.enum(Object.keys(extensionByContentType) as [keyof typeof extensionByContentType, ...(keyof typeof extensionByContentType)[]]),
  sizeBytes: z.number().int().min(1).max(MAX_ATTACHMENT_BYTES),
}).strict();

export class UploadIntentError extends Error {
  readonly code = 'invalid_upload';

  constructor() {
    super('Upload must use an allowed content type and be within the size limit');
    this.name = 'UploadIntentError';
  }
}

export interface PresignedPost {
  url: string;
  fields: Record<string, string>;
}

export type SignUploadPost = (
  objectKey: string,
  contentType: string,
  maxBytes: number,
) => Promise<PresignedPost>;

export async function createUploadIntent(
  input: unknown,
  signPost: SignUploadPost,
): Promise<{
  objectKey: string;
  contentType: keyof typeof extensionByContentType;
  sizeBytes: number;
  uploadUrl: string;
  fields: Record<string, string>;
  expiresInSeconds: number;
}> {
  const parsed = uploadIntentSchema.safeParse(input);
  if (!parsed.success) throw new UploadIntentError();

  const extension = extensionByContentType[parsed.data.contentType];
  const objectKey = [
    'workspaces',
    parsed.data.workspaceId,
    'channels',
    parsed.data.channelId,
    parsed.data.userId,
    `${randomUUID()}.${extension}`,
  ].join('/');
  const signedPost = await signPost(objectKey, parsed.data.contentType, MAX_ATTACHMENT_BYTES);

  return {
    objectKey,
    contentType: parsed.data.contentType,
    sizeBytes: parsed.data.sizeBytes,
    uploadUrl: signedPost.url,
    fields: signedPost.fields,
    expiresInSeconds: 300,
  };
}
