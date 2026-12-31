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
      className="flex w-72 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 text-[var(--text-primary)] lg:w-80 lg:px-5"
    >
      <div className="flex items-center justify-between pb-3.5">
        <h2 className="text-sm font-semibold tracking-tight">Host Controls</h2>
        <button
          type="button"
          onClick={onClose}
          className="hw-btn min-h-8 rounded-lg px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          Close
        </button>
      </div>

      <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
        <div className="space-y-2 py-4">
          <button
            type="button"
            onClick={onMuteAll}
            className="hw-btn min-h-11 w-full rounded-xl bg-[var(--bg-elevated)] px-4 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            Mute everyone
          </button>

          <button
            type="button"
            onClick={onToggleLock}
            aria-pressed={locked}
            className="hw-btn min-h-11 w-full rounded-xl bg-[var(--bg-elevated)] px-4 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            {locked ? 'Unlock room' : 'Lock room'}
          </button>
        </div>

        <div className="space-y-3 py-4">
          <h3 className="text-xs font-medium text-[var(--text-secondary)]">Recording & Live</h3>
          {e2eeEnabled && (
            <p className="border-l border-[var(--accent-warn)] pl-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              Disabled while end-to-end encryption is turned on.
            </p>
          )}
          <div className="space-y-2">
            <button
              type="button"
              disabled={e2eeEnabled}
              onClick={onToggleRecording}
              className="hw-btn min-h-11 w-full rounded-xl bg-[var(--bg-elevated)] px-4 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {recording ? 'Stop recording' : 'Record meeting'}
            </button>
            <button
              type="button"
              disabled={e2eeEnabled}
              onClick={onToggleBroadcast}
              className="hw-btn min-h-11 w-full rounded-xl bg-[var(--bg-elevated)] px-4 text-left text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {broadcasting ? 'End livestream' : 'Go live'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
