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
      className="flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#d9d5cc] bg-[#eceae3] p-1.5 shadow-[0_6px_24px_rgba(20,20,19,0.06)]"
    >
      <DockButton
        active={!micOn}
        danger={!micOn}
        pressed={micOn}
        label={micOn ? 'Mute' : 'Muted'}
        onClick={onToggleMic}
        icon={
          micOn ? (
            <Mic className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <MicOff className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          )
        }
      />

      <DockButton
        active={!cameraOn}
        danger={!cameraOn}
        pressed={cameraOn}
        label={cameraOn ? 'Camera' : 'Cam Off'}
        onClick={onToggleCamera}
        icon={
          cameraOn ? (
            <Video className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <VideoOff className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          )
        }
      />

      <DockButton
        active={screenSharing}
        pressed={screenSharing}
        label={screenSharing ? 'Sharing' : 'Share'}
        onClick={onToggleScreenShare}
        icon={<MonitorUp className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
      />

      <DockButton
        active={showStats}
        pressed={showStats}
        label="Stats"
        onClick={onToggleStats}
        icon={<Activity className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
      />

      {isHost && onOpenHostControls && (
        <DockButton
          label="Host"
          onClick={onOpenHostControls}
          icon={<Shield className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
        />
      )}

      {e2eeEnabled && (
        <span
          className="flex min-h-11 items-center gap-1.5 px-3 text-xs font-medium text-[#1b6b50]"
          title="End-to-end encryption enabled; server recording and broadcast are disabled."
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          E2EE
        </span>
      )}

      <span className="mx-1 hidden h-7 w-px bg-[#d9d5cc] sm:block" aria-hidden="true" />

      <button
        type="button"
        onClick={onLeave}
        className="hw-btn flex min-h-11 items-center gap-1.5 rounded-xl bg-[#c9410e] px-4 text-sm font-semibold text-[#f4f2ed] hover:bg-[#a9350a]"
      >
        <PhoneOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        <span>Leave</span>
      </button>
    </nav>
  );
}

function DockButton({
  label,
  icon,
  active,
  danger,
  pressed,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  pressed?: boolean;
  onClick: () => void;
}) {
  const tone = danger
    ? 'bg-[#141413] text-[#f4f2ed] hover:bg-[#2a2926]'
    : active
      ? 'bg-white text-[#141413] border border-[#d9d5cc]'
      : 'text-[#141413] hover:bg-white/70';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`hw-btn relative flex min-h-11 min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium ${tone}`}
    >
      {active && !danger && (
        <span
          className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#c9410e]"
          aria-hidden="true"
        />
      )}
      {icon}
      <span>{label}</span>
    </button>
  );
}
