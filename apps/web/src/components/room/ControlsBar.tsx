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
      className="flex items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--dock-bg)] p-1.5 shadow-[var(--shadow-dock)] backdrop-blur-md"
    >
      <DockButton
        pressed={micOn}
        danger={!micOn}
        label={micOn ? 'Mute' : 'Unmute'}
        onClick={onToggleMic}
        icon={
          micOn ? (
            <Mic className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <MicOff className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          )
        }
      />

      <DockButton
        pressed={cameraOn}
        danger={!cameraOn}
        label={cameraOn ? 'Stop video' : 'Start video'}
        onClick={onToggleCamera}
        icon={
          cameraOn ? (
            <Video className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <VideoOff className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
          )
        }
      />

      <DockButton
        active={screenSharing}
        pressed={screenSharing}
        label={screenSharing ? 'Stop share' : 'Share'}
        onClick={onToggleScreenShare}
        icon={<MonitorUp className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />}
      />

      <span className="mx-1 h-5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

      <DockButton
        active={showStats}
        pressed={showStats}
        label="Stats"
        onClick={onToggleStats}
        icon={<Activity className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />}
      />

      {isHost && onOpenHostControls && (
        <DockButton
          label="Host"
          onClick={onOpenHostControls}
          icon={<Shield className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />}
        />
      )}

      {e2eeEnabled && (
        <span
          className="inline-flex h-10 items-center gap-1 px-2 text-xs font-medium text-[var(--accent-ok)]"
          title="End-to-end encryption enabled"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Encrypted</span>
        </span>
      )}

      <span className="mx-1 h-5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />

      <button
        type="button"
        onClick={onLeave}
        aria-label="Leave call"
        className="hw-btn inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[var(--accent-danger)] px-3.5 text-[13px] font-semibold text-white hover:bg-[var(--accent-danger-hover)] lg:px-4"
      >
        <PhoneOff className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">Leave</span>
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
    ? 'bg-[var(--bg-elevated)] text-[var(--accent-danger)] hover:bg-[var(--bg-hover)] specular-surface'
    : active
      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] specular-surface';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      className={`hw-btn inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-medium lg:px-3 ${tone}`}
    >
      {icon}
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}
