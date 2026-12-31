import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { generateTurnCredentials } from '../service.js';

describe('TURN credentials', () => {
  it('creates an expiring username and matching coturn HMAC credential', () => {
    const secret = 'a-local-turn-secret-that-is-long-enough';
    const credentials = generateTurnCredentials('user-123', secret, 3_600, [
      'turn:turn.example.test:3478?transport=udp',
    ]);
    const [expiry, userId] = credentials.username.split(':');
    // Matches coturn `use-auth-secret` (draft-uberti-behave-turn-rest-00) HMAC-SHA1 contract.
    const expectedCredential = createHmac('sha1', secret)
      .update(credentials.username)
      .digest('base64');

    expect(userId).toBe('user-123');
    expect(Number(expiry)).toBeGreaterThan(Math.floor(Date.now() / 1_000));
    expect(credentials.credential).toBe(expectedCredential);
    expect(credentials.ttl).toBe(3_600);
    expect(credentials.urls).toEqual(['turn:turn.example.test:3478?transport=udp']);
  });

  it('rejects invalid credential lifetimes', () => {
    expect(() => generateTurnCredentials('user-123', 'a-turn-secret-that-is-at-least-32-bytes-long', 0)).toThrow();
  });
});
