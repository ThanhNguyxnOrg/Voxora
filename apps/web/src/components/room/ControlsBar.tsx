'use client';

import {
  Activity,
  Lock,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Shield,
  Video,
  VideoOff,
} from 'lucide-react';

interface ControlsBarProps {
  micOn: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  showStats: boolean;
  isHost: boolean;
  e2eeEnabled: boolean;
  onToggleMic: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onToggleStats: () => void;
  onOpenHostControls?: () => void;
  onLeave: () => void;
}

export function ControlsBar({
  micOn,
  cameraOn,
  screenSharing,
  showStats,
  isHost,
  e2eeEnabled,
  onToggleMic,
  onToggleCamera,
  onToggleScreenShare,
  onToggleStats,
  onOpenHostControls,
  onLeave,
}: ControlsBarProps) {
  return (
    <nav
      aria-label="Room call controls"
      className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#121821]/95 px-4 py-3 backdrop-blur"
    >
      <button
        type="button"
        onClick={onToggleMic}
        aria-pressed={micOn}
        className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
          micOn
            ? 'bg-white/10 text-slate-100 hover:bg-white/15'
            : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40 hover:bg-rose-500/30'
        }`}
      >
        {micOn ? <Mic className="h-4 w-4" aria-hidden="true" /> : <MicOff className="h-4 w-4" aria-hidden="true" />}
        <span>{micOn ? 'Mic On' : 'Muted'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleCamera}
        aria-pressed={cameraOn}
        className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
          cameraOn
            ? 'bg-white/10 text-slate-100 hover:bg-white/15'
            : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40 hover:bg-rose-500/30'
        }`}
      >
        {cameraOn ? <Video className="h-4 w-4" aria-hidden="true" /> : <VideoOff className="h-4 w-4" aria-hidden="true" />}
        <span>{cameraOn ? 'Camera On' : 'Camera Off'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleScreenShare}
        aria-pressed={screenSharing}
        className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
          screenSharing
            ? 'bg-teal-500/20 text-teal-200 ring-1 ring-teal-400/40'
            : 'bg-white/10 text-slate-100 hover:bg-white/15'
        }`}
      >
        <MonitorUp className="h-4 w-4" aria-hidden="true" />
        <span>{screenSharing ? 'Stop Share' : 'Share Screen'}</span>
      </button>

      <button
        type="button"
        onClick={onToggleStats}
        aria-pressed={showStats}
        className={`flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition ${
          showStats
            ? 'bg-teal-500/20 text-teal-200 ring-1 ring-teal-400/40'
            : 'bg-white/10 text-slate-100 hover:bg-white/15'
        }`}
      >
        <Activity className="h-4 w-4" aria-hidden="true" />
        <span>Stats</span>
      </button>

      {e2eeEnabled && (
        <span
          className="flex min-h-11 items-center gap-1.5 rounded-xl border border-teal-400/30 bg-teal-500/10 px-3 text-xs font-medium text-teal-200"
          title="End-to-end encryption enabled; server-side recording and broadcast are disabled."
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          E2EE
        </span>
      )}

      {isHost && onOpenHostControls && (
        <button
          type="button"
          onClick={onOpenHostControls}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-medium text-slate-100 hover:bg-white/15"
        >
          <Shield className="h-4 w-4" aria-hidden="true" />
          <span>Host</span>
        </button>
      )}

      <button
        type="button"
        onClick={onLeave}
        className="flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-500"
      >
        <PhoneOff className="h-4 w-4" aria-hidden="true" />
        <span>Leave</span>
      </button>
    </nav>
  );
}
