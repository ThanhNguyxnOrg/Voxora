import { describe, expect, it } from 'vitest';
import { EgressManager } from '../egressManager.js';

describe('EgressManager lifecycle', () => {
  it('returns undefined when no egress job is active for a room', () => {
    const manager = new EgressManager();
    expect(manager.getActiveJob('room-empty', 'recording')).toBeUndefined();
    expect(manager.getActiveJob('room-empty', 'broadcast')).toBeUndefined();
  });

  it('throws not_found when stopping a non-existent egress job', async () => {
    const manager = new EgressManager();
    await expect(manager.stop('room-empty', 'recording')).rejects.toMatchObject({
      code: 'not_found',
    });
    await expect(manager.stop('room-empty', 'broadcast')).rejects.toMatchObject({
      code: 'not_found',
    });
  });

  it('forbids both recording and broadcast when e2eeEnabled is true', async () => {
    const manager = new EgressManager();
    const audioTrack = {
      kind: 'audio' as const,
      port: 5004,
      payloadType: 111,
      codecName: 'opus',
      clockRate: 48_000,
      channels: 2,
    };

    await expect(
      manager.start({
        roomId: 'room-e2ee',
        mode: 'recording',
        e2eeEnabled: true,
        tracks: [audioTrack],
        outputDir: '/tmp/voxora-test',
      }),
    ).rejects.toMatchObject({ code: 'e2ee_forbidden' });

    await expect(
      manager.start({
        roomId: 'room-e2ee',
        mode: 'broadcast',
        e2eeEnabled: true,
        tracks: [audioTrack],
        outputDir: '/tmp/voxora-test',
      }),
    ).rejects.toMatchObject({ code: 'e2ee_forbidden' });
  });
});
