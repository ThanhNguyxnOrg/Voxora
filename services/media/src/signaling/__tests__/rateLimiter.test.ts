import { describe, expect, it, vi } from 'vitest';
import type { Redis } from 'ioredis';
import { RedisSlidingWindowRateLimiter } from '../rateLimiter.js';

describe('RedisSlidingWindowRateLimiter', () => {
  it('uses an atomic Redis sliding-window script and returns the admission result', async () => {
    const evalScript = vi.fn(async () => 1);
    const redis = { eval: evalScript } as unknown as Redis;
    const limiter = new RedisSlidingWindowRateLimiter(redis, 30, 60_000);

    await expect(limiter.allow('hashed-client-ip')).resolves.toBe(true);
    expect(evalScript).toHaveBeenCalledOnce();
    expect(evalScript.mock.calls[0]?.[1]).toBe(1);
    expect(evalScript.mock.calls[0]?.[2]).toContain('hashed-client-ip');
  });

  it('rejects clients after the Redis window is exhausted', async () => {
    const redis = { eval: vi.fn(async () => 0) } as unknown as Redis;
    const limiter = new RedisSlidingWindowRateLimiter(redis, 1, 60_000);

    await expect(limiter.allow('hashed-client-ip')).resolves.toBe(false);
  });
});
