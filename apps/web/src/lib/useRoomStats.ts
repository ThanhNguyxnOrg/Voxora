export type IceCandidateType = 'host' | 'srflx' | 'prflx' | 'relay' | 'unknown';

export interface RoomStatsSnapshot {
  rttMs: number | null;
  jitterMs: number | null;
  packetLossPercent: number | null;
  inboundBitrateKbps: number;
  outboundBitrateKbps: number;
  candidateType: IceCandidateType;
  isRelayed: boolean;
  codec: string | null;
  frameWidth: number | null;
  frameHeight: number | null;
  framesPerSecond: number | null;
  timestamp: number;
}

export interface PreviousByteCounters {
  inboundBytes: number;
  outboundBytes: number;
  timestamp: number;
}

type StatRecord = Record<string, unknown> & { id?: string; type?: string; timestamp?: number };

export function parseRtcStats(
  stats: Iterable<StatRecord>,
  previous?: PreviousByteCounters,
): { snapshot: RoomStatsSnapshot; counters: PreviousByteCounters } {
  const byId = new Map<string, StatRecord>();
  let selectedPair: StatRecord | undefined;
  let inboundBytes = 0;
  let outboundBytes = 0;
  let packetsReceived = 0;
  let packetsLost = 0;
  let jitterSec: number | null = null;
  let frameWidth: number | null = null;
  let frameHeight: number | null = null;
  let framesPerSecond: number | null = null;
  let codecId: string | null = null;
  let timestamp = 0;

  for (const stat of stats) {
    if (typeof stat.id === 'string') byId.set(stat.id, stat);
    if (typeof stat.timestamp === 'number' && stat.timestamp > timestamp) {
      timestamp = stat.timestamp;
    }

    if (stat.type === 'candidate-pair' && (stat.selected === true || stat.nominated === true && stat.state === 'succeeded')) {
      if (!selectedPair || stat.selected === true) {
        selectedPair = stat;
      }
    }

    if (stat.type === 'inbound-rtp' && (stat.kind === 'video' || stat.kind === 'audio')) {
      if (typeof stat.bytesReceived === 'number') inboundBytes += stat.bytesReceived;
      if (typeof stat.packetsReceived === 'number') packetsReceived += stat.packetsReceived;
      if (typeof stat.packetsLost === 'number') packetsLost += Math.max(0, stat.packetsLost);
      if (stat.kind === 'video') {
        if (typeof stat.frameWidth === 'number') frameWidth = stat.frameWidth;
        if (typeof stat.frameHeight === 'number') frameHeight = stat.frameHeight;
        if (typeof stat.framesPerSecond === 'number') framesPerSecond = stat.framesPerSecond;
        if (typeof stat.codecId === 'string') codecId = stat.codecId;
      }
      if (typeof stat.jitter === 'number') {
        jitterSec = jitterSec === null ? stat.jitter : Math.max(jitterSec, stat.jitter);
      }
    }

    if (stat.type === 'outbound-rtp' && (stat.kind === 'video' || stat.kind === 'audio')) {
      if (typeof stat.bytesSent === 'number') outboundBytes += stat.bytesSent;
    }
  }

  let candidateType: IceCandidateType = 'unknown';
  let rttMs: number | null = null;
  if (selectedPair) {
    if (typeof selectedPair.currentRoundTripTime === 'number') {
      rttMs = Math.round(selectedPair.currentRoundTripTime * 1000);
    }
    const localId = typeof selectedPair.localCandidateId === 'string' ? selectedPair.localCandidateId : undefined;
    const localCandidate = localId ? byId.get(localId) : undefined;
    const rawType = localCandidate?.candidateType;
    if (rawType === 'host' || rawType === 'srflx' || rawType === 'prflx' || rawType === 'relay') {
      candidateType = rawType;
    }
  }

  let codec: string | null = null;
  if (codecId) {
    const codecStat = byId.get(codecId);
    if (typeof codecStat?.mimeType === 'string') {
      codec = codecStat.mimeType.split('/')[1] ?? codecStat.mimeType;
    }
  }

  if (timestamp === 0) timestamp = Date.now();

  let inboundBitrateKbps = 0;
  let outboundBitrateKbps = 0;
  if (previous && timestamp > previous.timestamp) {
    const dtSec = (timestamp - previous.timestamp) / 1000;
    if (dtSec > 0) {
      inboundBitrateKbps = Math.max(0, Math.round(((inboundBytes - previous.inboundBytes) * 8) / (dtSec * 1000)));
      outboundBitrateKbps = Math.max(0, Math.round(((outboundBytes - previous.outboundBytes) * 8) / (dtSec * 1000)));
    }
  }

  const totalPackets = packetsReceived + packetsLost;
  const packetLossPercent = totalPackets > 0 ? Number(((packetsLost / totalPackets) * 100).toFixed(2)) : 0;

  return {
    snapshot: {
      rttMs,
      jitterMs: jitterSec === null ? null : Number((jitterSec * 1000).toFixed(1)),
      packetLossPercent,
      inboundBitrateKbps,
      outboundBitrateKbps,
      candidateType,
      isRelayed: candidateType === 'relay',
      codec,
      frameWidth,
      frameHeight,
      framesPerSecond,
      timestamp,
    },
    counters: { inboundBytes, outboundBytes, timestamp },
  };
}
