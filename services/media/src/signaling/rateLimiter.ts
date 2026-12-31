import { randomUUID } from 'node:crypto';
import type { Redis } from 'ioredis';

const SLIDING_WINDOW_SCRIPT = `
local now = tonumber(ARGV[1])
local cutoff = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', cutoff)
local count = redis.call('ZCARD', KEYS[1])
if count >= limit then return 0 end
redis.call('ZADD', KEYS[1], now, ARGV[4])
redis.call('PEXPIRE', KEYS[1], ARGV[5])
return 1
`;

export class RedisSlidingWindowRateLimiter {
  constructor(
    private readonly redis: Redis,
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly namespace = 'voxora:media:ws-rate:',
  ) {
    if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('Rate limit must be a positive integer');
    if (!Number.isSafeInteger(windowMs) || windowMs < 1) throw new Error('Rate limit window must be a positive number of milliseconds');
  }

  async allow(key: string): Promise<boolean> {
    const now = Date.now();
    const result = await this.redis.eval(
      SLIDING_WINDOW_SCRIPT,
      1,
      `${this.namespace}${key}`,
      String(now),
      String(now - this.windowMs),
      String(this.limit),
      `${now}:${randomUUID()}`,
      String(this.windowMs),
    );
    return Number(result) === 1;
  }
}
