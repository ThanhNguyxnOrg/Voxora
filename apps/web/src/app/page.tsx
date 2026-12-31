import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { HeroConsolePreview } from '@/components/HeroConsolePreview';
import { ThemeToggle } from '@/components/ThemeToggle';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://voxora.local';

export const metadata: Metadata = {
  title: 'Voxora — Video Rooms, Workspaces & Livestreams',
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
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <BrandMark />
          <nav aria-label="Primary navigation" className="flex items-center gap-4 text-sm sm:gap-6">
            <Link href="/docs" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
              Architecture
            </Link>
            <Link
              href="/app/workspaces/default/channels/general"
              className="hidden text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:inline"
            >
              Workspace
            </Link>
            <Link
              href="/auth"
              className="hidden text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:inline"
            >
              Sign in
            </Link>
            <ThemeToggle />
            <Link
              href="/room/demo-room"
              className="hw-btn inline-flex min-h-9 items-center rounded-lg bg-[var(--btn-primary-bg)] px-4 text-sm font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
            >
              Open Room
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-14">
        <div className="hero-enter grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.06] tracking-[-0.03em] sm:text-5xl">
              Fast, self-hosted video Rooms, Workspaces, and livestreams.
            </h1>
            <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--text-secondary)]">
              Built on a separate Fastify control plane and a mediasoup SFU with custom signaling,
              ephemeral coturn credentials, optional E2EE, and LL-HLS egress.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <Link
              href="/room/demo-room"
              className="hw-btn inline-flex min-h-11 items-center rounded-xl bg-[var(--btn-primary-bg)] px-5 text-sm font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
            >
              Launch a Room
            </Link>
            <Link
              href="/docs"
              className="hw-btn inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Architecture
            </Link>
          </div>
        </div>

        <div className="mt-10">
          <HeroConsolePreview />
        </div>
      </section>

      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
              Architecture boundaries
            </h2>
            <Link href="/docs" className="text-sm font-medium text-[var(--text-primary)] underline decoration-[var(--border-strong)] hover:decoration-[var(--text-primary)]">
              Read full docs
            </Link>
          </div>

          <div className="mt-10 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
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

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span>·</span>
            <span>Self-hosted real-time engineering project.</span>
          </div>
          <div className="flex gap-6">
            <Link href="/docs" className="hover:text-[var(--text-primary)]">Architecture</Link>
            <Link href="/auth" className="hover:text-[var(--text-primary)]">Sign in</Link>
            <Link href="/room/demo-room" className="hover:text-[var(--text-primary)]">Demo Room</Link>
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
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">{label}</h3>
        <p className="font-mono-data mt-0.5 text-[11px] text-[var(--text-secondary)]">{meta}</p>
      </div>
      <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)] sm:col-span-9">
        {summary}
      </p>
    </div>
  );
}
