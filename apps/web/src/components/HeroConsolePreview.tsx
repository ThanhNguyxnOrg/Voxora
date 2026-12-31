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
          color: 'var(--accent-ok)',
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
          color: 'var(--accent-warn)',
          rtt: '42 ms',
          jitter: '4.8 ms',
          loss: '0.2%',
          codec: 'H264',
          downlink: '1.8 Mbps',
          uplink: '1.1 Mbps',
        };

  return (
    <div className="hero-enter overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-stage)]">
      {/* Window bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: telemetry.color }}
            aria-hidden="true"
          />
          <span className="font-medium text-[var(--text-primary)]">demo-room</span>
          <span className="hidden text-[var(--text-secondary)] sm:inline">·</span>
          <span className="font-mono-data hidden text-[var(--text-secondary)] sm:inline">
            {telemetry.label}
          </span>
        </div>

        <div
          role="group"
          aria-label="Simulate ICE route"
          className="inline-flex rounded-lg bg-[var(--bg-canvas)] p-0.5"
        >
          <button
            type="button"
            onClick={() => setRoute('stun')}
            aria-pressed={route === 'stun'}
            className={`hw-btn min-h-7 rounded-md px-2.5 text-[11px] font-medium ${
              route === 'stun'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            TURN Relay
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12">
        {/* Call stage */}
        <div className="flex flex-col justify-between p-4 lg:col-span-8">
          <div className="grid gap-3 sm:grid-cols-2">
            <div
              className={`relative flex min-h-56 flex-col justify-between rounded-xl border bg-[var(--bg-elevated)] p-4 transition-colors ${
                muted ? 'border-[var(--border-subtle)]' : 'border-[var(--accent-ok)]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  {muted ? (
                    <MicOff className="h-3.5 w-3.5 text-[var(--accent-danger)]" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-[var(--accent-ok)]" aria-hidden="true" />
                  )}
                  Host
                </span>
                {!muted && <WaveformBars />}
              </div>

              <div className="my-6 flex flex-col items-center gap-2">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg-surface)] text-lg font-semibold text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]">
                  MT
                </span>
                <span className="font-mono-data text-[11px] text-[var(--text-secondary)]">
                  {route === 'stun' ? '1280×720 · 30 fps' : '640×360 · 30 fps'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>{e2ee ? 'E2EE Encrypted' : 'SRTP / DTLS'}</span>
                <span className="font-mono-data">r2 · r1 · r0</span>
              </div>
            </div>

            <div className="relative flex min-h-56 flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">Guest</span>
                <span className="text-[var(--text-secondary)]">Admitted</span>
              </div>

              <div className="my-6 flex flex-col items-center gap-2">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg-surface)] text-lg font-semibold text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]">
                  EP
                </span>
                <span className="font-mono-data text-[11px] text-[var(--text-secondary)]">
                  {e2ee ? 'Key rotation v2' : 'Scoped room JWT'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Waiting room verified</span>
                <span className="font-mono-data">opus · 48kHz</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((v) => !v)}
                aria-pressed={!muted}
                className={`hw-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium ${
                  muted
                    ? 'bg-[var(--bg-elevated)] text-[var(--accent-danger)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {muted ? <MicOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Mic className="h-3.5 w-3.5 text-[var(--accent-ok)]" aria-hidden="true" />}
                <span>{muted ? 'Muted' : 'Mic On'}</span>
              </button>
              <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)]">
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Simulcast</span>
              </span>
              <button
                type="button"
                onClick={() => setE2ee((v) => !v)}
                aria-pressed={e2ee}
                className={`hw-btn inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium ${
                  e2ee
                    ? 'bg-[var(--accent-ok)] text-[#0e0f12]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{e2ee ? 'E2EE On' : 'E2EE Off'}</span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <Radio className="h-3.5 w-3.5" style={{ color: e2ee ? 'var(--accent-warn)' : 'var(--accent-ok)' }} aria-hidden="true" />
              {e2ee ? 'Server egress blocked' : 'LL-HLS egress ready'}
            </span>
          </div>
        </div>

        {/* Right telemetry preview */}
        <div className="border-t border-[var(--border-subtle)] p-5 lg:col-span-4 lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[var(--text-primary)]">Connection Stats</h2>
            <span className="font-mono-data text-[11px] font-medium" style={{ color: telemetry.color }}>
              {telemetry.label}
            </span>
          </div>

          <div className="my-5 border-y border-[var(--border-subtle)] py-5">
            <svg
              viewBox="0 0 280 54"
              className="w-full"
              role="img"
              aria-label={`ICE route: Client to ${telemetry.middle} to SFU`}
            >
              <line
                x1="36"
                y1="19"
                x2="140"
                y2="19"
                stroke={telemetry.color}
                strokeWidth="1.5"
                strokeDasharray={route === 'turn' ? '4 4' : undefined}
              />
              <line
                x1="140"
                y1="19"
                x2="244"
                y2="19"
                stroke={telemetry.color}
                strokeWidth="1.5"
                strokeDasharray={route === 'turn' ? '4 4' : undefined}
              />
              <circle r="3" cy="19" fill={telemetry.color}>
                <animate
                  attributeName="cx"
                  values="36;244"
                  dur={route === 'turn' ? '2.4s' : '1.4s'}
                  repeatCount="indefinite"
                />
              </circle>
              <circle cx="36" cy="19" r="5" fill="var(--text-primary)" />
              <circle cx="140" cy="19" r="5" fill={telemetry.color} />
              <circle cx="244" cy="19" r="5" fill="var(--text-primary)" />
              <text x="36" y="44" textAnchor="middle" fontSize="11" fill="var(--text-secondary)" fontWeight="500">
                Client
              </text>
              <text x="140" y="44" textAnchor="middle" fontSize="11" fill="var(--text-secondary)" fontWeight="500">
                {telemetry.middle}
              </text>
              <text x="244" y="44" textAnchor="middle" fontSize="11" fill="var(--text-secondary)" fontWeight="500">
                SFU
              </text>
            </svg>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)] text-xs">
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
      <dt className="text-[var(--text-secondary)]">{label}</dt>
      <dd className="font-mono-data font-medium text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}

function WaveformBars() {
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-label="Speaking">
      <span className="w-[2px] animate-pulse rounded-full bg-[var(--accent-ok)]" style={{ height: '45%' }} />
      <span className="w-[2px] animate-pulse rounded-full bg-[var(--accent-ok)]" style={{ height: '100%', animationDelay: '120ms' }} />
      <span className="w-[2px] animate-pulse rounded-full bg-[var(--accent-ok)]" style={{ height: '65%', animationDelay: '240ms' }} />
      <span className="w-[2px] animate-pulse rounded-full bg-[var(--accent-ok)]" style={{ height: '35%', animationDelay: '80ms' }} />
    </span>
  );
}
