import type { FastifyInstance } from 'fastify';
import type { Redis } from 'ioredis';
import { z } from 'zod';
import { chatChannelTopic } from './routes.js';

const subscribeSchema = z.object({
  type: z.enum(['subscribe', 'unsubscribe']),
  channelId: z.string().uuid(),
}).strict();

export async function registerChatWebSocket(
  app: FastifyInstance,
  options: { redis: Redis },
): Promise<void> {
  app.get('/api/chat/ws', { websocket: true, preHandler: [app.authenticate] }, async (socket, request) => {
    const sub = options.redis.duplicate();
    const userId = request.user!.sub;
    const presenceKey = `presence:user:${userId}`;
    await options.redis.set(presenceKey, 'online', 'EX', 90);

    const subscribed = new Set<string>();

    const onMessage = (_pattern: string, payload: string) => {
      if (socket.readyState === 1) {
        socket.send(payload);
      }
    };
    sub.on('message', onMessage);

    const heartbeat = setInterval(() => {
      void options.redis.expire(presenceKey, 90);
    }, 30_000);

    socket.on('message', async (raw: Buffer | string) => {
      let data: unknown;
      try {
        data = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const parsed = subscribeSchema.safeParse(data);
      if (!parsed.success) return;

      const topic = chatChannelTopic(parsed.data.channelId);
      if (parsed.data.type === 'subscribe' && !subscribed.has(topic)) {
        subscribed.add(topic);
        await sub.subscribe(topic);
      } else if (parsed.data.type === 'unsubscribe' && subscribed.has(topic)) {
        subscribed.delete(topic);
        await sub.unsubscribe(topic);
      }
    });

    socket.on('close', () => {
      clearInterval(heartbeat);
      sub.off('message', onMessage);
      void sub.quit();
      void options.redis.del(presenceKey);
    });
  });
}
