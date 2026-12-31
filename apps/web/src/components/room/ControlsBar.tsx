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
      className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 shadow-[var(--shadow-dock)]"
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
        label={cameraOn ? 'Stop Video' : 'Start Video'}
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
        label={screenSharing ? 'Stop Share' : 'Share'}
        onClick={onToggleScreenShare}
        icon={<MonitorUp className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />}
      />

      <span className="mx-1 hidden h-6 w-px bg-[var(--border-subtle)] sm:block" aria-hidden="true" />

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
          className="inline-flex min-h-11 items-center gap-1.5 px-2.5 text-xs font-medium text-[var(--accent-ok)]"
          title="End-to-end encryption enabled"
        >
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          E2EE
        </span>
      )}

      <span className="mx-1 hidden h-6 w-px bg-[var(--border-subtle)] sm:block" aria-hidden="true" />

      <button
        type="button"
        onClick={onLeave}
        className="hw-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent-danger)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-danger-hover)]"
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
    ? 'bg-[var(--bg-elevated)] text-[var(--accent-danger)] hover:bg-[var(--bg-hover)]'
    : active
      ? 'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]'
      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      title={label}
      className={`hw-btn inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium ${tone}`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
