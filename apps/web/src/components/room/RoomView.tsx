'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Mic, Video } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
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
  const [showStats, setShowStats] = useState(true);
  const [showHost, setShowHost] = useState(false);
  const [locked, setLocked] = useState(false);
  const [recording, setRecording] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);
  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'reconnecting' | 'disconnected'>('disconnected');
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [stats, setStats] = useState<RoomStatsSnapshot>(EMPTY_STATS);
  const [modeLabel, setModeLabel] = useState<'LOCAL PREVIEW' | 'SFU LIVE'>('LOCAL PREVIEW');
  const [simulcastLayer, setSimulcastLayer] = useState<SimulcastSelection>('auto');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const clientRef = useRef<VoxoraMediaClient | null>(null);
  const prevCountersRef = useRef<PreviousByteCounters | undefined>(undefined);

  // Connect to mediasoup signaling automatically if a room-join token is present in URL hash
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    if (!token) return;

    const client = new VoxoraMediaClient();
    clientRef.current = client;
    client.onConnectionStateChange = (state) => {
      setConnectionState(state);
      setModeLabel(state === 'connected' ? 'SFU LIVE' : 'LOCAL PREVIEW');
    };

    let statsTimer: number | undefined;

    client
      .connect(MEDIA_WS_URL, token)
      .then(() => {
        setModeLabel('SFU LIVE');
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

  // Stop active browser tracks on unmount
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
        err instanceof Error ? err.message : 'Camera/microphone permission denied or unavailable',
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
      setMediaError('Unable to copy room link automatically');
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-[#f4f2ed] text-[#141413]">
      <header className="flex items-center justify-between border-b border-[#d9d5cc] px-6 py-3.5">
        <BrandMark />

        <div className="flex items-center gap-2 text-sm">
          <span className="text-[#59564e]">Room</span>
          <span className="text-[#b9b4a8]">·</span>
          <span className="font-medium text-[#141413]">{roomId}</span>
          {locked && (
            <span className="ml-2 rounded-full border border-[#c9410e]/30 bg-[#c9410e]/10 px-2.5 py-0.5 text-xs font-medium text-[#c9410e]">
              Locked
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyInvite()}
            className="hw-btn hidden min-h-8 items-center gap-1.5 rounded-full border border-[#d9d5cc] bg-white px-3 text-xs font-medium text-[#141413] hover:border-[#b9b4a8] sm:inline-flex"
          >
            {copiedInvite ? (
              <Check className="h-3.5 w-3.5 text-[#1b6b50]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#59564e]" aria-hidden="true" />
            )}
            <span>{copiedInvite ? 'Copied' : 'Invite'}</span>
          </button>

          <div className="flex items-center gap-2 rounded-full border border-[#d9d5cc] bg-white px-3 py-1 text-xs font-medium text-[#141413]">
            <span
              className={`h-2 w-2 rounded-full ${
                recording || broadcasting
                  ? 'bg-[#c9410e]'
                  : connectionState === 'connected'
                    ? 'bg-[#1b6b50]'
                    : 'bg-[#b9b4a8]'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono-data">
              {recording ? 'REC' : broadcasting ? 'LIVE' : modeLabel}
            </span>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <div className="flex flex-1 flex-col justify-between p-6">
          {mediaError && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between border-l border-[#c9410e] bg-[#eceae3] px-4 py-2.5 text-xs text-[#141413]"
            >
              <span>{mediaError}</span>
              <button
                type="button"
                onClick={() => setMediaError(null)}
                className="ml-4 font-medium text-[#59564e] hover:text-[#141413]"
              >
                Dismiss
              </button>
            </div>
          )}

          <section
            aria-label="Room participants"
            className={`grid flex-1 auto-rows-fr gap-4 ${
              screenSharing ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {/* Local camera / avatar tile */}
            <article
              className={`relative flex min-h-80 flex-col justify-between overflow-hidden rounded-xl border bg-[#eceae3] ${
                micOn ? 'border-[#c9410e]' : 'border-[#d9d5cc]'
              }`}
            >
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`absolute inset-0 h-full w-full object-cover ${cameraOn ? 'block' : 'hidden'}`}
              />

              <div className="relative z-10 flex items-center justify-between p-4 text-xs">
                <span className="rounded-md border border-[#d9d5cc] bg-white/90 px-2.5 py-1 font-medium text-[#141413]">
                  {micOn && (
                    <span
                      className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#c9410e] align-middle"
                      aria-hidden="true"
                    />
                  )}
                  You (Local)
                </span>
                <span className="rounded-md border border-[#d9d5cc] bg-white/90 px-2.5 py-1 text-[#59564e]">
                  {micOn ? 'Mic On' : 'Muted'}
                </span>
              </div>

              {!cameraOn && (
                <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#d9d5cc] bg-white text-2xl font-semibold tracking-tight text-[#141413] shadow-[0_4px_16px_rgba(20,20,19,0.05)]">
                    Y
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#141413]">Your camera is off</p>
                    <p className="text-xs text-[#59564e]">
                      Enable local devices to preview WebRTC capture right in the browser.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleCamera()}
                      className="hw-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#141413] px-4 text-xs font-semibold text-[#f4f2ed] hover:bg-[#2a2926]"
                    >
                      <Video className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Enable Camera</span>
                    </button>
                    {!micOn && (
                      <button
                        type="button"
                        onClick={() => void handleToggleMic()}
                        className="hw-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#d9d5cc] bg-white px-4 text-xs font-medium text-[#141413] hover:border-[#b9b4a8]"
                      >
                        <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Enable Mic</span>
                      </button>
                    )}
                  </div>
                  {connectionState !== 'connected' && (
                    <Link
                      href="/auth"
                      className="text-xs font-medium text-[#c9410e] hover:underline"
                    >
                      Sign in to connect via mediasoup SFU →
                    </Link>
                  )}
                </div>
              )}

              <div className="relative z-10 flex items-center justify-between p-4 text-xs">
                <span className="rounded-md bg-white/85 px-2 py-0.5 text-[#59564e]">
                  {cameraOn ? 'Live Camera · Simulcast r0/r1/r2' : 'Camera off'}
                </span>
                <span className="font-mono-data rounded-md bg-white/85 px-2 py-0.5 text-[#59564e]">
                  SFU · mediasoup
                </span>
              </div>
            </article>

            {screenSharing && (
              <article className="relative flex min-h-80 flex-col justify-between overflow-hidden rounded-xl border border-[#d9d5cc] bg-[#141413]">
                <video
                  ref={screenVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-contain"
                />
                <span className="absolute left-4 top-4 rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-[#141413]">
                  Screen Share (Local)
                </span>
              </article>
            )}
          </section>

          <footer className="mt-6 flex justify-center">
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
              onToggleStats={() => setShowStats((v) => !v)}
              onOpenHostControls={() => setShowHost((v) => !v)}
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
