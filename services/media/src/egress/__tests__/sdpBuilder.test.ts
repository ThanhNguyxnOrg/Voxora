import { describe, expect, it } from 'vitest';
import {
  buildEgressSdp,
  buildLlHlsFfmpegArgs,
  buildRecordingFfmpegArgs,
} from '../sdpBuilder.js';
import { EgressError, EgressManager } from '../egressManager.js';

describe('egress sdpBuilder', () => {
  it('builds a valid SDP for audio and video PlainTransports', () => {
    const sdp = buildEgressSdp({
      sessionId: '12345',
      address: '127.0.0.1',
      tracks: [
        { kind: 'audio', port: 5004, payloadType: 111, codecName: 'opus', clockRate: 48000, channels: 2 },
        { kind: 'video', port: 5006, payloadType: 96, codecName: 'VP8', clockRate: 90000, fmtp: 'x-google-start-bitrate=1000' },
      ],
    });

    expect(sdp).toContain('v=0');
    expect(sdp).toContain('o=- 12345 1 IN IP4 127.0.0.1');
    expect(sdp).toContain('m=audio 5004 RTP/AVP 111');
    expect(sdp).toContain('a=rtpmap:111 opus/48000/2');
    expect(sdp).toContain('m=video 5006 RTP/AVP 96');
    expect(sdp).toContain('a=rtpmap:96 VP8/90000');
    expect(sdp).toContain('a=fmtp:96 x-google-start-bitrate=1000');
  });

  it('rejects empty track lists', () => {
    expect(() => buildEgressSdp({ tracks: [] })).toThrow();
  });

  it('builds FFmpeg args for MP4 recording and LL-HLS broadcast', () => {
    const recArgs = buildRecordingFfmpegArgs('/tmp/in.sdp', '/tmp/out.mp4');
    expect(recArgs).toContain('/tmp/in.sdp');
    expect(recArgs).toContain('+faststart');
    expect(recArgs).toContain('/tmp/out.mp4');

    const hlsArgs = buildLlHlsFfmpegArgs('/tmp/in.sdp', '/tmp/hls');
    expect(hlsArgs).toContain('hls');
    expect(hlsArgs).toContain('fmp4');
    expect(hlsArgs).toContain('/tmp/hls/index.m3u8');
  });
});

describe('EgressManager', () => {
  it('hard-blocks recording and broadcast when E2EE is enabled', async () => {
    const manager = new EgressManager();
    await expect(
      manager.start({
        roomId: 'room-1',
        mode: 'recording',
        e2eeEnabled: true,
        tracks: [{ kind: 'audio', port: 5004, payloadType: 111, codecName: 'opus', clockRate: 48000, channels: 2 }],
        outputDir: '/tmp/voxora-test-egress',
      }),
    ).rejects.toMatchObject<Partial<EgressError>>({ code: 'e2ee_forbidden' });

    await expect(
      manager.start({
        roomId: 'room-1',
        mode: 'broadcast',
        e2eeEnabled: true,
        tracks: [{ kind: 'video', port: 5006, payloadType: 96, codecName: 'VP8', clockRate: 90000 }],
        outputDir: '/tmp/voxora-test-egress',
      }),
    ).rejects.toMatchObject<Partial<EgressError>>({ code: 'e2ee_forbidden' });
  });
});
