import { describe, expect, it } from 'vitest';
import { createMediaMetrics } from '../metrics.js';

describe('media metrics', () => {
  it('registers process and media-plane metrics in the Prometheus registry', async () => {
    const metrics = createMediaMetrics();
    metrics.activeRooms.set(2);
    metrics.workerRestarts.inc();

    const output = await metrics.registry.metrics();

    expect(output).toContain('voxora_media_active_rooms 2');
    expect(output).toContain('voxora_media_worker_restarts_total 1');
    expect(output).toContain('process_cpu_user_seconds_total');
  });
});
