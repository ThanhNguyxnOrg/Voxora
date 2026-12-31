import argon2 from 'argon2';

const MAX_PASSWORD_BYTES = 1_024;

function assertPasswordSize(password: string): void {
  const size = Buffer.byteLength(password, 'utf8');
  if (size < 8 || size > MAX_PASSWORD_BYTES) {
    throw new Error('Password must be between 8 and 1024 UTF-8 bytes');
  }
}

export async function hashPassword(password: string): Promise<string> {
  assertPasswordSize(password);
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) return false;

  try {
    return await argon2.verify(passwordHash, password);
  } catch {
    return false;
  }
}
