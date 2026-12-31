import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { HeroConsolePreview } from '@/components/HeroConsolePreview';
import { ThemeToggle } from '@/components/ThemeToggle';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://voxora.local';

export const metadata: Metadata = {
  title: 'Voxora — Video calls, voice rooms, and livestreams',
  description:
    'Self-hosted video calls, team voice rooms, and live broadcasts built on mediasoup, custom WebSocket signaling, and coturn.',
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
    'Self-hosted WebRTC video calls, community voice rooms, and LL-HLS livestreams.',
};

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <BrandMark />
          <nav aria-label="Primary navigation" className="flex items-center gap-4 text-sm sm:gap-6">
            <Link href="/docs" className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]">
              Docs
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
              className="hw-btn inline-flex h-9 items-center rounded-lg bg-[var(--btn-primary-bg)] px-4 text-sm font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
            >
              Start a call
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20 pt-14">
        <div className="hero-enter flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.035em] sm:text-5xl">
              Video calls, voice rooms, and livestreams you run yourself.
            </h1>
            <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-[var(--text-secondary)]">
              Voxora gives you full control over WebRTC signaling, TURN relay fallback, end-to-end
              encryption for private meetings, and low-latency HLS broadcasts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/room/demo-room"
              className="hw-btn inline-flex min-h-11 items-center rounded-lg bg-[var(--btn-primary-bg)] px-5 text-sm font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
            >
              Open demo room
            </Link>
            <Link
              href="/docs"
              className="hw-btn inline-flex min-h-11 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              How it works
            </Link>
          </div>
        </div>

        <div className="mt-10">
          <HeroConsolePreview />
        </div>
      </section>

      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)]">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            Built to be inspected, not hidden behind a black box
          </h2>

          <div className="mt-10 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
            <SpecRow
              label="Media engine"
              summary="Runs mediasoup workers per CPU core with custom WebSocket signaling, simulcast quality layers, reconnect recovery, and a live stats drawer."
            />
            <SpecRow
              label="Accounts and chat"
              summary="Separate Fastify API backed by PostgreSQL and Redis for workspaces, channel permissions, realtime messages, file uploads, and waiting rooms."
            />
            <SpecRow
              label="Real encryption limits"
              summary="Turn on end-to-end encryption for a meeting and the server blocks recording and livestreaming with a 409 response."
            />
            <SpecRow
              label="Broadcast scaling"
              summary="Keep interactive calls sub-second on WebRTC while sending public livestreams through FFmpeg to low-latency HLS."
            />
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-[var(--text-secondary)]">
          <BrandMark />
          <div className="flex gap-6">
            <Link href="/docs" className="hover:text-[var(--text-primary)]">Docs</Link>
            <Link href="/auth" className="hover:text-[var(--text-primary)]">Sign in</Link>
            <Link href="/room/demo-room" className="hover:text-[var(--text-primary)]">Demo room</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function SpecRow({ label, summary }: { label: string; summary: string }) {
  return (
    <div className="grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline">
      <h3 className="text-sm font-semibold text-[var(--text-primary)] sm:col-span-3">{label}</h3>
      <p className="max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)] sm:col-span-9">
        {summary}
      </p>
    </div>
  );
}
