'use client';

import { useEffect, useRef, useState } from 'react';
import { Lock, Radio, Server, ShieldAlert, Wifi } from 'lucide-react';

interface JourneyStep {
  id: string;
  label: string;
  title: string;
  body: string;
  tag: string;
  activeNodes: Array<'client' | 'stun' | 'turn' | 'sfu' | 'hls'>;
  color: string;
  metrics: Array<{ label: string; value: string }>;
  icon: React.ReactNode;
}

const STEPS: JourneyStep[] = [
  {
    id: 'stun',
    label: 'Direct discovery',
    title: 'Most calls connect directly through STUN.',
    body: 'Before any media leaves your browser, ICE gathers local and server-reflexive candidates. When both sides can reach the SFU directly, audio and video stay on the shortest UDP path.',
    tag: 'ICE · srflx',
    activeNodes: ['client', 'stun', 'sfu'],
    color: 'var(--accent-ok)',
    metrics: [
      { label: 'Candidate', value: 'srflx / host' },
      { label: 'Transport', value: 'UDP / DTLS-SRTP' },
      { label: 'Typical path', value: '1 hop to SFU' },
    ],
    icon: <Wifi className="h-4 w-4" aria-hidden="true" />,
  },
  {
    id: 'turn',
    label: 'NAT traversal',
    title: 'Strict firewalls fall back to coturn relay.',
    body: 'Corporate networks and symmetric NATs block direct UDP. Voxora mints short-lived HMAC-SHA1 credentials for self-hosted coturn so calls still connect without exposing static passwords.',
    tag: 'coturn · relay',
    activeNodes: ['client', 'turn', 'sfu'],
    color: 'var(--accent-warn)',
    metrics: [
      { label: 'Credential', value: 'HMAC-SHA1 TTL' },
      { label: 'Candidate', value: 'relay (UDP/TLS)' },
      { label: 'Fallback', value: 'Automatic ICE' },
    ],
    icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
  },
  {
    id: 'sfu',
    label: 'Media routing',
    title: 'mediasoup forwards only the layers each screen needs.',
    body: 'Instead of uploading a separate stream to every caller, each browser sends once to a mediasoup worker. Simulcast encodings let small tiles subscribe to 180p while active speakers stay sharp.',
    tag: 'mediasoup · SFU',
    activeNodes: ['client', 'sfu'],
    color: '#0ea5e9',
    metrics: [
      { label: 'Signaling', value: 'voxora.v1 WSS' },
      { label: 'Simulcast', value: 'r0 / r1 / r2' },
      { label: 'Reconnect', value: '15s grace window' },
    ],
    icon: <Server className="h-4 w-4" aria-hidden="true" />,
  },
  {
    id: 'hls',
    label: 'Broadcast egress',
    title: 'Large audiences watch over low-latency HLS.',
    body: 'SFU egress scales linearly with viewers. For public livestreams, Voxora bridges RTP through FFmpeg PlainTransport into fMP4 HLS segments served over HTTP while interactive speakers stay sub-second.',
    tag: 'FFmpeg · LL-HLS',
    activeNodes: ['sfu', 'hls'],
    color: 'var(--accent-ok)',
    metrics: [
      { label: 'Output', value: 'fMP4 HLS (2s)' },
      { label: 'Recording', value: 'MP4 → S3 / MinIO' },
      { label: 'E2EE guard', value: 'HTTP 409 blocked' },
    ],
    icon: <Radio className="h-4 w-4" aria-hidden="true" />,
  },
];

export function SignalJourney() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step-index'));
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        }
      },
      { rootMargin: '-38% 0px -38% 0px', threshold: 0.1 },
    );

    for (const el of stepRefs.current) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const current = STEPS[activeIndex] ?? STEPS[0]!;

  return (
    <section
      aria-label="How media moves through Voxora"
      className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-4xl">
            How every call moves from browser to screen.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
            Scroll through the path — or pick a step — to inspect the exact WebRTC, TURN, SFU, and
            egress layers behind Voxora.
          </p>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Scrolling chapter rail */}
          <div className="space-y-5 lg:col-span-5">
            {STEPS.map((step, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    stepRefs.current[index] = el;
                  }}
                  type="button"
                  data-step-index={index}
                  onClick={() => setActiveIndex(index)}
                  aria-pressed={isActive}
                  className={`hw-btn block w-full rounded-xl border p-5 text-left transition-all lg:min-h-[180px] ${
                    isActive
                      ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] opacity-100'
                      : 'border-[var(--border-subtle)] bg-transparent opacity-65 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="inline-flex items-center gap-2 font-medium"
                      style={{ color: isActive ? step.color : 'var(--text-secondary)' }}
                    >
                      {step.icon}
                      {step.label}
                    </span>
                    <span className="font-mono-data text-[11px] text-[var(--text-secondary)]">
                      {step.tag}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold leading-snug tracking-[-0.02em] text-[var(--text-primary)]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {step.body}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Sticky architectural diagram stage */}
          <div className="lg:sticky lg:top-24 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-stage)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 text-xs">
                <span className="font-medium text-[var(--text-primary)]">{current.label}</span>
                <span
                  className="font-mono-data font-medium"
                  style={{ color: current.color }}
                >
                  {current.tag}
                </span>
              </div>

              <div className="p-6 sm:p-8">
                {/* Clean pipeline SVG */}
                <svg
                  viewBox="0 0 560 150"
                  className="w-full"
                  role="img"
                  aria-label={`Active pipeline stage: ${current.label}`}
                >
                  {/* Base hairlines */}
                  <line x1="68" y1="54" x2="210" y2="54" stroke="var(--border-subtle)" strokeWidth="2" />
                  <line x1="210" y1="54" x2="350" y2="54" stroke="var(--border-subtle)" strokeWidth="2" />
                  <line x1="68" y1="54" x2="210" y2="112" stroke="var(--border-subtle)" strokeWidth="2" strokeDasharray="4 4" />
                  <line x1="210" y1="112" x2="350" y2="54" stroke="var(--border-subtle)" strokeWidth="2" strokeDasharray="4 4" />
                  <line x1="350" y1="54" x2="492" y2="54" stroke="var(--border-subtle)" strokeWidth="2" />

                  {/* Active highlighted path */}
                  {current.id === 'stun' && (
                    <line x1="68" y1="54" x2="350" y2="54" stroke={current.color} strokeWidth="2.5" />
                  )}
                  {current.id === 'turn' && (
                    <>
                      <line x1="68" y1="54" x2="210" y2="112" stroke={current.color} strokeWidth="2.5" strokeDasharray="5 4" />
                      <line x1="210" y1="112" x2="350" y2="54" stroke={current.color} strokeWidth="2.5" strokeDasharray="5 4" />
                    </>
                  )}
                  {current.id === 'sfu' && (
                    <line x1="68" y1="54" x2="350" y2="54" stroke={current.color} strokeWidth="2.5" />
                  )}
                  {current.id === 'hls' && (
                    <line x1="350" y1="54" x2="492" y2="54" stroke={current.color} strokeWidth="2.5" />
                  )}

                  {/* Animated packet indicator */}
                  {current.id !== 'turn' ? (
                    <circle r="4" cy="54" fill={current.color}>
                      <animate
                        attributeName="cx"
                        values={current.id === 'hls' ? '350;492' : '68;350'}
                        dur="1.7s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  ) : (
                    <circle r="4" fill={current.color}>
                      <animateMotion path="M68,54 L210,112 L350,54" dur="2.1s" repeatCount="indefinite" />
                    </circle>
                  )}

                  <PipelineNode cx={68} cy={54} label="Client" active={current.activeNodes.includes('client')} color={current.color} />
                  <PipelineNode cx={210} cy={54} label="STUN" active={current.activeNodes.includes('stun')} color={current.color} />
                  <PipelineNode cx={210} cy={112} label="coturn" active={current.activeNodes.includes('turn')} color={current.color} below />
                  <PipelineNode cx={350} cy={54} label="SFU" active={current.activeNodes.includes('sfu')} color={current.color} />
                  <PipelineNode cx={492} cy={54} label="LL-HLS" active={current.activeNodes.includes('hls')} color={current.color} />
                </svg>

                {/* Ruled specs for active stage */}
                <dl className="mt-8 grid gap-4 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-3">
                  {current.metrics.map((m) => (
                    <div key={m.label}>
                      <dt className="text-xs text-[var(--text-secondary)]">{m.label}</dt>
                      <dd className="font-mono-data mt-1 text-sm font-medium text-[var(--text-primary)]">
                        {m.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Honest E2EE callout beneath pinned card */}
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 text-xs leading-relaxed text-[var(--text-secondary)]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ok)]" aria-hidden="true" />
              <p>
                <strong className="font-medium text-[var(--text-primary)]">Privacy rule:</strong>{' '}
                when a meeting enables end-to-end encryption, the SFU cannot decrypt frames, so
                server-side recording and LL-HLS egress return <code className="font-mono-data">409 Conflict</code>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PipelineNode({
  cx,
  cy,
  label,
  active,
  color,
  below,
}: {
  cx: number;
  cy: number;
  label: string;
  active: boolean;
  color: string;
  below?: boolean;
}) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={active ? 10 : 7}
        fill={active ? 'var(--bg-elevated)' : 'var(--bg-surface)'}
        stroke={active ? color : 'var(--border-strong)'}
        strokeWidth={active ? 2 : 1.5}
      />
      <circle cx={cx} cy={cy} r={active ? 3.5 : 2} fill={active ? color : 'var(--text-secondary)'} />
      <text
        x={cx}
        y={below ? cy + 28 : cy - 20}
        textAnchor="middle"
        fontSize="12"
        fontWeight={active ? '600' : '500'}
        fill={active ? 'var(--text-primary)' : 'var(--text-secondary)'}
      >
        {label}
      </text>
    </g>
  );
}
