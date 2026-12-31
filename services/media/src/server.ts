import { createServer } from 'node:http';
import dotenv from 'dotenv';

dotenv.config({ path: '../../.env' });

const [
  { mediaConfig, mediaCodecs },
  { WorkerPool },
  { RedisRoomRegistry, RoomManager },
  { createMediaMetrics },
  { SignalingServer },
  { RedisSlidingWindowRateLimiter },
  { Redis },
] = await Promise.all([
  import('./config.js'),
  import('./workerPool.js'),
  import('./roomManager.js'),
  import('./metrics.js'),
  import('./signaling/server.js'),
  import('./signaling/rateLimiter.js'),
  import('ioredis'),
]);

const metrics = createMediaMetrics();
const redis = new Redis(mediaConfig.REDIS_URL, {
  connectTimeout: 5_000,
  maxRetriesPerRequest: 1,
  lazyConnect: true,
});
await redis.connect();
const connectionRateLimiter = new RedisSlidingWindowRateLimiter(redis, 30, 60_000);

const workerPool = new WorkerPool({
  workerCount: mediaConfig.MEDIA_WORKER_COUNT,
  workerSettings: { logLevel: mediaConfig.NODE_ENV === 'production' ? 'error' : 'warn' },
  onWorkerRestarted: () => metrics.workerRestarts.inc(),
});
await workerPool.start();

let signalingServer: InstanceType<typeof SignalingServer> | undefined;
const roomManager = new RoomManager({
  workerPool,
  registry: new RedisRoomRegistry(redis),
  nodeId: mediaConfig.MEDIA_NODE_ID,
  mediaCodecs,
  roomRegistryTtlSeconds: mediaConfig.ROOM_REGISTRY_TTL_SECONDS,
  heartbeatIntervalMs: mediaConfig.ROOM_REGISTRY_HEARTBEAT_MS,
  onActiveSpeaker: (roomId, producerId, volume) => {
    signalingServer?.broadcastRoom(roomId, 'activeSpeaker', { producerId, volume });
  },
});

const httpServer = createServer((request, response) => {
  void (async () => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    if (request.method === 'GET' && path === '/health') {
      try {
        if ((await redis.ping()) !== 'PONG') throw new Error('Redis is not ready');
        workerPool.getNextWorker();
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ status: 'ok' }));
      } catch {
        response.writeHead(503, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ status: 'unavailable' }));
      }
      return;
    }

    if (request.method === 'GET' && path === '/metrics') {
      const stats = signalingServer?.getMediaStats();
      metrics.activeRooms.set(stats?.activeRooms ?? 0);
      metrics.activeParticipants.set(stats?.activeParticipants ?? 0);
      metrics.activeProducers.set(stats?.activeProducers ?? 0);
      metrics.activeConsumers.set(stats?.activeConsumers ?? 0);
      response.writeHead(200, { 'content-type': metrics.registry.contentType });
      response.end(await metrics.registry.metrics());
      return;
    }

    response.writeHead(404, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ error: 'Not found' }));
  })().catch(() => {
    if (!response.headersSent) response.writeHead(500, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ error: 'Internal server error' }));
  });
});

signalingServer = new SignalingServer({
  httpServer,
  jwtSecret: mediaConfig.JWT_SECRET,
  allowedOrigin: mediaConfig.WEB_ORIGIN,
  connectionRateLimiter,
  roomManager,
  listenInfos: [
    {
      protocol: 'udp',
      ip: mediaConfig.RTC_BIND_IP,
      announcedAddress: mediaConfig.RTC_ANNOUNCED_ADDRESS,
      portRange: { min: mediaConfig.RTC_MIN_PORT, max: mediaConfig.RTC_MAX_PORT },
    },
    {
      protocol: 'tcp',
      ip: mediaConfig.RTC_BIND_IP,
      announcedAddress: mediaConfig.RTC_ANNOUNCED_ADDRESS,
      portRange: { min: mediaConfig.RTC_MIN_PORT, max: mediaConfig.RTC_MAX_PORT },
    },
  ],
  disconnectGraceMs: mediaConfig.WS_DISCONNECT_GRACE_MS,
});

await new Promise<void>((resolve, reject) => {
  httpServer.once('error', reject);
  httpServer.listen(mediaConfig.PORT, mediaConfig.HOST, resolve);
});

const close = async () => {
  await signalingServer?.close();
  await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  await roomManager.close();
  await workerPool.close();
  await redis.quit();
};

process.once('SIGINT', () => void close());
process.once('SIGTERM', () => void close());
