import { ChatPanel } from '@/components/chat/ChatPanel';

export default async function ChannelPage({
  params,
}: {
  params: Promise<{ workspaceId: string; channelId: string }>;
}) {
  const { channelId } = await params;
  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-white/10 px-6 py-3">
        <h1 className="text-sm font-semibold text-slate-100">#{channelId}</h1>
      </header>
      <ChatPanel channelName={channelId} />
    </main>
  );
}
