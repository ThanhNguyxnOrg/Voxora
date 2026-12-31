import type { Metadata } from 'next';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://voxora.local';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Voxora — Self-Hosted WebRTC Rooms, Workspaces & LL-HLS Broadcasts',
    template: '%s · Voxora',
  },
  description:
    'Real-time video calling, community voice/text Workspaces, and LL-HLS Broadcasts built on mediasoup SFU, custom WebSocket signaling, and coturn.',
  openGraph: {
    type: 'website',
    siteName: 'Voxora',
    title: 'Voxora — Self-Hosted WebRTC Rooms, Workspaces & LL-HLS Broadcasts',
    description:
      'Self-hosted mediasoup SFU with custom signaling, TURN relay fallback, E2EE Meetings, and LL-HLS livestream egress.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
