import { describe, expect, it, vi } from 'vitest';
import { createUploadIntent } from '../service.js';

describe('upload intents', () => {
  it('creates a short-lived upload intent for an allowlisted image type', async () => {
    const signPost = vi.fn(async () => ({
      url: 'http://minio.test/upload',
      fields: { key: 'server-generated-key', policy: 'signed-policy' },
    }));
    const intent = await createUploadIntent({
      userId: '00000000-0000-4000-8000-000000000001',
      workspaceId: '00000000-0000-4000-8000-000000000002',
      channelId: '00000000-0000-4000-8000-000000000003',
      contentType: 'image/png',
      sizeBytes: 2_048,
    }, signPost);

    expect(intent.objectKey).toMatch(/^workspaces\/00000000-0000-4000-8000-000000000002\/channels\/00000000-0000-4000-8000-000000000003\/00000000-0000-4000-8000-000000000001\/[0-9a-f-]+\.png$/);
    expect(intent.uploadUrl).toBe('http://minio.test/upload');
    expect(intent.fields.policy).toBe('signed-policy');
    expect(signPost).toHaveBeenCalledWith(intent.objectKey, 'image/png', 25 * 1024 * 1024);
  });

  it('rejects MIME types outside the upload allowlist', async () => {
    const signPost = vi.fn();
    await expect(createUploadIntent({
      userId: '00000000-0000-4000-8000-000000000001',
      workspaceId: '00000000-0000-4000-8000-000000000002',
      channelId: '00000000-0000-4000-8000-000000000003',
      contentType: 'application/x-msdownload',
      sizeBytes: 2_048,
    }, signPost)).rejects.toMatchObject({ code: 'invalid_upload' });
    expect(signPost).not.toHaveBeenCalled();
  });

  it('rejects files larger than the server limit', async () => {
    const signPost = vi.fn();
    await expect(createUploadIntent({
      userId: '00000000-0000-4000-8000-000000000001',
      workspaceId: '00000000-0000-4000-8000-000000000002',
      channelId: '00000000-0000-4000-8000-000000000003',
      contentType: 'image/png',
      sizeBytes: 25 * 1024 * 1024 + 1,
    }, signPost)).rejects.toMatchObject({ code: 'invalid_upload' });
    expect(signPost).not.toHaveBeenCalled();
  });
});
