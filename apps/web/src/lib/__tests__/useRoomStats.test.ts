import { describe, expect, it } from 'vitest';
import { parseRtcStats } from '../useRoomStats.js';

describe('parseRtcStats', () => {
  it('extracts RTT, jitter, packet loss, codec, and TURN relay state', () => {
    const report = [
      { id: 'cand-local', type: 'local-candidate', candidateType: 'relay' },
      { id: 'pair-1', type: 'candidate-pair', selected: true, localCandidateId: 'cand-local', currentRoundTripTime: 0.042 },
      { id: 'codec-vp8', type: 'codec', mimeType: 'video/VP8' },
      {
        id: 'in-video',
        type: 'inbound-rtp',
        kind: 'video',
        bytesReceived: 125_000,
        packetsReceived: 98,
        packetsLost: 2,
        jitter: 0.0085,
        frameWidth: 1280,
        frameHeight: 720,
        framesPerSecond: 30,
        codecId: 'codec-vp8',
        timestamp: 2000,
      },
      { id: 'out-video', type: 'outbound-rtp', kind: 'video', bytesSent: 250_000, timestamp: 2000 },
    ];

    const { snapshot } = parseRtcStats(report, {
      inboundBytes: 0,
      outboundBytes: 0,
      timestamp: 1000,
    });

    expect(snapshot.rttMs).toBe(42);
    expect(snapshot.jitterMs).toBe(8.5);
    expect(snapshot.packetLossPercent).toBe(2);
    expect(snapshot.inboundBitrateKbps).toBe(1000);
    expect(snapshot.outboundBitrateKbps).toBe(2000);
    expect(snapshot.candidateType).toBe('relay');
    expect(snapshot.isRelayed).toBe(true);
    expect(snapshot.codec).toBe('VP8');
    expect(snapshot.frameWidth).toBe(1280);
    expect(snapshot.frameHeight).toBe(720);
  });

  it('reports host candidate as not relayed', () => {
    const { snapshot } = parseRtcStats([
      { id: 'cand-host', type: 'local-candidate', candidateType: 'host' },
      { id: 'pair-host', type: 'candidate-pair', nominated: true, state: 'succeeded', localCandidateId: 'cand-host', currentRoundTripTime: 0.004 },
    ]);

    expect(snapshot.candidateType).toBe('host');
    expect(snapshot.isRelayed).toBe(false);
    expect(snapshot.rttMs).toBe(4);
  });
});
