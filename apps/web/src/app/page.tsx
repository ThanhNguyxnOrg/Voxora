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
    <main className="min-h-screen bg-[#f4f2ed] text-[#141413]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="border-b border-[#d9d5cc]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight text-[#141413]">
            Voxora
          </Link>
          <nav aria-label="Primary navigation" className="flex items-center gap-6 text-sm">
            <Link href="/docs" className="text-[#59564e] hover:text-[#141413]">
              Architecture
            </Link>
            <Link
              href="/app/workspaces/default/channels/general"
              className="text-[#59564e] hover:text-[#141413]"
            >
              Workspace
            </Link>
            <Link
              href="/room/demo-room"
              className="hw-btn min-h-10 rounded-xl bg-[#141413] px-4 py-2 font-medium text-[#f4f2ed] hover:bg-[#2a2926]"
            >
              Open Room
            </Link>
          </nav>
        </div>
      </header>

      {/* Screen 1 — Hero + real embedded product console */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-14">
        <div className="hero-enter grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.06] tracking-[-0.03em] sm:text-5xl">
              Self-hosted video Rooms, Workspaces, and Broadcasts.
            </h1>
            <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-[#59564e]">
              Built on a separate Fastify control plane and a mediasoup SFU with custom WebSocket
              signaling, ephemeral coturn credentials, optional E2EE for private Meetings, and
              FFmpeg LL-HLS egress.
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

        {/* Real HTML/CSS product console preview (not decorative fluff) */}
        <div className="hero-enter mt-12 overflow-hidden rounded-2xl border border-[#d9d5cc] bg-[#eceae3]">
          <div className="flex items-center justify-between border-b border-[#d9d5cc] bg-[#f4f2ed] px-5 py-3 text-xs">
            <span className="font-medium text-[#141413]">Room · demo-room</span>
            <span className="font-mono-data text-[#59564e]">mediasoup SFU · coturn TURN</span>
          </div>

          <div className="grid lg:grid-cols-12">
            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:col-span-8">
              <div className="flex min-h-52 flex-col justify-between rounded-xl border border-[#c9410e] bg-[#f4f2ed] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#141413]">
                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#c9410e] align-middle" />
                    Host
                  </span>
                  <span className="text-[#59564e]">Speaking</span>
                </div>
                <div className="my-6 flex justify-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d9d5cc] bg-white text-lg font-semibold">
                    H
                  </span>
                </div>
                <span className="font-mono-data text-[11px] text-[#59564e]">
                  Simulcast r0 / r1 / r2
                </span>
              </div>

              <div className="flex min-h-52 flex-col justify-between rounded-xl border border-[#d9d5cc] bg-[#f4f2ed] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#141413]">Guest</span>
                  <span className="text-[#59564e]">Waiting room verified</span>
                </div>
                <div className="my-6 flex justify-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#d9d5cc] bg-white text-lg font-semibold">
                    G
                  </span>
                </div>
                <span className="font-mono-data text-[11px] text-[#59564e]">
                  Scoped room-join JWT
                </span>
              </div>
            </div>

            <div className="border-t border-[#d9d5cc] bg-[#f4f2ed] p-5 lg:col-span-4 lg:border-l lg:border-t-0">
              <h2 className="text-xs font-semibold text-[#141413]">Signal Map</h2>
              <div className="my-5 flex items-center justify-between px-1 text-[11px] font-medium text-[#59564e]">
                <span className="flex flex-col items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#1b6b50]" />
                  Client
                </span>
                <span className="mx-2 mb-4 h-px flex-1 bg-[#d9d5cc]" />
                <span className="flex flex-col items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#1b6b50]" />
                  STUN
                </span>
                <span className="mx-2 mb-4 h-px flex-1 bg-[#d9d5cc]" />
                <span className="flex flex-col items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#1b6b50]" />
                  SFU
                </span>
              </div>
              <dl className="divide-y divide-[#d9d5cc] text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-[#59564e]">Signaling</dt>
                  <dd className="font-mono-data">voxora.v1 WSS</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#59564e]">TURN Auth</dt>
                  <dd className="font-mono-data">HMAC-SHA1 TTL</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#59564e]">Broadcast Egress</dt>
                  <dd className="font-mono-data">FFmpeg LL-HLS</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#59564e]">E2EE Policy</dt>
                  <dd className="font-mono-data">Blocks egress</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Screen 2 — Ruled architectural specification rows (no 3-card template) */}
      <section className="border-t border-[#d9d5cc] bg-[#eceae3]">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
            Architecture boundaries
          </h2>
          <div className="mt-10 divide-y divide-[#d9d5cc] border-y border-[#d9d5cc]">
            <SpecRow
              label="Media Plane"
              summary="Direct ownership of SDP, DTLS transports, simulcast encodings, reconnect grace window, and Prometheus worker metrics via mediasoup and coturn."
            />
            <SpecRow
              label="Control Plane"
              summary="Separate Fastify API with PostgreSQL, Redis, Argon2id auth, refresh token rotation, RBAC overrides, presigned S3 uploads, and Meeting Waiting Rooms."
            />
            <SpecRow
              label="Privacy Boundary"
              summary="Private Meetings support optional AES-GCM frame encryption; server-side Recording and Broadcast routes return 409 Conflict when E2EE is enabled."
            />
            <SpecRow
              label="Broadcast Egress"
              summary="Interactive Rooms stay sub-second on WebRTC while passive Viewers watch one-to-many Broadcasts via FFmpeg fMP4 LL-HLS segments on /live/[slug]."
            />
          </div>
        </div>
      </section>

      <footer className="border-t border-[#d9d5cc] bg-[#f4f2ed]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-[#59564e]">
          <span>Voxora — self-hosted real-time engineering project.</span>
          <div className="flex gap-6">
            <Link href="/docs" className="hover:text-[#141413]">
              Architecture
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

function SpecRow({ label, summary }: { label: string; summary: string }) {
  return (
    <div className="grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline">
      <h3 className="text-sm font-semibold text-[#141413] sm:col-span-3">{label}</h3>
      <p className="max-w-[68ch] text-sm leading-relaxed text-[#59564e] sm:col-span-9">
        {summary}
      </p>
    </div>
  );
}
