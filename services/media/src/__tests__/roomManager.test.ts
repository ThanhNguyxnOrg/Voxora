import { describe, expect, it, vi } from 'vitest';
import type { Worker } from 'mediasoup';
import { RoomManager } from '../roomManager.js';
import type { RoomRegistry } from '../roomManager.js';

function createHarness() {
  const observerListeners = new Map<string, (...args: unknown[]) => void>();
  const observer = {
    close: vi.fn(),
    on: vi.fn((event: string, listener: (...args: unknown[]) => void) => {
      observerListeners.set(event, listener);
      return observer;
    }),
  };
  const onActiveSpeaker = vi.fn();
  const router = {
    close: vi.fn(),
    on: vi.fn(),
    createAudioLevelObserver: vi.fn(async () => observer),
  };
  const worker = {
    createRouter: vi.fn(async () => router),
  };
  const registry: RoomRegistry & { registered: string[]; removed: string[] } = {
    registered: [],
    removed: [],
    async register(roomId) {
      this.registered.push(roomId);
    },
    async renew() {},
    async remove(roomId) {
      this.removed.push(roomId);
    },
  };
  const manager = new RoomManager({
    workerPool: { getNextWorker: () => worker as unknown as Worker },
    registry,
    nodeId: 'media-node-test',
    mediaCodecs: [],
    heartbeatIntervalMs: 30_000,
    onActiveSpeaker,
  });

  return { manager, registry, router, observer, observerListeners, onActiveSpeaker };
}

describe('RoomManager', () => {
  it('shares one Room creation when concurrent requests use the same roomId', async () => {
    const { manager, router } = createHarness();
    const [first, second] = await Promise.all([
      manager.getOrCreateRoom('room-concurrent', { e2eeEnabled: false }),
      manager.getOrCreateRoom('room-concurrent', { e2eeEnabled: false }),
    ]);

    expect(first).toBe(second);
    expect(router.createAudioLevelObserver).toHaveBeenCalledOnce();
    await manager.close();
  });

  it('reports the loudest Producer from the AudioLevelObserver and resets on silence', async () => {
    const { manager, observerListeners, onActiveSpeaker } = createHarness();
    await manager.getOrCreateRoom('room-speaker', { e2eeEnabled: false });

    observerListeners.get('volumes')?.([{ producer: { id: 'producer-1' }, volume: -18 }]);
    observerListeners.get('silence')?.();

    expect(onActiveSpeaker).toHaveBeenNthCalledWith(1, 'room-speaker', 'producer-1', -18);
    expect(onActiveSpeaker).toHaveBeenNthCalledWith(2, 'room-speaker', null, undefined);
    await manager.close();
  });

  it('evicts the previous Participant when the same User joins again', async () => {
    const { manager } = createHarness();
    const room = await manager.getOrCreateRoom('room-1', { e2eeEnabled: false });
    const previous = { id: 'participant-old', userId: 'user-1', close: vi.fn() };
    const current = { id: 'participant-new', userId: 'user-1', close: vi.fn() };

    room.addParticipant(previous);
    room.addParticipant(current);

    expect(previous.close).toHaveBeenCalledOnce();
    expect(room.participants).toEqual([current]);
    await manager.close();
  });

  it('blocks Recording and Broadcast callbacks in an E2EE Room', async () => {
    const { manager } = createHarness();
    const room = await manager.getOrCreateRoom('room-e2ee', { e2eeEnabled: true });
    const recordingStart = vi.fn(async () => undefined);
    const broadcastStart = vi.fn(async () => undefined);

    await expect(room.startRecording(recordingStart)).rejects.toThrow(/E2EE/);
    await expect(room.startBroadcast(broadcastStart)).rejects.toThrow(/E2EE/);
    expect(recordingStart).not.toHaveBeenCalled();
    expect(broadcastStart).not.toHaveBeenCalled();
    await manager.close();
  });

  it('removes and closes an empty Room after its last Participant leaves', async () => {
    const { manager, registry, router, observer } = createHarness();
    const room = await manager.getOrCreateRoom('room-cleanup', { e2eeEnabled: false });
    room.addParticipant({ id: 'participant-1', userId: 'user-1', close: vi.fn() });

    await manager.leaveParticipant('room-cleanup', 'participant-1');

    expect(manager.getRoom('room-cleanup')).toBeUndefined();
    expect(router.close).toHaveBeenCalledOnce();
    expect(observer.close).toHaveBeenCalledOnce();
    expect(registry.removed).toEqual(['room-cleanup']);
    await manager.close();
  });
});
