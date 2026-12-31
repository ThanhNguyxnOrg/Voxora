import { describe, expect, it } from 'vitest';
import { E2eeContext } from '../e2ee.js';

describe('E2eeContext', () => {
  it('encrypts and decrypts media frames across key rotation', async () => {
    const sender = new E2eeContext();
    const receiver = new E2eeContext();

    await sender.generateAndRotateKey();
    const exported1 = await sender.exportActiveKey();
    await receiver.importKey(exported1.keyId, exported1.rawKey);

    const frame1 = new TextEncoder().encode('hello-encrypted-frame-1');
    const encrypted1 = await sender.encryptFrame(frame1);
    expect(encrypted1).not.toEqual(frame1);

    const decrypted1 = await receiver.decryptFrame(encrypted1);
    expect(new TextDecoder().decode(decrypted1)).toBe('hello-encrypted-frame-1');

    // Rotate key and confirm previous key can still decrypt in-flight frames
    await sender.generateAndRotateKey();
    const exported2 = await sender.exportActiveKey();
    await receiver.importKey(exported2.keyId, exported2.rawKey);

    const frame2 = new TextEncoder().encode('rotated-frame-2');
    const encrypted2 = await sender.encryptFrame(frame2);
    expect(new TextDecoder().decode(await receiver.decryptFrame(encrypted2))).toBe('rotated-frame-2');
    expect(new TextDecoder().decode(await receiver.decryptFrame(encrypted1))).toBe('hello-encrypted-frame-1');
  });

  it('rejects frames encrypted with an unknown key id', async () => {
    const sender = new E2eeContext();
    const receiver = new E2eeContext();

    await sender.generateAndRotateKey();
    const encrypted = await sender.encryptFrame(new Uint8Array([1, 2, 3, 4]));

    await expect(receiver.decryptFrame(encrypted)).rejects.toThrow(/Unknown E2EE key id/);
  });
});
