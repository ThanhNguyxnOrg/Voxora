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
    <main className="min-h-screen bg-[#f4f2ed] text-[#141413]">
      <header className="border-b border-[#d9d5cc]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight text-[#141413]">
            Voxora
          </Link>
          <Link href="/room/demo-room" className="text-sm font-medium text-[#c9410e] hover:underline">
            Open Room
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
          Voxora Architecture
        </h1>
        <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[#59564e]">
          Voxora separates control-plane state from real-time RTP media forwarding so API deploys,
          database scaling, and SFU bandwidth scale independently.
        </p>

        <div className="mt-12 divide-y divide-[#d9d5cc] border-y border-[#d9d5cc]">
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
      <h2 className="text-lg font-semibold tracking-tight text-[#141413]">{title}</h2>
      <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[#59564e]">{body}</p>
    </section>
  );
}
