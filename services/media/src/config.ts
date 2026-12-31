import { availableParallelism, hostname } from 'node:os';
import { z } from 'zod';
import type { RouterRtpCodecCapability } from 'mediasoup/types';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4001),
  REDIS_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  RTC_BIND_IP: z.string().default('0.0.0.0'),
  RTC_ANNOUNCED_ADDRESS: z.string().min(1).default('127.0.0.1'),
  WS_DISCONNECT_GRACE_MS: z.coerce.number().int().min(1_000).default(15_000),
  MEDIA_NODE_ID: z.string().min(1).default(hostname()),
  MEDIA_WORKER_COUNT: z.coerce.number().int().min(1).default(availableParallelism()),
  ROOM_REGISTRY_TTL_SECONDS: z.coerce.number().int().min(30).default(60),
  ROOM_REGISTRY_HEARTBEAT_MS: z.coerce.number().int().min(1_000).default(20_000),
  RTC_MIN_PORT: z.coerce.number().int().min(1).max(65_535).default(40_000),
  RTC_MAX_PORT: z.coerce.number().int().min(1).max(65_535).default(40_100),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const invalid = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
  throw new Error(`Invalid media environment configuration: ${invalid}`);
}
if (parsed.data.RTC_MIN_PORT >= parsed.data.RTC_MAX_PORT) {
  throw new Error('Invalid media environment configuration: RTC_MIN_PORT must be lower than RTC_MAX_PORT');
}
if (parsed.data.ROOM_REGISTRY_HEARTBEAT_MS >= parsed.data.ROOM_REGISTRY_TTL_SECONDS * 1_000) {
  throw new Error('Invalid media environment configuration: room registry heartbeat must be shorter than its lease TTL');
}

export const mediaConfig = parsed.data;

export const mediaCodecs: RouterRtpCodecCapability[] = [
  {
    kind: 'audio',
    mimeType: 'audio/opus',
    clockRate: 48_000,
    channels: 2,
    parameters: { useinbandfec: 1, usedtx: 1 },
  },
  { kind: 'video', mimeType: 'video/VP8', clockRate: 90_000 },
  { kind: 'video', mimeType: 'video/VP9', clockRate: 90_000, parameters: { 'profile-id': 0 } },
  {
    kind: 'video',
    mimeType: 'video/H264',
    clockRate: 90_000,
    parameters: { 'packetization-mode': 1, 'profile-level-id': '42e01f', 'level-asymmetry-allowed': 1 },
  },
];
