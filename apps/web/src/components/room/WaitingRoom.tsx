'use client';

interface WaitingRoomProps {
  meetingTitle: string;
  displayName: string;
}

export function WaitingRoom({ meetingTitle, displayName }: WaitingRoomProps) {
  return (
    <section
      aria-live="polite"
      className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-white/10 bg-[#121821] p-8 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-teal-400/30 bg-teal-500/10 text-teal-300">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-teal-300" aria-hidden="true" />
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-slate-100">Waiting for Host</h1>
      <p className="mt-2 text-sm text-slate-300">
        You are waiting to join <strong className="text-slate-100">{meetingTitle}</strong> as{' '}
        <strong className="text-slate-100">{displayName}</strong>.
      </p>
      <p className="mt-4 text-xs text-slate-400">
        Your audio and camera remain off until the Host admits you.
      </p>
    </section>
  );
}
