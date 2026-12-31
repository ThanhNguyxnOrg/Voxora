import type { Metadata } from 'next';
import { BrandMark } from '@/components/BrandMark';
import { ThemeToggle } from '@/components/ThemeToggle';
import { HlsPlayer } from '@/components/live/HlsPlayer';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Live Broadcast: ${slug}`,
    description: `Watch the live LL-HLS Broadcast ${slug} on Voxora.`,
    alternates: { canonical: `/live/${slug}` },
    openGraph: {
      type: 'video.other',
      title: `Live Broadcast: ${slug} · Voxora`,
      description: `Low-latency HLS Broadcast stream on Voxora.`,
    },
  };
}

export default async function LiveBroadcastPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hlsBase = process.env.NEXT_PUBLIC_HLS_BASE_URL ?? 'http://localhost:9000/voxora-hls';
  const streamUrl = `${hlsBase}/${encodeURIComponent(slug)}/index.m3u8`;

  const videoJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: `Voxora Live Broadcast: ${slug}`,
    description: `Live LL-HLS Broadcast stream for ${slug}.`,
    contentUrl: streamUrl,
  };

  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
      />
      <header className="border-b border-[var(--border-subtle)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
          <BrandMark />
          <div className="flex items-center gap-3">
            <span className="font-mono-data rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              LL-HLS
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">Live: {slug}</h1>
        <HlsPlayer src={streamUrl} title={`Live broadcast ${slug}`} />
      </section>
    </main>
  );
}
