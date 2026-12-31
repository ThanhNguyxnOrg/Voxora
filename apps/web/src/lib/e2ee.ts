const HEADER_KEY_ID_BYTES = 1;
const IV_BYTES = 12;

export interface E2eeKeyMaterial {
  keyId: number;
  key: CryptoKey;
}

export class E2eeContext {
  private readonly keys = new Map<number, CryptoKey>();
  private activeKeyId = 0;

  async generateAndRotateKey(): Promise<number> {
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    );
    const nextId = (this.activeKeyId + 1) % 256;
    this.keys.set(nextId, key);
    this.activeKeyId = nextId;
    return nextId;
  }

  async importKey(keyId: number, rawKey: Uint8Array): Promise<void> {
    if (keyId < 0 || keyId > 255) {
      throw new Error('keyId must fit in a single byte (0..255)');
    }
    const copy = new Uint8Array(rawKey);
    const key = await crypto.subtle.importKey(
      'raw',
      copy,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt'],
    );
    this.keys.set(keyId, key);
    this.activeKeyId = keyId;
  }

  async exportActiveKey(): Promise<{ keyId: number; rawKey: Uint8Array }> {
    const key = this.keys.get(this.activeKeyId);
    if (!key) throw new Error('No active E2EE key');
    const raw = await crypto.subtle.exportKey('raw', key);
    return { keyId: this.activeKeyId, rawKey: new Uint8Array(raw) };
  }

  async encryptFrame(plaintext: Uint8Array): Promise<Uint8Array> {
    const key = this.keys.get(this.activeKeyId);
    if (!key) throw new Error('No active E2EE key');

    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const inputCopy = new Uint8Array(plaintext);
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      inputCopy,
    );

    const out = new Uint8Array(HEADER_KEY_ID_BYTES + IV_BYTES + ciphertext.byteLength);
    out[0] = this.activeKeyId;
    out.set(iv, HEADER_KEY_ID_BYTES);
    out.set(new Uint8Array(ciphertext), HEADER_KEY_ID_BYTES + IV_BYTES);
    return out;
  }

  async decryptFrame(frame: Uint8Array): Promise<Uint8Array> {
    if (frame.byteLength <= HEADER_KEY_ID_BYTES + IV_BYTES) {
      throw new Error('Encrypted frame is too short');
    }

    const keyId = frame[0]!;
    const key = this.keys.get(keyId);
    if (!key) throw new Error(`Unknown E2EE key id: ${keyId}`);

    const iv = frame.slice(HEADER_KEY_ID_BYTES, HEADER_KEY_ID_BYTES + IV_BYTES);
    const ciphertext = frame.slice(HEADER_KEY_ID_BYTES + IV_BYTES);

    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext,
    );
    return new Uint8Array(plaintext);
  }
}
