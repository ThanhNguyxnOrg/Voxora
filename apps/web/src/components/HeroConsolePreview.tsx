'use client';

import { useState } from 'react';
import { Mic, MicOff, Radio, ShieldCheck, Video } from 'lucide-react';

type RouteMode = 'stun' | 'turn';

export function HeroConsolePreview() {
  const [route, setRoute] = useState<RouteMode>('stun');
  const [muted, setMuted] = useState(false);
  const [e2ee, setE2ee] = useState(false);

  const telemetry =
    route === 'stun'
      ? {
          middle: 'STUN',
          label: 'Direct · srflx',
          rtt: '19 ms',
          jitter: '2.4 ms',
          loss: '0.0%',
          codec: 'VP9',
          downlink: '2.4 Mbps',
          uplink: '1.5 Mbps',
        }
      : {
          middle: 'coturn',
          label: 'TURN Relay',
          rtt: '42 ms',
          jitter: '4.8 ms',
          loss: '0.2%',
          codec: 'H264',
          downlink: '1.8 Mbps',
          uplink: '1.1 Mbps',
        };

  return (
    <div className="hero-enter overflow-hidden rounded-2xl border border-[#d9d5cc] bg-[#eceae3] shadow-[0_18px_50px_rgba(20,20,19,0.06)]">
      {/* Console titlebar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d9d5cc] bg-[#f4f2ed] px-5 py-3 text-xs">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#141413]">
            <span className="h-2 w-2 rounded-full bg-[#c9410e]" aria-hidden="true" />
            Interactive Preview · demo-room
          </span>
          <span className="hidden text-[#b9b4a8] sm:inline">|</span>
          <span className="font-mono-data hidden text-[#59564e] sm:inline">
            mediasoup SFU · {telemetry.label}
          </span>
        </div>

        {/* Route toggle buttons so visitors feel real ICE switching */}
        <div
          role="group"
          aria-label="Simulate ICE route"
          className="inline-flex rounded-lg border border-[#d9d5cc] bg-[#eceae3] p-0.5"
        >
          <button
            type="button"
            onClick={() => setRoute('stun')}
            aria-pressed={route === 'stun'}
            className={`hw-btn min-h-7 rounded-md px-2.5 text-[11px] font-medium ${
              route === 'stun'
                ? 'bg-white text-[#141413] shadow-[0_1px_2px_rgba(20,20,19,0.08)]'
                : 'text-[#59564e] hover:text-[#141413]'
            }`}
          >
            STUN
          </button>
          <button
            type="button"
            onClick={() => setRoute('turn')}
            aria-pressed={route === 'turn'}
            className={`hw-btn min-h-7 rounded-md px-2.5 text-[11px] font-medium ${
              route === 'turn'
                ? 'bg-white text-[#141413] shadow-[0_1px_2px_rgba(20,20,19,0.08)]'
                : 'text-[#59564e] hover:text-[#141413]'
            }`}
          >
            TURN Relay
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Left stage */}
        <div className="flex flex-col justify-between p-5 lg:col-span-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className={`relative flex min-h-56 flex-col justify-between rounded-xl border bg-[#f4f2ed] p-4 transition-colors ${
                muted ? 'border-[#d9d5cc]' : 'border-[#c9410e]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#141413]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${muted ? 'bg-[#b9b4a8]' : 'bg-[#c9410e]'}`}
                    aria-hidden="true"
                  />
                  Host
                </span>
                {muted ? (
                  <span className="text-[#59564e]">Muted</span>
                ) : (
                  <WaveformBars />
                )}
              </div>

              <div className="my-6 flex flex-col items-center gap-2">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d9d5cc] bg-white text-lg font-semibold tracking-tight text-[#141413]">
                  MT
                </span>
                <span className="font-mono-data text-[11px] text-[#59564e]">
                  {route === 'stun' ? '1280×720 · 30 fps' : '640×360 · 30 fps'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#59564e]">
                <span>{e2ee ? 'AES-GCM Encrypted' : 'SRTP / DTLS'}</span>
                <span className="font-mono-data">r2 · r1 · r0</span>
              </div>
            </div>

            <div className="relative flex min-h-56 flex-col justify-between rounded-xl border border-[#d9d5cc] bg-[#f4f2ed] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#141413]">Guest</span>
                <span className="text-[#59564e]">Admitted</span>
              </div>

              <div className="my-6 flex flex-col items-center gap-2">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d9d5cc] bg-white text-lg font-semibold tracking-tight text-[#141413]">
                  EP
                </span>
                <span className="font-mono-data text-[11px] text-[#59564e]">
                  {e2ee ? 'Key rotation v2' : 'Scoped room-join JWT'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#59564e]">
                <span>Waiting room verified</span>
                <span className="font-mono-data">opus · 48kHz</span>
              </div>
            </div>
          </div>

          {/* Interactive mini hardware dock */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d9d5cc] bg-[#f4f2ed] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((v) => !v)}
                aria-pressed={!muted}
                className={`hw-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                  muted
                    ? 'border-[#141413] bg-[#141413] text-[#f4f2ed]'
                    : 'border-[#d9d5cc] bg-white text-[#141413] hover:border-[#b9b4a8]'
                }`}
              >
                {muted ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{muted ? 'Muted' : 'Mic On'}</span>
              </button>
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#d9d5cc] bg-white px-3 text-xs font-medium text-[#141413]">
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Simulcast</span>
              </span>
              <button
                type="button"
                onClick={() => setE2ee((v) => !v)}
                aria-pressed={e2ee}
                className={`hw-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium ${
                  e2ee
                    ? 'border-[#1b6b50] bg-[#1b6b50] text-white'
                    : 'border-[#d9d5cc] bg-white text-[#141413] hover:border-[#b9b4a8]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{e2ee ? 'E2EE On' : 'E2EE Off'}</span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#59564e]">
              <Radio className="h-3.5 w-3.5 text-[#c9410e]" aria-hidden="true" />
              {e2ee ? 'Server egress blocked' : 'LL-HLS egress available'}
            </span>
          </div>
        </div>

        {/* Right Signal Map inspector */}
        <div className="border-t border-[#d9d5cc] bg-[#f4f2ed] p-5 lg:col-span-4 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold tracking-tight text-[#141413]">Signal Map</h2>
            <span
              className={`font-mono-data text-[11px] font-medium ${
                route === 'turn' ? 'text-[#c9410e]' : 'text-[#1b6b50]'
              }`}
            >
              {telemetry.label}
            </span>
          </div>

          {/* Crisp SVG signal path with animated pulse */}
          <div className="my-5 border-y border-[#d9d5cc] py-5">
            <svg
              viewBox="0 0 280 56"
              className="w-full"
              role="img"
              aria-label={`ICE route diagram: Client to ${telemetry.middle} to SFU`}
            >
              <line
                x1="36"
                y1="20"
                x2="140"
                y2="20"
                stroke={route === 'turn' ? '#c9410e' : '#1b6b50'}
                strokeWidth="1.5"
                strokeDasharray={route === 'turn' ? '4 4' : undefined}
              />
              <line
                x1="140"
                y1="20"
                x2="244"
                y2="20"
                stroke={route === 'turn' ? '#c9410e' : '#1b6b50'}
                strokeWidth="1.5"
                strokeDasharray={route === 'turn' ? '4 4' : undefined}
              />

              {/* Moving signal packet dot */}
              <circle r="3" cy="20" fill={route === 'turn' ? '#c9410e' : '#1b6b50'}>
                <animate
                  attributeName="cx"
                  values="36;244"
                  dur={route === 'turn' ? '2.4s' : '1.4s'}
                  repeatCount="indefinite"
                />
              </circle>

              <circle cx="36" cy="20" r="5" fill="#141413" />
              <circle
                cx="140"
                cy="20"
                r="5"
                fill={route === 'turn' ? '#c9410e' : '#1b6b50'}
              />
              <circle cx="244" cy="20" r="5" fill="#141413" />

              <text x="36" y="44" textAnchor="middle" fontSize="11" fill="#141413" fontWeight="500">
                Client
              </text>
              <text x="140" y="44" textAnchor="middle" fontSize="11" fill="#141413" fontWeight="500">
                {telemetry.middle}
              </text>
              <text x="244" y="44" textAnchor="middle" fontSize="11" fill="#141413" fontWeight="500">
                SFU
              </text>
            </svg>
          </div>

          <dl className="divide-y divide-[#d9d5cc] text-xs">
            <Row label="RTT" value={telemetry.rtt} />
            <Row label="Jitter" value={telemetry.jitter} />
            <Row label="Packet Loss" value={telemetry.loss} />
            <Row label="Codec" value={telemetry.codec} />
            <Row label="Downlink" value={telemetry.downlink} />
            <Row label="Uplink" value={telemetry.uplink} />
          </dl>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between py-2">
      <dt className="text-[#59564e]">{label}</dt>
      <dd className="font-mono-data font-medium text-[#141413]">{value}</dd>
    </div>
  );
}

function WaveformBars() {
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-label="Speaking">
      <span className="w-[2px] animate-pulse rounded-full bg-[#c9410e]" style={{ height: '45%' }} />
      <span className="w-[2px] animate-pulse rounded-full bg-[#c9410e]" style={{ height: '100%', animationDelay: '120ms' }} />
      <span className="w-[2px] animate-pulse rounded-full bg-[#c9410e]" style={{ height: '65%', animationDelay: '240ms' }} />
      <span className="w-[2px] animate-pulse rounded-full bg-[#c9410e]" style={{ height: '35%', animationDelay: '80ms' }} />
    </span>
  );
}
