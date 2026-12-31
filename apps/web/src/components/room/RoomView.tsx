'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Mic, MicOff, Video } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ControlsBar } from './ControlsBar';
import { HostControlsDrawer } from './HostControlsDrawer';
import { StatsDebugPanel, type SimulcastSelection } from './StatsDebugPanel';
import { MEDIA_WS_URL } from '@/lib/apiClient';
import { VoxoraMediaClient } from '@/lib/mediaClient';
import { parseRtcStats, type PreviousByteCounters, type RoomStatsSnapshot } from '@/lib/useRoomStats';

interface RoomViewProps {
  roomId: string;
  e2eeEnabled?: boolean;
  isHost?: boolean;
}

const EMPTY_STATS: RoomStatsSnapshot = {
  rttMs: null,
  jitterMs: null,
  packetLossPercent: null,
  inboundBitrateKbps: 0,
  outboundBitrateKbps: 0,
  candidateType: 'unknown',
  isRelayed: false,
  codec: null,
  frameWidth: null,
  frameHeight: null,
  framesPerSecond: null,
  timestamp: 0,
};

export function RoomView({ roomId, e2eeEnabled = false, isHost = true }: RoomViewProps) {
  const [micOn, setMicOn] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  // Clean Room default per user choice: hide technical stats behind the Stats button
  const [showStats, setShowStats] = useState(false);
  const [showHost, setShowHost] = useState(false);
  const [locked, setLocked] = useState(false);
  const [recording, setRecording] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);
  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'reconnecting' | 'disconnected'>('disconnected');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [stats, setStats] = useState<RoomStatsSnapshot>(EMPTY_STATS);
  const [simulcastLayer, setSimulcastLayer] = useState<SimulcastSelection>('auto');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const clientRef = useRef<VoxoraMediaClient | null>(null);
  const prevCountersRef = useRef<PreviousByteCounters | undefined>(undefined);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    if (!token) return;

    const client = new VoxoraMediaClient();
    clientRef.current = client;
    client.onConnectionStateChange = (state) => {
      setConnectionState(state);
    };

    let statsTimer: number | undefined;

    client
      .connect(MEDIA_WS_URL, token)
      .then(() => {
        statsTimer = window.setInterval(async () => {
          try {
            const reports = await client.getStats();
            const flat: Array<Record<string, unknown>> = [];
            for (const report of reports) {
              report.forEach((stat) => flat.push(stat as Record<string, unknown>));
            }
            if (flat.length > 0) {
              const { snapshot, counters } = parseRtcStats(flat, prevCountersRef.current);
              prevCountersRef.current = counters;
              setStats(snapshot);
            }
          } catch {
            // ignore transient stats polling error
          }
        }, 1000);
      })
      .catch((err) => {
        setMediaError(err instanceof Error ? err.message : 'Unable to connect to signaling server');
      });

    return () => {
      if (statsTimer) window.clearInterval(statsTimer);
      client.close();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const ensureLocalStream = async (wantAudio: boolean, wantVideo: boolean) => {
    setMediaError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: wantAudio,
        video: wantVideo ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      });

      const existing = localStreamRef.current;
      if (existing) {
        if (wantAudio) {
          existing.getAudioTracks().forEach((t) => t.stop());
          stream.getAudioTracks().forEach((t) => existing.addTrack(t));
        }
        if (wantVideo) {
          existing.getVideoTracks().forEach((t) => t.stop());
          stream.getVideoTracks().forEach((t) => existing.addTrack(t));
        }
      } else {
        localStreamRef.current = stream;
      }

      if (localVideoRef.current && localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }

      const client = clientRef.current;
      if (client && connectionState === 'connected') {
        for (const track of stream.getTracks()) {
          const source = track.kind === 'audio' ? 'mic' : 'camera';
          await client.publishTrack(track, source);
        }
      }
      return true;
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Camera or microphone permission was denied',
      );
      return false;
    }
  };

  const handleToggleMic = async () => {
    if (micOn) {
      localStreamRef.current?.getAudioTracks().forEach((t) => {
        t.enabled = false;
      });
      setMicOn(false);
      return;
    }
    const existingAudio = localStreamRef.current?.getAudioTracks()[0];
    if (existingAudio) {
      existingAudio.enabled = true;
      setMicOn(true);
      return;
    }
    const ok = await ensureLocalStream(true, false);
    if (ok) setMicOn(true);
  };

  const handleToggleCamera = async () => {
    if (cameraOn) {
      localStreamRef.current?.getVideoTracks().forEach((t) => {
        t.stop();
        localStreamRef.current?.removeTrack(t);
      });
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      setCameraOn(false);
      return;
    }
    const ok = await ensureLocalStream(false, true);
    if (ok) setCameraOn(true);
  };

  const handleToggleScreenShare = async () => {
    if (screenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
      setScreenSharing(false);
      return;
    }
    setMediaError(null);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      screenStreamRef.current = stream;
      if (screenVideoRef.current) screenVideoRef.current.srcObject = stream;
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          screenStreamRef.current = null;
          if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
          setScreenSharing(false);
        });
        if (clientRef.current && connectionState === 'connected') {
          await clientRef.current.publishTrack(videoTrack, 'screen');
        }
      }
      setScreenSharing(true);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Screen share was cancelled');
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      setMediaError('Unable to copy invite link automatically');
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Slim app bar */}
      <header className="flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="text-[var(--border-strong)]" aria-hidden="true">/</span>
          <span className="text-sm font-medium text-[var(--text-primary)]">{roomId}</span>
          {locked && (
            <span className="rounded-md bg-[var(--accent-warn)]/15 px-2 py-0.5 text-xs font-medium text-[var(--accent-warn)]">
              Locked
            </span>
          )}
          {(recording || broadcasting) && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-danger)]/15 px-2 py-0.5 text-xs font-medium text-[var(--accent-danger)]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent-danger)]" aria-hidden="true" />
              {recording ? 'Recording' : 'Live'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="hw-btn inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]"
          >
            {copiedInvite ? (
              <Check className="h-3.5 w-3.5 text-[var(--accent-ok)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            <span>{copiedInvite ? 'Copied' : 'Invite'}</span>
          </button>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex min-w-0 flex-1 overflow-x-hidden">
        {/* Clean video stage */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
          {mediaError && (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-primary)] ring-1 ring-[var(--accent-danger)]/40"
            >
              <span>{mediaError}</span>
              <button
                type="button"
                onClick={() => setMediaError(null)}
                className="ml-4 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Dismiss
              </button>
            </div>
          )}

          <section
            aria-label="Room participants"
            className={`grid flex-1 auto-rows-fr gap-3 ${
              screenSharing ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            <article
              className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-xl transition-shadow"
              style={{
                background: micOn
                  ? 'radial-gradient(95% 75% at 50% 42%, rgba(34, 197, 94, 0.11), var(--bg-surface) 72%)'
                  : 'radial-gradient(95% 75% at 50% 42%, rgba(255, 255, 255, 0.04), var(--bg-surface) 72%)',
                boxShadow: micOn
                  ? 'inset 0 0 0 1.5px var(--accent-ok)'
                  : 'inset 0 0 0 1px var(--border-subtle)',
              }}
            >
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`absolute inset-0 h-full w-full object-cover ${cameraOn ? 'block' : 'hidden'}`}
              />

              {!cameraOn && (
                <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-3xl font-semibold tracking-tight text-[var(--text-primary)] ring-1 ring-[var(--border-strong)]">
                    Y
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                      Ready to join
                    </p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      Turn on your camera or microphone to start calling.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleToggleCamera()}
                      className="hw-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 text-sm font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
                    >
                      <Video className="h-4 w-4" aria-hidden="true" />
                      <span>Start Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleMic()}
                      className="hw-btn inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      {micOn ? (
                        <Mic className="h-4 w-4 text-[var(--accent-ok)]" aria-hidden="true" />
                      ) : (
                        <MicOff className="h-4 w-4 text-[var(--accent-danger)]" aria-hidden="true" />
                      )}
                      <span>{micOn ? 'Mute' : 'Unmute'}</span>
                    </button>
                  </div>
                  {connectionState !== 'connected' && (
                    <Link
                      href="/auth"
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                    >
                      Sign in for multi-person rooms
                    </Link>
                  )}
                </div>
              )}

              {/* Subtle bottom-left participant name badge (Discord style) */}
              <div className="relative z-10 flex items-center justify-between p-3.5">
                <span className="inline-flex items-center gap-2 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  {micOn ? (
                    <Mic className="h-3.5 w-3.5 text-[#22c55e]" aria-hidden="true" />
                  ) : (
                    <MicOff className="h-3.5 w-3.5 text-[#e5484d]" aria-hidden="true" />
                  )}
                  You
                </span>
              </div>
            </article>

            {screenSharing && (
              <article className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black">
                <video
                  ref={screenVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-contain"
                />
                <span className="absolute left-3.5 top-3.5 rounded-lg bg-black/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                  Your Screen
                </span>
              </article>
            )}
          </section>

          <footer className="mt-4 flex justify-center">
            <ControlsBar
              micOn={micOn}
              cameraOn={cameraOn}
              screenSharing={screenSharing}
              showStats={showStats}
              isHost={isHost}
              e2eeEnabled={e2eeEnabled}
              onToggleMic={() => void handleToggleMic()}
              onToggleCamera={() => void handleToggleCamera()}
              onToggleScreenShare={() => void handleToggleScreenShare()}
              onToggleStats={() => {
                setShowHost(false);
                setShowStats((v) => !v);
              }}
              onOpenHostControls={() => {
                setShowStats(false);
                setShowHost((v) => !v);
              }}
              onLeave={() => {
                localStreamRef.current?.getTracks().forEach((t) => t.stop());
                screenStreamRef.current?.getTracks().forEach((t) => t.stop());
                clientRef.current?.close();
                window.location.href = '/';
              }}
            />
          </footer>
        </div>

        {showStats && (
          <StatsDebugPanel
            stats={stats}
            connectionState={connectionState}
            e2eeEnabled={e2eeEnabled}
            simulcastLayer={simulcastLayer}
            onSelectSimulcastLayer={setSimulcastLayer}
            onClose={() => setShowStats(false)}
          />
        )}

        {showHost && isHost && (
          <HostControlsDrawer
            locked={locked}
            e2eeEnabled={e2eeEnabled}
            recording={recording}
            broadcasting={broadcasting}
            onMuteAll={() => {
              localStreamRef.current?.getAudioTracks().forEach((t) => {
                t.enabled = false;
              });
              setMicOn(false);
            }}
            onToggleLock={() => setLocked((v) => !v)}
            onToggleRecording={() => setRecording((v) => !v)}
            onToggleBroadcast={() => setBroadcasting((v) => !v)}
            onClose={() => setShowHost(false)}
          />
        )}
      </div>
    </main>
  );
}
