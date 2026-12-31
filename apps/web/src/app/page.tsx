import type { Metadata } from 'next';
import Link from 'next/link';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://voxora.local';

export const metadata: Metadata = {
  title: 'Voxora — Self-Hosted WebRTC Rooms, Workspaces & LL-HLS Broadcasts',
  description:
    'Community Workspaces, invite-based Meetings with optional E2EE, and LL-HLS Broadcasts powered by a self-hosted mediasoup SFU, custom signaling, and coturn.',
  alternates: { canonical: '/' },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Voxora',
  applicationCategory: 'CommunicationApplication',
  operatingSystem: 'Web',
  url: siteUrl,
  description:
    'Self-hosted WebRTC platform with mediasoup SFU, custom WebSocket signaling, TURN relay fallback, E2EE Meetings, and LL-HLS Broadcast egress.',
};

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[#0b0f14] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="text-lg font-semibold tracking-tight">Voxora</span>
        <nav aria-label="Primary navigation" className="flex items-center gap-6 text-sm text-slate-300">
          <Link href="/docs" className="hover:text-white">
            Architecture
          </Link>
          <Link
            href="/room/demo-room"
            className="rounded-lg bg-teal-500 px-4 py-2 font-semibold text-slate-950 hover:bg-teal-400"
          >
            Open Room
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-teal-300">
          WebRTC · STUN/TURN · mediasoup SFU · LL-HLS
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Real-time Rooms, Workspaces, and Broadcasts with full media-plane ownership.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300">
          Voxora separates a Fastify control plane from a self-hosted mediasoup SFU with custom
          WebSocket signaling, ephemeral coturn credentials, optional E2EE for private Meetings, and
          FFmpeg LL-HLS egress for one-to-many Broadcasts.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/room/demo-room"
            className="min-h-11 rounded-xl bg-teal-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-400"
          >
            Launch a Room
          </Link>
          <Link
            href="/app/workspaces/default/channels/general"
            className="min-h-11 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-slate-100 hover:bg-white/10"
          >
            Explore Workspace
          </Link>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          <FeatureCard
            title="Self-Hosted SFU & TURN"
            description="Direct control over SDP, ICE, DTLS transports, simulcast encodings, and ephemeral HMAC-SHA1 coturn relay credentials."
          />
          <FeatureCard
            title="Honest E2EE Boundary"
            description="Optional AES-GCM frame encryption for private Meetings with hard server-side rejection of Recording and Broadcast egress."
          />
          <FeatureCard
            title="LL-HLS Broadcast Egress"
            description="Interactive Rooms stay sub-second on WebRTC while passive Viewers watch via FFmpeg-generated fMP4 HLS segments."
          />
        </div>
      </section>
    </main>
  );
}

function FeatureCard({ title, description }: { title: string; description: string }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-[#121821] p-6">
      <h2 className="text-base font-semibold text-slate-100">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{description}</p>
    </article>
  );
}
