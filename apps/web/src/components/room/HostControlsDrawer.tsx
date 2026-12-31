'use client';

interface HostControlsDrawerProps {
  locked: boolean;
  e2eeEnabled: boolean;
  recording: boolean;
  broadcasting: boolean;
  onMuteAll: () => void;
  onToggleLock: () => void;
  onToggleRecording: () => void;
  onToggleBroadcast: () => void;
  onClose: () => void;
}

export function HostControlsDrawer({
  locked,
  e2eeEnabled,
  recording,
  broadcasting,
  onMuteAll,
  onToggleLock,
  onToggleRecording,
  onToggleBroadcast,
  onClose,
}: HostControlsDrawerProps) {
  return (
    <aside
      aria-label="Host moderation controls"
      className="w-80 shrink-0 rounded-xl border border-white/10 bg-[#121821] p-4 text-sm text-slate-100 shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <h2 className="font-semibold tracking-tight">Host Controls</h2>
        <button
          type="button"
          onClick={onClose}
          className="min-h-9 rounded-lg border border-white/10 px-3 text-xs text-slate-300 hover:bg-white/5"
        >
          Close
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <button
          type="button"
          onClick={onMuteAll}
          className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-left font-medium hover:bg-white/10"
        >
          Mute all Participants
        </button>

        <button
          type="button"
          onClick={onToggleLock}
          aria-pressed={locked}
          className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-left font-medium hover:bg-white/10"
        >
          {locked ? 'Unlock Room' : 'Lock Room'}
        </button>

        <div className="border-t border-white/10 pt-3">
          <p className="mb-2 text-xs uppercase tracking-wider text-slate-400">Server Egress</p>
          {e2eeEnabled && (
            <p className="mb-3 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
              Recording and Broadcast are disabled because E2EE is active. The SFU cannot decrypt frames.
            </p>
          )}
          <div className="space-y-2">
            <button
              type="button"
              disabled={e2eeEnabled}
              onClick={onToggleRecording}
              className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-left font-medium hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {recording ? 'Stop Recording' : 'Start Recording (MP4)'}
            </button>
            <button
              type="button"
              disabled={e2eeEnabled}
              onClick={onToggleBroadcast}
              className="min-h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-left font-medium hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {broadcasting ? 'Stop LL-HLS Broadcast' : 'Go Live (LL-HLS)'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
