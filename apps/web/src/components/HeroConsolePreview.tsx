'use client';

import { useState } from 'react';
import {
  Activity,
  Hash,
  Mic,
  MicOff,
  MonitorUp,
  Radio,
  ShieldCheck,
  Volume2,
} from 'lucide-react';

type RouteMode = 'stun' | 'turn';

export function HeroConsolePreview() {
  const [route, setRoute] = useState<RouteMode>('stun');
  const [muted, setMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [showStats, setShowStats] = useState(true);
  const [e2ee, setE2ee] = useState(false);

  const telemetry =
    route === 'stun'
      ? {
          middle: 'STUN',
          label: 'Direct',
          color: 'var(--accent-ok)',
          rtt: '19 ms',
          jitter: '2.4 ms',
          loss: '0.0%',
          codec: 'VP9',
          bitrate: '2.4 Mbps',
        }
      : {
          middle: 'coturn',
          label: 'TURN relay',
          color: 'var(--accent-warn)',
          rtt: '42 ms',
          jitter: '4.8 ms',
          loss: '0.2%',
          codec: 'H264',
          bitrate: '1.8 Mbps',
        };

  return (
    <div className="hero-enter overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-stage)]">
      {/* macOS-style slim window chrome */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
          </div>
          <span className="font-medium text-[var(--text-primary)]">Design review</span>
          <span className="hidden text-[var(--text-secondary)] sm:inline">Interactive demo</span>
        </div>

        <div
          role="group"
          aria-label="Network route simulation"
          className="inline-flex rounded-md bg-[var(--bg-canvas)] p-0.5"
        >
          <button
            type="button"
            onClick={() => setRoute('stun')}
            aria-pressed={route === 'stun'}
            className={`hw-btn rounded px-2.5 py-1 text-[11px] font-medium ${
              route === 'stun'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] specular-surface'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            STUN
          </button>
          <button
            type="button"
            onClick={() => setRoute('turn')}
            aria-pressed={route === 'turn'}
            className={`hw-btn rounded px-2.5 py-1 text-[11px] font-medium ${
              route === 'turn'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] specular-surface'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            TURN relay
          </button>
        </div>
      </div>

      {/* Real desktop app shell: left channel rail + call stage + optional stats rail */}
      <div className="grid min-h-[380px] lg:grid-cols-12">
        {/* Left Discord-style workspace rail */}
        <aside className="hidden flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-rail)] p-3 text-xs lg:col-span-2 lg:flex">
          <div className="space-y-4">
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Text
              </p>
              <div className="space-y-0.5">
                <ChannelItem icon={<Hash className="h-3.5 w-3.5" />} label="general" />
                <ChannelItem icon={<Hash className="h-3.5 w-3.5" />} label="releases" />
              </div>
            </div>
            <div>
              <p className="px-2 pb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Voice
              </p>
              <div className="space-y-0.5">
                <ChannelItem icon={<Volume2 className="h-3.5 w-3.5" />} label="Design review" active />
                <ChannelItem icon={<Radio className="h-3.5 w-3.5" />} label="Stage live" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
            <span className="truncate font-medium text-[var(--text-primary)]">You</span>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: muted ? 'var(--accent-danger)' : 'var(--accent-ok)' }}
              aria-hidden="true"
            />
          </div>
        </aside>

        {/* Main call stage */}
        <div
          className={`flex flex-col justify-between p-4 ${
            showStats ? 'lg:col-span-7' : 'lg:col-span-10'
          }`}
        >
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            {/* Active speaker tile with rich ambient lighting instead of flat plastic grey */}
            <div
              className="relative flex min-h-52 flex-col justify-between overflow-hidden rounded-lg p-3.5 transition-shadow"
              style={{
                background:
                  'radial-gradient(120% 90% at 30% 20%, rgba(34, 197, 94, 0.14), var(--bg-elevated) 70%)',
                boxShadow: muted
                  ? 'inset 0 0 0 1px var(--border-subtle)'
                  : 'inset 0 0 0 1.5px var(--accent-ok)',
              }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  {muted ? (
                    <MicOff className="h-3.5 w-3.5 text-[var(--accent-danger)]" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-[var(--accent-ok)]" aria-hidden="true" />
                  )}
                  Minh
                </span>
                {!muted && <Equalizer />}
              </div>

              <div className="my-5 flex flex-col items-center justify-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bg-surface)] text-base font-semibold text-[var(--text-primary)] shadow-[0_6px_20px_rgba(0,0,0,0.28)] ring-1 ring-[var(--border-strong)]">
                  MT
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>{e2ee ? 'Encrypted' : 'Host'}</span>
                <span className="font-mono-data">
                  {route === 'stun' ? '720p' : '360p'}
                </span>
              </div>
            </div>

            <div
              className="relative flex min-h-52 flex-col justify-between overflow-hidden rounded-lg p-3.5"
              style={{
                background:
                  'radial-gradient(120% 90% at 70% 15%, rgba(255, 255, 255, 0.05), var(--bg-elevated) 70%)',
                boxShadow: 'inset 0 0 0 1px var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">Elena</span>
                <span className="text-[11px] text-[var(--text-secondary)]">Guest</span>
              </div>

              <div className="my-5 flex flex-col items-center justify-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--bg-surface)] text-base font-semibold text-[var(--text-primary)] shadow-[0_6px_20px_rgba(0,0,0,0.28)] ring-1 ring-[var(--border-strong)]">
                  EP
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Admitted</span>
                <span>Audio on</span>
              </div>
            </div>
          </div>

          {/* Floating frosted control strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--dock-bg)] p-1 backdrop-blur-md">
              <MiniControl
                active={muted}
                danger={muted}
                label={muted ? 'Unmute' : 'Mute'}
                onClick={() => setMuted((v) => !v)}
                icon={muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              />
              <MiniControl
                active={e2ee}
                label={e2ee ? 'E2EE on' : 'E2EE'}
                onClick={() => setE2ee((v) => !v)}
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
              />
              <MiniControl
                active={showStats}
                label="Stats"
                onClick={() => setShowStats((v) => !v)}
                icon={<Activity className="h-3.5 w-3.5" />}
              />
              <MiniControl
                active={sharing}
                label={sharing ? 'Stop share' : 'Share'}
                onClick={() => setSharing((v) => !v)}
                icon={<MonitorUp className="h-3.5 w-3.5" />}
              />
            </div>

            <span className="text-[11px] text-[var(--text-secondary)]">
              {sharing
                ? 'Sharing screen (preview)'
                : e2ee
                  ? 'Recording blocked while encrypted'
                  : 'Recording available'}
            </span>
          </div>

          {sharing && (
            <div className="mt-3 flex items-center justify-between rounded-lg border border-[var(--accent-ok)]/40 bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-[var(--text-primary)]">
                <MonitorUp className="h-4 w-4 text-[var(--accent-ok)]" aria-hidden="true" />
                <span className="font-medium">Sharing application window</span>
                <span className="font-mono-data hidden text-[11px] text-[var(--text-secondary)] sm:inline">
                  1920×1080 · 30 fps
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSharing(false)}
                className="font-medium text-[var(--accent-danger)] hover:underline"
              >
                Stop
              </button>
            </div>
          )}
        </div>

        {/* Collapsible connection stats panel */}
        {showStats && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] p-4 lg:col-span-3 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[var(--text-primary)]">Connection</h2>
              <span className="text-[11px] font-medium" style={{ color: telemetry.color }}>
                {telemetry.label}
              </span>
            </div>

            <div className="my-4 border-y border-[var(--border-subtle)] py-4">
              <svg
                viewBox="0 0 220 44"
                className="mx-auto w-full max-w-[240px]"
                role="img"
                aria-label={`Route from client through ${telemetry.middle} to SFU`}
              >
                <line
                  x1="24"
                  y1="16"
                  x2="196"
                  y2="16"
                  stroke={telemetry.color}
                  strokeWidth="1.5"
                  strokeDasharray={route === 'turn' ? '3 3' : undefined}
                />
                <circle r="2.75" cy="16" fill={telemetry.color}>
                  <animate
                    attributeName="cx"
                    values="24;196"
                    dur={route === 'turn' ? '2.2s' : '1.3s'}
                    repeatCount="indefinite"
                  />
                </circle>
                <circle cx="24" cy="16" r="4" fill="var(--text-primary)" />
                <circle cx="110" cy="16" r="4" fill={telemetry.color} />
                <circle cx="196" cy="16" r="4" fill="var(--text-primary)" />
                <text x="24" y="36" textAnchor="middle" fontSize="10" fill="var(--text-secondary)">
                  You
                </text>
                <text x="110" y="36" textAnchor="middle" fontSize="10" fill="var(--text-secondary)">
                  {telemetry.middle}
                </text>
                <text x="196" y="36" textAnchor="middle" fontSize="10" fill="var(--text-secondary)">
                  SFU
                </text>
              </svg>
            </div>

            <dl className="space-y-2 text-xs">
              <StatRow label="Latency" value={telemetry.rtt} />
              <StatRow label="Jitter" value={telemetry.jitter} />
              <StatRow label="Packet loss" value={telemetry.loss} />
              <StatRow label="Codec" value={telemetry.codec} />
              <StatRow label="Bitrate" value={telemetry.bitrate} />
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}

function ChannelItem({
  icon,
  label,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${
        active
          ? 'bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]'
          : 'text-[var(--text-secondary)]'
      }`}
    >
      {icon}
      <span className="truncate">{label}</span>
    </div>
  );
}

function MiniControl({
  label,
  icon,
  active,
  danger,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  const style = danger
    ? 'bg-[var(--accent-danger)] text-white'
    : active
      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
      : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`hw-btn inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium ${style}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-[var(--text-secondary)]">{label}</dt>
      <dd className="font-mono-data font-medium text-[var(--text-primary)]">{value}</dd>
    </div>
  );
}

function Equalizer() {
  return (
    <span className="inline-flex h-3 items-end gap-[2px]" aria-label="Speaking">
      <span className="eq-bar h-full w-[2px] rounded-full bg-[var(--accent-ok)]" />
      <span className="eq-bar h-full w-[2px] rounded-full bg-[var(--accent-ok)]" style={{ animationDelay: '180ms' }} />
      <span className="eq-bar h-full w-[2px] rounded-full bg-[var(--accent-ok)]" style={{ animationDelay: '340ms' }} />
    </span>
  );
}
