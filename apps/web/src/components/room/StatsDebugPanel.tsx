'use client';

import type { RoomStatsSnapshot } from '@/lib/useRoomStats';

export type SimulcastSelection = 'auto' | 'r2' | 'r1' | 'r0';

interface StatsDebugPanelProps {
  stats: RoomStatsSnapshot | null;
  connectionState: 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
  e2eeEnabled: boolean;
  simulcastLayer?: SimulcastSelection;
  onSelectSimulcastLayer?: (layer: SimulcastSelection) => void;
  onClose: () => void;
}

export function StatsDebugPanel({
  stats,
  connectionState,
  e2eeEnabled,
  simulcastLayer = 'auto',
  onSelectSimulcastLayer,
  onClose,
}: StatsDebugPanelProps) {
  const isConnected = connectionState === 'connected';
  const isRelayed = Boolean(stats?.isRelayed);
  const routeLabel = isRelayed
    ? 'TURN Relay'
    : stats?.candidateType === 'srflx'
      ? 'STUN (srflx)'
      : stats?.candidateType === 'host'
        ? 'Direct (host)'
        : isConnected
          ? 'Connected'
          : 'Negotiating';

  const middleNode = isRelayed ? 'coturn' : 'STUN';
  const routeStroke = isRelayed ? '#c9410e' : isConnected ? '#1b6b50' : '#b9b4a8';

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

  const layerOptions: Array<{ value: SimulcastSelection; label: string }> = [
    { value: 'auto', label: 'Auto' },
    { value: 'r2', label: 'r2' },
    { value: 'r1', label: 'r1' },
    { value: 'r0', label: 'r0' },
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

      {/* Crisp SVG ICE route diagram */}
      <div className="border-y border-[#d9d5cc] py-5">
        <svg
          viewBox="0 0 260 52"
          className="w-full"
          role="img"
          aria-label={`ICE route: Client to ${middleNode} to SFU`}
        >
          <line
            x1="28"
            y1="18"
            x2="130"
            y2="18"
            stroke={routeStroke}
            strokeWidth="1.5"
            strokeDasharray={isConnected && !isRelayed ? undefined : '4 4'}
          />
          <line
            x1="130"
            y1="18"
            x2="232"
            y2="18"
            stroke={routeStroke}
            strokeWidth="1.5"
            strokeDasharray={isConnected && !isRelayed ? undefined : '4 4'}
          />

          {isConnected && (
            <circle r="3" cy="18" fill={routeStroke}>
              <animate
                attributeName="cx"
                values="28;232"
                dur={isRelayed ? '2.4s' : '1.4s'}
                repeatCount="indefinite"
              />
            </circle>
          )}

          <circle cx="28" cy="18" r="4.5" fill={isConnected ? '#141413' : '#b9b4a8'} />
          <circle cx="130" cy="18" r="4.5" fill={routeStroke} />
          <circle cx="232" cy="18" r="4.5" fill={isConnected ? '#141413' : '#b9b4a8'} />

          <text x="28" y="42" textAnchor="middle" fontSize="11" fill="#141413" fontWeight="500">
            Client
          </text>
          <text x="130" y="42" textAnchor="middle" fontSize="11" fill="#141413" fontWeight="500">
            {middleNode}
          </text>
          <text x="232" y="42" textAnchor="middle" fontSize="11" fill="#141413" fontWeight="500">
            SFU
          </text>
        </svg>
      </div>

      {/* Simulcast layer selector */}
      {onSelectSimulcastLayer && (
        <div className="border-b border-[#d9d5cc] py-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs text-[#59564e]">Preferred Simulcast Layer</span>
            <span className="font-mono-data text-[11px] text-[#59564e]">
              {simulcastLayer === 'auto'
                ? 'Adaptive'
                : simulcastLayer === 'r2'
                  ? '720p'
                  : simulcastLayer === 'r1'
                    ? '360p'
                    : '180p'}
            </span>
          </div>
          <div
            role="group"
            aria-label="Preferred simulcast layer"
            className="grid grid-cols-4 gap-1 rounded-lg border border-[#d9d5cc] bg-[#eceae3] p-0.5"
          >
            {layerOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSelectSimulcastLayer(opt.value)}
                aria-pressed={simulcastLayer === opt.value}
                className={`hw-btn min-h-8 rounded-md text-xs font-medium ${
                  simulcastLayer === opt.value
                    ? 'bg-white text-[#141413] shadow-[0_1px_2px_rgba(20,20,19,0.08)]'
                    : 'text-[#59564e] hover:text-[#141413]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Flat ruled telemetry ledger */}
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
