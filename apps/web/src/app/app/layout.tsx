import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Workspace',
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[#f4f2ed] text-[#141413]">
      <aside className="flex w-64 shrink-0 flex-col border-r border-[#d9d5cc] bg-[#eceae3] p-5">
        <Link href="/" className="text-base font-semibold tracking-tight text-[#141413]">
          Voxora
        </Link>
        <nav aria-label="Workspace channels" className="mt-8 space-y-1 text-sm">
          <p className="px-2 pb-1 text-xs font-medium text-[#59564e]">Channels</p>
          <Link
            href="/app/workspaces/default/channels/general"
            className="block rounded-lg px-2.5 py-2 font-medium text-[#141413] hover:bg-white/70"
          >
            # general
          </Link>
          <Link
            href="/room/general-voice"
            className="block rounded-lg px-2.5 py-2 font-medium text-[#c9410e] hover:bg-white/70"
          >
            Voice · Lobby
          </Link>
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
