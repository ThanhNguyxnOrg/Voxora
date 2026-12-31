'use client';

import { useState } from 'react';

interface ChatMessage {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export function ChatPanel({ channelName }: { channelName: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), author: 'You', content, createdAt: new Date().toISOString() },
    ]);
    setDraft('');
  };

  return (
    <section aria-label={`Messages in ${channelName}`} className="flex flex-1 flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.length === 0 ? (
          <p className="text-sm text-[#59564e]">
            No messages yet in <strong className="font-medium text-[#141413]">#{channelName}</strong>.
          </p>
        ) : (
          messages.map((m) => (
            <article key={m.id} className="border-b border-[#d9d5cc] pb-4">
              <div className="flex items-baseline gap-2.5">
                <span className="text-sm font-semibold text-[#141413]">{m.author}</span>
                <time className="font-mono-data text-xs text-[#59564e]" dateTime={m.createdAt}>
                  {new Date(m.createdAt).toLocaleTimeString()}
                </time>
              </div>
              <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-[#141413]">{m.content}</p>
            </article>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-[#d9d5cc] bg-[#f4f2ed] p-4">
        <div className="flex gap-2">
          <label htmlFor="chat-input" className="sr-only">
            Message #{channelName}
          </label>
          <input
            id="chat-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message #${channelName}`}
            className="min-h-11 flex-1 rounded-xl border border-[#d9d5cc] bg-white px-4 text-sm text-[#141413] placeholder:text-[#59564e]"
          />
          <button
            type="submit"
            className="hw-btn min-h-11 rounded-xl bg-[#141413] px-5 text-sm font-semibold text-[#f4f2ed] hover:bg-[#2a2926]"
          >
            Send
          </button>
        </div>
      </form>
    </section>
  );
}
