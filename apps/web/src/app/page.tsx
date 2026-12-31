import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { HeroConsolePreview } from '@/components/HeroConsolePreview';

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
    <main className="min-h-screen bg-[#f4f2ed] text-[#141413]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="border-b border-[#d9d5cc]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <BrandMark />
          <nav aria-label="Primary navigation" className="flex items-center gap-6 text-sm">
            <Link href="/docs" className="text-[#59564e] transition-colors hover:text-[#141413]">
              Architecture
            </Link>
            <Link
              href="/app/workspaces/default/channels/general"
              className="hidden text-[#59564e] transition-colors hover:text-[#141413] sm:inline"
            >
              Workspace
            </Link>
            <Link
              href="/auth"
              className="hidden text-[#59564e] transition-colors hover:text-[#141413] sm:inline"
            >
              Sign in
            </Link>
            <Link
              href="/room/demo-room"
              className="hw-btn inline-flex min-h-10 items-center rounded-xl bg-[#141413] px-4 text-sm font-medium text-[#f4f2ed] hover:bg-[#2a2926]"
            >
              Open Room
            </Link>
          </nav>
        </div>
      </header>

      {/* Screen 1 — Hero + interactive console preview */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-12">
        <div className="hero-enter grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              Self-hosted video Rooms, Workspaces, and Broadcasts.
            </h1>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[#59564e]">
              Direct ownership of WebRTC signaling, SDP/ICE transports, simulcast encodings, and
              ephemeral coturn relay credentials — separated cleanly from a Fastify control plane.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <Link
              href="/room/demo-room"
              className="hw-btn inline-flex min-h-11 items-center rounded-xl bg-[#c9410e] px-5 text-sm font-semibold text-[#f4f2ed] hover:bg-[#a9350a]"
            >
              Launch a Room
            </Link>
            <Link
              href="/docs"
              className="hw-btn inline-flex min-h-11 items-center rounded-xl border border-[#d9d5cc] bg-white px-5 text-sm font-medium text-[#141413] hover:border-[#b9b4a8]"
            >
              Read Architecture
            </Link>
          </div>
        </div>

        <div className="mt-10">
          <HeroConsolePreview />
        </div>
      </section>

      {/* Screen 2 — Ruled architectural specification rows */}
      <section className="border-t border-[#d9d5cc] bg-[#eceae3]">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Architecture boundaries
            </h2>
            <Link
              href="/docs"
              className="text-sm font-medium text-[#c9410e] hover:underline"
            >
              Inspect full docs →
            </Link>
          </div>

          <div className="mt-10 divide-y divide-[#d9d5cc] border-y border-[#d9d5cc]">
            <SpecRow
              label="Media Plane"
              meta="services/media · :4001"
              summary="Direct ownership of SDP, DTLS transports, simulcast encodings, single-session-per-User eviction, 15s reconnect grace window, and Prometheus worker metrics via mediasoup and coturn."
            />
            <SpecRow
              label="Control Plane"
              meta="services/api · :3001"
              summary="Separate Fastify API with PostgreSQL (Drizzle ORM), Redis, Argon2id auth, refresh token rotation, RBAC overrides, presigned S3/MinIO uploads, and Meeting Waiting Rooms."
            />
            <SpecRow
              label="Privacy Boundary"
              meta="E2EE · 409 Guard"
              summary="Private Meetings support optional AES-GCM frame encryption; server-side Recording and Broadcast routes return 409 Conflict when E2EE is enabled."
            />
            <SpecRow
              label="Broadcast Egress"
              meta="FFmpeg · LL-HLS"
              summary="Interactive Rooms stay sub-second on WebRTC while passive Viewers watch one-to-many Broadcasts via FFmpeg fMP4 LL-HLS segments on /live/[slug]."
            />
          </div>
        </div>
      </section>

      <footer className="border-t border-[#d9d5cc] bg-[#f4f2ed]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-[#59564e]">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span className="text-[#b9b4a8]">·</span>
            <span>Self-hosted real-time engineering project.</span>
          </div>
          <div className="flex gap-6">
            <Link href="/docs" className="hover:text-[#141413]">
              Architecture
            </Link>
            <Link href="/auth" className="hover:text-[#141413]">
              Sign in
            </Link>
            <Link href="/room/demo-room" className="hover:text-[#141413]">
              Demo Room
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function SpecRow({ label, meta, summary }: { label: string; meta: string; summary: string }) {
  return (
    <div className="grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline">
      <div className="sm:col-span-3">
        <h3 className="text-sm font-semibold text-[#141413]">{label}</h3>
        <p className="font-mono-data mt-0.5 text-[11px] text-[#59564e]">{meta}</p>
      </div>
      <p className="max-w-[68ch] text-sm leading-relaxed text-[#59564e] sm:col-span-9">
        {summary}
      </p>
    </div>
  );
}
