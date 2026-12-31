import type { Metadata } from 'next';
import Link from 'next/link';
import { BrandMark } from '@/components/BrandMark';
import { ThemeToggle } from '@/components/ThemeToggle';

export const metadata: Metadata = {
  title: 'Workspace',
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <aside className="flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between">
          <BrandMark />
          <ThemeToggle />
        </div>
        <nav aria-label="Workspace channels" className="mt-8 space-y-1 text-sm">
          <p className="px-2 pb-1 text-xs font-medium text-[var(--text-secondary)]">Channels</p>
          <Link
            href="/app/workspaces/default/channels/general"
            className="block rounded-lg px-2.5 py-2 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            # general
          </Link>
          <Link
            href="/room/general-voice"
            className="block rounded-lg px-2.5 py-2 font-medium text-[var(--accent-ok)] hover:bg-[var(--bg-hover)]"
          >
            Voice · Lobby
          </Link>
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
