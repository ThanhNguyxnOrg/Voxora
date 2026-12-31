import { S3Client } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { env } from '../../env.js';
import type { PresignedPost, SignUploadPost } from './service.js';

const client = new S3Client({
  region: env.S3_REGION,
  endpoint: env.S3_ENDPOINT,
  forcePathStyle: true,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
  },
});

export const signUploadPost: SignUploadPost = async (objectKey, contentType, maxBytes): Promise<PresignedPost> => {
  const post = await createPresignedPost(client, {
    Bucket: env.S3_BUCKET,
    Key: objectKey,
    Expires: 300,
    Fields: { 'Content-Type': contentType },
    Conditions: [
      { 'Content-Type': contentType },
      ['content-length-range', 1, maxBytes],
    ],
  });

  return { url: post.url, fields: post.fields };
};
