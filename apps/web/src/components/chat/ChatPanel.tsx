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
      <div className="flex-1 space-y-3 overflow-y-auto p-6">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-400">
            No messages yet in <strong className="text-slate-200">#{channelName}</strong>.
          </p>
        ) : (
          messages.map((m) => (
            <article key={m.id} className="rounded-xl border border-white/10 bg-[#121821] px-4 py-3">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-slate-100">{m.author}</span>
                <time className="text-xs text-slate-400" dateTime={m.createdAt}>
                  {new Date(m.createdAt).toLocaleTimeString()}
                </time>
              </div>
              <p className="mt-1 text-sm text-slate-200">{m.content}</p>
            </article>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-white/10 p-4">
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
            className="min-h-11 flex-1 rounded-xl border border-white/15 bg-[#121821] px-4 text-sm text-slate-100 placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-teal-500 px-5 text-sm font-semibold text-slate-950 hover:bg-teal-400"
          >
            Send
          </button>
        </div>
      </form>
    </section>
  );
}
