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
      className="flex w-80 shrink-0 flex-col border-l border-[#d9d5cc] bg-[#f4f2ed] px-6 py-5 text-[#141413]"
    >
      <div className="flex items-center justify-between pb-4">
        <h2 className="text-sm font-semibold tracking-tight">Host Controls</h2>
        <button
          type="button"
          onClick={onClose}
          className="hw-btn min-h-9 rounded-lg px-2.5 text-xs font-medium text-[#59564e] hover:bg-[#eceae3] hover:text-[#141413]"
        >
          Close
        </button>
      </div>

      <div className="divide-y divide-[#d9d5cc] border-t border-[#d9d5cc]">
        <div className="space-y-2 py-4">
          <button
            type="button"
            onClick={onMuteAll}
            className="hw-btn min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-4 text-left text-sm font-medium text-[#141413] hover:border-[#b9b4a8]"
          >
            Mute all Participants
          </button>

          <button
            type="button"
            onClick={onToggleLock}
            aria-pressed={locked}
            className="hw-btn min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-4 text-left text-sm font-medium text-[#141413] hover:border-[#b9b4a8]"
          >
            {locked ? 'Unlock Room' : 'Lock Room'}
          </button>
        </div>

        <div className="space-y-3 py-4">
          <h3 className="text-xs font-medium text-[#59564e]">Server Egress</h3>
          {e2eeEnabled && (
            <p className="border-l border-[#c9410e] pl-3 text-xs leading-relaxed text-[#59564e]">
              Recording and Broadcast are disabled because E2EE is active. The SFU cannot decrypt frames.
            </p>
          )}
          <div className="space-y-2">
            <button
              type="button"
              disabled={e2eeEnabled}
              onClick={onToggleRecording}
              className="hw-btn min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-4 text-left text-sm font-medium text-[#141413] hover:border-[#b9b4a8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {recording ? 'Stop Recording' : 'Start Recording (MP4)'}
            </button>
            <button
              type="button"
              disabled={e2eeEnabled}
              onClick={onToggleBroadcast}
              className="hw-btn min-h-11 w-full rounded-xl border border-[#d9d5cc] bg-white px-4 text-left text-sm font-medium text-[#141413] hover:border-[#b9b4a8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {broadcasting ? 'Stop LL-HLS Broadcast' : 'Go Live (LL-HLS)'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
