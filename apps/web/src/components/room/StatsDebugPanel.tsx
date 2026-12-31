'use client';

import type { RoomStatsSnapshot } from '@/lib/useRoomStats';

interface StatsDebugPanelProps {
  stats: RoomStatsSnapshot | null;
  connectionState: 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
  e2eeEnabled: boolean;
  onClose: () => void;
}

export function StatsDebugPanel({
  stats,
  connectionState,
  e2eeEnabled,
  onClose,
}: StatsDebugPanelProps) {
  const routeLabel = stats?.isRelayed
    ? 'TURN Relay'
    : stats?.candidateType === 'srflx'
      ? 'STUN (srflx)'
      : stats?.candidateType === 'host'
        ? 'Direct (host)'
        : 'Negotiating';

  const middleNode = stats?.isRelayed ? 'coturn' : 'STUN';

  const rows: Array<{ label: string; value: string }> = [
    { label: 'State', value: connectionState },
    { label: 'Route', value: routeLabel },
    { label: 'E2EE', value: e2eeEnabled ? 'Active' : 'Off' },
    { label: 'RTT', value: stats?.rttMs != null ? `${stats.rttMs} ms` : '—' },
    { label: 'Jitter', value: stats?.jitterMs != null ? `${stats.jitterMs} ms` : '—' },
    { label: 'Loss', value: stats?.packetLossPercent != null ? `${stats.packetLossPercent}%` : '—' },
    { label: 'Codec', value: stats?.codec ?? '—' },
    { label: 'Downlink', value: stats ? `${stats.inboundBitrateKbps} kbps` : '—' },
    { label: 'Uplink', value: stats ? `${stats.outboundBitrateKbps} kbps` : '—' },
    {
      label: 'Resolution',
      value:
        stats?.frameWidth && stats?.frameHeight
          ? `${stats.frameWidth}×${stats.frameHeight}`
          : '—',
    },
    {
      label: 'Frame Rate',
      value: stats?.framesPerSecond != null ? `${Math.round(stats.framesPerSecond)} fps` : '—',
    },
  ];

  return (
    <aside
      aria-label="WebRTC connection diagnostics"
      className="flex w-80 shrink-0 flex-col border-l border-[#d9d5cc] bg-[#f4f2ed] px-6 py-5 text-[#141413]"
    >
      <div className="flex items-center justify-between pb-4">
        <h2 className="text-sm font-semibold tracking-tight">Signal Map</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close diagnostics panel"
          className="hw-btn min-h-9 rounded-lg px-2.5 text-xs font-medium text-[#59564e] hover:bg-[#eceae3] hover:text-[#141413]"
        >
          Close
        </button>
      </div>

      {/* Flat geometric route diagram */}
      <div className="border-y border-[#d9d5cc] py-6">
        <div className="flex items-center justify-between px-1">
          <Node label="Client" active={connectionState === 'connected'} />
          <Connector dashed={connectionState !== 'connected'} />
          <Node label={middleNode} warn={Boolean(stats?.isRelayed)} active={connectionState === 'connected'} />
          <Connector dashed={connectionState !== 'connected'} />
          <Node label="SFU" active={connectionState === 'connected'} />
        </div>
      </div>

      {/* Flat ruled telemetry ledger — zero nested card boxes */}
      <dl className="divide-y divide-[#d9d5cc] text-[13px]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between py-2.5">
            <dt className="text-[#59564e]">{row.label}</dt>
            <dd className="font-mono-data font-medium text-[#141413]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

function Node({
  label,
  active,
  warn,
}: {
  label: string;
  active?: boolean;
  warn?: boolean;
}) {
  const dotClass = warn
    ? 'bg-[#c9410e]'
    : active
      ? 'bg-[#1b6b50]'
      : 'bg-[#b9b4a8]';

  return (
    <div className="flex flex-col items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} aria-hidden="true" />
      <span className="text-xs font-medium text-[#141413]">{label}</span>
    </div>
  );
}

function Connector({ dashed }: { dashed?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`mx-2 mb-5 h-px flex-1 ${
        dashed ? 'border-t border-dashed border-[#b9b4a8]' : 'bg-[#141413]/35'
      }`}
    />
  );
}
