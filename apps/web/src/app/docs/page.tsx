import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { ThemeToggle } from '@/components/ThemeToggle';

export const metadata: Metadata = {
  title: 'Architecture & WebRTC Internals',
  description:
    'System architecture of Voxora: separated control and media planes, mediasoup SFU worker pool, coturn TURN relay, and FFmpeg LL-HLS egress.',
  alternates: { canonical: '/docs' },
};

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3.5">
          <BrandMark />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/room/demo-room"
              className="hw-btn inline-flex min-h-9 items-center rounded-lg bg-[var(--btn-primary-bg)] px-4 text-sm font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
            >
              Open Room
            </Link>
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
          Voxora Architecture
        </h1>
        <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[var(--text-secondary)]">
          Voxora separates control-plane state from real-time RTP media forwarding so API deploys,
          database scaling, and SFU bandwidth scale independently.
        </p>

        <div className="mt-12 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
          <DocRow
            title="Control Plane (services/api)"
            body="Fastify + PostgreSQL (Drizzle ORM) + Redis handles Users, refresh token rotation, Workspaces, Channels, RBAC overrides, realtime chat, S3/MinIO presigned uploads, Meeting invites, Waiting Rooms, and ephemeral HMAC-SHA1 TURN credentials."
          />
          <DocRow
            title="Media Plane (services/media)"
            body="Node.js + mediasoup spawns SFU workers per CPU core with custom Zod-validated WebSocket signaling (voxora.v1 subprotocol), single-active-session-per-User eviction, a 15-second reconnect grace window, Prometheus metrics, and FFmpeg PlainTransport egress."
          />
          <DocRow
            title="Observability & E2EE"
            body="Both services expose Prometheus /metrics endpoints scraped into Grafana. Inside any Room, Participants can inspect live RTT, jitter, packet loss, bitrate, codec, and ICE candidate route (host / srflx / relay). E2EE Meetings hard-block server Recording and Broadcast."
          />
        </div>
      </article>
    </main>
  );
}

function DocRow({ title, body }: { title: string; body: string }) {
  return (
    <section className="py-8">
      <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">{title}</h2>
      <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)]">{body}</p>
    </section>
  );
}
