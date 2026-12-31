import type { Metadata } from 'next';
import Link from 'next/link';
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
    <main className="mx-auto min-h-screen max-w-5xl bg-[#0b0f14] px-6 py-10 text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
      />
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/" className="text-xs text-teal-300 hover:underline">
            ← Voxora
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Live: {slug}</h1>
        </div>
        <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300">
          LL-HLS
        </span>
      </div>
      <HlsPlayer src={streamUrl} title={`Live broadcast ${slug}`} />
    </main>
  );
}
