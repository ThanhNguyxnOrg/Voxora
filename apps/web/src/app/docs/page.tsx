import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Architecture & WebRTC Internals',
  description:
    'System architecture of Voxora: separated control and media planes, mediasoup SFU worker pool, coturn TURN relay, and FFmpeg LL-HLS egress.',
  alternates: { canonical: '/docs' },
};

export default function DocsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl bg-[#0b0f14] px-6 py-12 text-slate-100">
      <Link href="/" className="text-sm text-teal-300 hover:underline">
        ← Back to Voxora
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Voxora Architecture</h1>
      <p className="mt-3 text-slate-300">
        Voxora splits responsibilities into dedicated services so media forwarding and control-plane
        APIs scale independently.
      </p>

      <section className="mt-10 space-y-6">
        <DocBlock
          title="Control Plane (services/api)"
          body="Fastify + PostgreSQL (Drizzle ORM) + Redis handles Users, refresh token rotation, Workspaces, Channels, RBAC overrides, realtime chat, S3/MinIO presigned uploads, Meeting invites, Waiting Rooms, and ephemeral HMAC-SHA1 TURN credentials."
        />
        <DocBlock
          title="Media Plane (services/media)"
          body="Node.js + mediasoup spawns SFU workers per CPU core with custom Zod-validated WebSocket signaling, single-active-session-per-User eviction, a 15-second reconnect grace window, Prometheus metrics, and FFmpeg PlainTransport egress."
        />
        <DocBlock
          title="Observability & E2EE"
          body="Both services expose Prometheus /metrics endpoints scraped into Grafana. Inside any Room, Participants can inspect live RTT, jitter, packet loss, bitrate, codec, and ICE candidate route (host / srflx / relay). E2EE Meetings hard-block server Recording and Broadcast."
        />
      </section>
    </main>
  );
}

function DocBlock({ title, body }: { title: string; body: string }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-[#121821] p-6">
      <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{body}</p>
    </article>
  );
}
