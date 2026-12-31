import type { Metadata } from 'next';
import { IBM_Plex_Mono, Instrument_Sans } from 'next/font/google';
import './globals.css';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://voxora.local';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Voxora — Video Rooms, Workspaces & Livestreams',
    template: '%s · Voxora',
  },
  description:
    'Real-time video calling, community voice/text Workspaces, and LL-HLS Broadcasts built on mediasoup SFU, custom WebSocket signaling, and coturn.',
  openGraph: {
    type: 'website',
    siteName: 'Voxora',
    title: 'Voxora — Video Rooms, Workspaces & Livestreams',
    description:
      'Self-hosted mediasoup SFU with custom signaling, TURN relay fallback, E2EE Meetings, and LL-HLS livestream egress.',
  },
};

const themeInitScript = `
try {
  var t = localStorage.getItem('voxora-theme');
  document.documentElement.setAttribute('data-theme', t === 'light' || t === 'dark' ? t : 'dark');
} catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
