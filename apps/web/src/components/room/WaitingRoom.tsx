'use client';

interface WaitingRoomProps {
  meetingTitle: string;
  displayName: string;
}

export function WaitingRoom({ meetingTitle, displayName }: WaitingRoomProps) {
  return (
    <section
      aria-live="polite"
      className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-[#d9d5cc] bg-white p-8 text-center text-[#141413]"
    >
      <span
        className="mb-5 h-2.5 w-2.5 animate-pulse rounded-full bg-[#c9410e]"
        aria-hidden="true"
      />
      <h1 className="text-xl font-semibold tracking-tight">Waiting for Host</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#59564e]">
        You are waiting to join <strong className="font-medium text-[#141413]">{meetingTitle}</strong> as{' '}
        <strong className="font-medium text-[#141413]">{displayName}</strong>.
      </p>
      <p className="mt-4 text-xs text-[#59564e]">
        Your microphone and camera stay off until the Host admits you.
      </p>
    </section>
  );
}
