import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  buildEgressSdp,
  buildLlHlsFfmpegArgs,
  buildRecordingFfmpegArgs,
  type EgressRtpTrack,
} from './sdpBuilder.js';

export type EgressMode = 'recording' | 'broadcast';

export interface ActiveEgressJob {
  id: string;
  roomId: string;
  mode: EgressMode;
  sdpPath: string;
  outputPath: string;
  startedAt: Date;
  process: ChildProcess;
}

export class EgressError extends Error {
  readonly code: 'e2ee_forbidden' | 'already_active' | 'not_found';

  constructor(code: EgressError['code'], message: string) {
    super(message);
    this.code = code;
    this.name = 'EgressError';
  }
}

export interface StartEgressOptions {
  roomId: string;
  mode: EgressMode;
  e2eeEnabled: boolean;
  tracks: EgressRtpTrack[];
  outputDir: string;
  ffmpegBinary?: string;
}

export class EgressManager {
  private readonly jobs = new Map<string, ActiveEgressJob>();

  private jobKey(roomId: string, mode: EgressMode): string {
    return `${roomId}:${mode}`;
  }

  getActiveJob(roomId: string, mode: EgressMode): ActiveEgressJob | undefined {
    return this.jobs.get(this.jobKey(roomId, mode));
  }

  async start(options: StartEgressOptions): Promise<ActiveEgressJob> {
    if (options.e2eeEnabled) {
      throw new EgressError(
        'e2ee_forbidden',
        `Server-side ${options.mode} is disabled when E2EE is enabled`,
      );
    }

    const key = this.jobKey(options.roomId, options.mode);
    if (this.jobs.has(key)) {
      throw new EgressError('already_active', `A ${options.mode} job is already running for this room`);
    }

    const id = randomUUID();
    await mkdir(options.outputDir, { recursive: true });

    const sdpPath = join(tmpdir(), `voxora-egress-${id}.sdp`);
    const sdp = buildEgressSdp({ sessionId: id.replaceAll('-', '').slice(0, 12), tracks: options.tracks });
    await writeFile(sdpPath, sdp, 'utf8');

    const outputPath =
      options.mode === 'recording'
        ? join(options.outputDir, `${options.roomId}-${id}.mp4`)
        : join(options.outputDir, 'index.m3u8');

    const args =
      options.mode === 'recording'
        ? buildRecordingFfmpegArgs(sdpPath, outputPath)
        : buildLlHlsFfmpegArgs(sdpPath, options.outputDir);

    const child = spawn(options.ffmpegBinary ?? 'ffmpeg', args, {
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    const job: ActiveEgressJob = {
      id,
      roomId: options.roomId,
      mode: options.mode,
      sdpPath,
      outputPath,
      startedAt: new Date(),
      process: child,
    };

    child.once('exit', () => {
      this.jobs.delete(key);
      void unlink(sdpPath).catch(() => undefined);
    });

    this.jobs.set(key, job);
    return job;
  }

  async stop(roomId: string, mode: EgressMode): Promise<ActiveEgressJob> {
    const key = this.jobKey(roomId, mode);
    const job = this.jobs.get(key);
    if (!job) {
      throw new EgressError('not_found', `No active ${mode} job for this room`);
    }

    this.jobs.delete(key);
    if (!job.process.killed) {
      job.process.kill('SIGINT');
    }
    await unlink(job.sdpPath).catch(() => undefined);
    return job;
  }
}
