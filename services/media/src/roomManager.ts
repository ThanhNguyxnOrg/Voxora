import type { Router, RouterRtpCodecCapability, Worker } from 'mediasoup/types';
import type { Redis } from 'ioredis';
import { Room } from './room.js';
import type { RoomParticipant } from './room.js';
import type { WorkerPool } from './workerPool.js';

export interface RoomRegistry {
  register(roomId: string, nodeId: string, ttlSeconds: number): Promise<void>;
  renew(roomId: string, nodeId: string, ttlSeconds: number): Promise<void>;
  remove(roomId: string, nodeId: string): Promise<void>;
}

export class RedisRoomRegistry implements RoomRegistry {
  constructor(private readonly redis: Redis) {}

  async register(roomId: string, nodeId: string, ttlSeconds: number): Promise<void> {
    const result = await this.redis.set(this.key(roomId), nodeId, 'EX', ttlSeconds, 'NX');
    if (result !== 'OK') throw new Error(`Room ${roomId} is already assigned to another media node`);
  }

  async renew(roomId: string, nodeId: string, ttlSeconds: number): Promise<void> {
    await this.redis.eval(
      "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('EXPIRE', KEYS[1], ARGV[2]) else return 0 end",
      1,
      this.key(roomId),
      nodeId,
      String(ttlSeconds),
    );
  }

  async remove(roomId: string, nodeId: string): Promise<void> {
    await this.redis.eval(
      "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
      1,
      this.key(roomId),
      nodeId,
    );
  }

  private key(roomId: string): string {
    return `room:${roomId}:node`;
  }
}

export interface RoomManagerOptions {
  workerPool: Pick<WorkerPool, 'getNextWorker'>;
  registry: RoomRegistry;
  nodeId: string;
  mediaCodecs: RouterRtpCodecCapability[];
  roomRegistryTtlSeconds?: number;
  heartbeatIntervalMs?: number;
  onActiveSpeaker?: (roomId: string, producerId: string | null, volume?: number) => void;
  createAudioLevelObserver?: (router: Router) => ReturnType<Router['createAudioLevelObserver']>;
}

export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly pendingRooms = new Map<string, Promise<Room>>();
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private closed = false;
  private readonly roomRegistryTtlSeconds: number;
  private readonly heartbeatIntervalMs: number;
  private readonly createAudioLevelObserver: NonNullable<RoomManagerOptions['createAudioLevelObserver']>;

  constructor(private readonly options: RoomManagerOptions) {
    if (!options.nodeId.trim()) throw new Error('RoomManager requires a media node id');
    this.roomRegistryTtlSeconds = options.roomRegistryTtlSeconds ?? 60;
    this.heartbeatIntervalMs = options.heartbeatIntervalMs ?? 20_000;
    if (
      !Number.isSafeInteger(this.roomRegistryTtlSeconds) || this.roomRegistryTtlSeconds < 1 ||
      !Number.isSafeInteger(this.heartbeatIntervalMs) || this.heartbeatIntervalMs < 1 ||
      this.heartbeatIntervalMs >= this.roomRegistryTtlSeconds * 1_000
    ) {
      throw new Error('Room registry heartbeat must be shorter than its positive lease TTL');
    }
    this.createAudioLevelObserver = options.createAudioLevelObserver ?? ((router) =>
      router.createAudioLevelObserver({ maxEntries: 1, threshold: -70, interval: 800 }));
  }

  async getOrCreateRoom(roomId: string, opts: { e2eeEnabled: boolean }): Promise<Room> {
    if (this.closed) throw new Error('RoomManager is closed');
    if (!roomId.trim()) throw new Error('roomId is required');

    const existing = this.rooms.get(roomId);
    if (existing) return this.assertRoomMode(existing, opts.e2eeEnabled);

    const pending = this.pendingRooms.get(roomId);
    if (pending) return this.assertRoomMode(await pending, opts.e2eeEnabled);

    const creation = this.createRoom(roomId, opts.e2eeEnabled);
    this.pendingRooms.set(roomId, creation);

    try {
      const room = await creation;
      if (this.closed) {
        room.close();
        throw new Error('RoomManager is closed');
      }

      this.rooms.set(roomId, room);
      room.router.on('workerclose', () => {
        void this.removeRoom(roomId, room).catch((error: unknown) => {
          console.error(`Failed to remove Room ${roomId} after worker close:`, error);
        });
      });
      await this.options.registry.register(roomId, this.options.nodeId, this.roomRegistryTtlSeconds);
      if (this.closed) {
        await this.removeRoom(roomId, room);
        throw new Error('RoomManager is closed');
      }
      this.startHeartbeat();
      return room;
    } catch (error) {
      const room = this.rooms.get(roomId);
      if (room) {
        this.rooms.delete(roomId);
        room.close();
        await this.options.registry.remove(roomId, this.options.nodeId).catch((cleanupError: unknown) => {
          console.error(`Failed to clear Room ${roomId} registry entry after setup error:`, cleanupError);
        });
      }
      throw error;
    } finally {
      this.pendingRooms.delete(roomId);
    }
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getRooms(): readonly Room[] {
    return [...this.rooms.values()];
  }

  addParticipant(roomId: string, participant: RoomParticipant): void {
    const room = this.rooms.get(roomId);
    if (!room) throw new Error(`Room ${roomId} does not exist on this media node`);
    room.addParticipant(participant);
  }

  async leaveParticipant(roomId: string, participantId: string): Promise<void> {
    const room = this.rooms.get(roomId);
    if (!room || !room.removeParticipant(participantId)) return;
    if (room.participantCount === 0) await this.removeRoom(roomId, room);
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    if (this.heartbeat) clearInterval(this.heartbeat);
    await Promise.allSettled([...this.pendingRooms.values()]);

    const rooms = [...this.rooms.entries()];
    this.rooms.clear();
    await Promise.allSettled(rooms.map(async ([roomId, room]) => {
      room.close();
      await this.options.registry.remove(roomId, this.options.nodeId);
    }));
  }

  private async createRoom(roomId: string, e2eeEnabled: boolean): Promise<Room> {
    const worker: Worker = this.options.workerPool.getNextWorker();
    const router = await worker.createRouter({ mediaCodecs: this.options.mediaCodecs });

    try {
      const audioLevelObserver = await this.createAudioLevelObserver(router);
      return new Room(
        roomId,
        e2eeEnabled,
        router,
        audioLevelObserver,
        (producerId, volume) => this.options.onActiveSpeaker?.(roomId, producerId, volume),
      );
    } catch (error) {
      router.close();
      throw error;
    }
  }

  private assertRoomMode(room: Room, e2eeEnabled: boolean): Room {
    if (room.e2eeEnabled !== e2eeEnabled) {
      throw new Error(`Room ${room.id} already exists with a different E2EE mode`);
    }
    return room;
  }

  private async removeRoom(roomId: string, expectedRoom: Room): Promise<void> {
    if (this.rooms.get(roomId) !== expectedRoom) return;
    this.rooms.delete(roomId);
    expectedRoom.close();
    await this.options.registry.remove(roomId, this.options.nodeId);

    if (this.rooms.size === 0 && this.heartbeat) {
      clearInterval(this.heartbeat);
      this.heartbeat = undefined;
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeat) return;
    this.heartbeat = setInterval(() => {
      for (const roomId of this.rooms.keys()) {
        void this.options.registry
          .renew(roomId, this.options.nodeId, this.roomRegistryTtlSeconds)
          .catch((error: unknown) => console.error(`Failed to renew Room ${roomId} registry lease:`, error));
      }
    }, this.heartbeatIntervalMs);
    this.heartbeat.unref();
  }
}
