import { EventEmitter } from 'node:events';
import type { Worker } from 'mediasoup/types';
import { describe, expect, it, vi } from 'vitest';
import { WorkerPool } from '../workerPool.js';

class FakeWorker extends EventEmitter {
  closed = false;

  close(): void {
    this.closed = true;
    this.emit('subprocessclose');
  }
}

describe('WorkerPool', () => {
  it('distributes workers round-robin', async () => {
    const workers = [new FakeWorker(), new FakeWorker()];
    let next = 0;
    const pool = new WorkerPool({
      workerCount: workers.length,
      createWorker: async () => workers[next++] as unknown as Worker,
    });
    await pool.start();

    expect(pool.getNextWorker()).toBe(workers[0]);
    expect(pool.getNextWorker()).toBe(workers[1]);
    expect(pool.getNextWorker()).toBe(workers[0]);
    await pool.close();
  });

  it('replaces a worker after its subprocess dies', async () => {
    const workers: FakeWorker[] = [];
    const onWorkerDied = vi.fn();
    const onWorkerRestarted = vi.fn();
    const pool = new WorkerPool({
      workerCount: 1,
      createWorker: async () => {
        const worker = new FakeWorker();
        workers.push(worker);
        return worker as unknown as Worker;
      },
      onWorkerDied,
      onWorkerRestarted,
    });
    await pool.start();
    const previousWorker = pool.getNextWorker();

    (previousWorker as unknown as FakeWorker).emit('died', new Error('worker exited'));
    await vi.waitFor(() => expect(workers).toHaveLength(2));

    expect(onWorkerDied).toHaveBeenCalledOnce();
    expect(onWorkerRestarted).toHaveBeenCalledOnce();
    expect(pool.getNextWorker()).toBe(workers[1]);
    await pool.close();
  });
});
