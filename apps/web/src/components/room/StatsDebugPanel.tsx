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

  return (
    <aside
      aria-label="WebRTC connection diagnostics"
      className="w-80 shrink-0 rounded-xl border border-white/10 bg-[#121821] p-4 text-sm text-slate-100 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h2 className="font-semibold tracking-tight">Signal Map</h2>
          <p className="text-xs text-slate-400">Live RTCPeerConnection telemetry</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close diagnostics panel"
          className="min-h-9 min-w-9 rounded-lg border border-white/10 px-2 text-xs text-slate-300 hover:bg-white/5"
        >
          Close
        </button>
      </div>

      {/* ICE Route Indicator */}
      <div className="mt-4 rounded-lg border border-white/10 bg-[#0b0f14] p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-slate-400">ICE Route</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              stats?.isRelayed
                ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30'
                : 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30'
            }`}
          >
            {routeLabel}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
          <span>Client</span>
          <span className="mx-2 h-px flex-1 bg-white/20" />
          <span>{stats?.isRelayed ? 'coturn' : 'STUN'}</span>
          <span className="mx-2 h-px flex-1 bg-white/20" />
          <span>SFU</span>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
        <Metric label="State" value={connectionState} />
        <Metric label="E2EE" value={e2eeEnabled ? 'Active' : 'Off'} />
        <Metric label="RTT" value={stats?.rttMs != null ? `${stats.rttMs} ms` : '—'} />
        <Metric label="Jitter" value={stats?.jitterMs != null ? `${stats.jitterMs} ms` : '—'} />
        <Metric
          label="Packet Loss"
          value={stats?.packetLossPercent != null ? `${stats.packetLossPercent}%` : '—'}
        />
        <Metric label="Codec" value={stats?.codec ?? '—'} />
        <Metric label="Downlink" value={stats ? `${stats.inboundBitrateKbps} kbps` : '—'} />
        <Metric label="Uplink" value={stats ? `${stats.outboundBitrateKbps} kbps` : '—'} />
        <Metric
          label="Resolution"
          value={
            stats?.frameWidth && stats?.frameHeight
              ? `${stats.frameWidth}×${stats.frameHeight}`
              : '—'
          }
        />
        <Metric
          label="FPS"
          value={stats?.framesPerSecond != null ? `${Math.round(stats.framesPerSecond)}` : '—'}
        />
      </dl>
    </aside>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#0b0f14] px-3 py-2">
      <dt className="text-[11px] uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-mono text-sm text-slate-100">{value}</dd>
    </div>
  );
}
