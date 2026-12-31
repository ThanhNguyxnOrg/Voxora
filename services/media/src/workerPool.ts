import { createWorker as createMediasoupWorker } from 'mediasoup';
import type { Worker, WorkerSettings } from 'mediasoup/types';

export interface WorkerPoolOptions {
  workerCount: number;
  workerSettings?: WorkerSettings;
  createWorker?: (settings: WorkerSettings) => Promise<Worker>;
  onWorkerDied?: (workerIndex: number, error: Error) => void;
  onWorkerRestarted?: (workerIndex: number) => void;
}

export class WorkerPool {
  private readonly workers: Array<Worker | undefined>;
  private readonly createWorker: (settings: WorkerSettings) => Promise<Worker>;
  private readonly workerSettings: WorkerSettings;
  private nextWorkerIndex = 0;
  private closed = false;

  constructor(private readonly options: WorkerPoolOptions) {
    if (!Number.isSafeInteger(options.workerCount) || options.workerCount < 1) {
      throw new Error('WorkerPool requires a positive worker count');
    }

    this.workers = Array.from({ length: options.workerCount });
    this.createWorker = options.createWorker ?? createMediasoupWorker;
    this.workerSettings = options.workerSettings ?? { logLevel: 'warn' };
  }

  async start(): Promise<void> {
    if (this.closed) throw new Error('WorkerPool is closed');
    if (this.workers.some(Boolean)) return;

    try {
      for (let index = 0; index < this.workers.length; index += 1) {
        const worker = await this.createWorker(this.workerSettings);
        this.attachWorker(index, worker);
      }
    } catch (error) {
      await this.close();
      throw error;
    }
  }

  getNextWorker(): Worker {
    if (this.closed) throw new Error('WorkerPool is closed');

    for (let offset = 0; offset < this.workers.length; offset += 1) {
      const index = (this.nextWorkerIndex + offset) % this.workers.length;
      const worker = this.workers[index];
      if (worker && !worker.closed) {
        this.nextWorkerIndex = (index + 1) % this.workers.length;
        return worker;
      }
    }

    throw new Error('No mediasoup workers are available');
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    const workers = this.workers.splice(0, this.workers.length);
    await Promise.all(workers.filter((worker): worker is Worker => Boolean(worker)).map((worker) => {
      if (worker.closed) return Promise.resolve();
      return new Promise<void>((resolve) => {
        worker.once('subprocessclose', resolve);
        worker.close();
      });
    }));
  }

  private attachWorker(index: number, worker: Worker): void {
    this.workers[index] = worker;
    worker.on('died', (error) => {
      if (this.closed || this.workers[index] !== worker) return;
      this.workers[index] = undefined;
      try {
        this.options.onWorkerDied?.(index, error);
      } catch (callbackError) {
        console.error(`Worker death callback failed for worker ${index}:`, callbackError);
      }
      void this.replaceWorker(index);
    });
  }

  private async replaceWorker(index: number): Promise<void> {
    let delayMs = 250;

    while (!this.closed && !this.workers[index]) {
      try {
        const worker = await this.createWorker(this.workerSettings);
        if (this.closed) {
          worker.close();
          return;
        }
        this.attachWorker(index, worker);
        this.options.onWorkerRestarted?.(index);
        return;
      } catch (error) {
        console.error(`Failed to restart mediasoup worker ${index}:`, error);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        delayMs = Math.min(delayMs * 2, 10_000);
      }
    }
  }
}
