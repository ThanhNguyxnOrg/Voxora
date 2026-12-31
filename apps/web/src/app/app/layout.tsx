import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Workspace',
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#0b0f14] text-slate-100">
      <aside className="flex w-64 shrink-0 flex-col border-r border-white/10 bg-[#121821] p-4">
        <Link href="/" className="text-base font-semibold tracking-tight text-slate-100">
          Voxora
        </Link>
        <nav aria-label="Workspace channels" className="mt-6 space-y-1 text-sm">
          <p className="px-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Channels
          </p>
          <Link
            href="/app/workspaces/default/channels/general"
            className="block rounded-lg px-2 py-2 text-slate-200 hover:bg-white/5"
          >
            # general
          </Link>
          <Link
            href="/room/general-voice"
            className="block rounded-lg px-2 py-2 text-teal-300 hover:bg-white/5"
          >
            Voice · Lobby
          </Link>
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
