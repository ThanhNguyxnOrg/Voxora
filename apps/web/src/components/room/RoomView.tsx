'use client';

import { useState } from 'react';
import { ControlsBar } from './ControlsBar';
import { HostControlsDrawer } from './HostControlsDrawer';
import { StatsDebugPanel } from './StatsDebugPanel';
import type { RoomStatsSnapshot } from '@/lib/useRoomStats';

interface ParticipantTile {
  id: string;
  displayName: string;
  isSpeaking: boolean;
  micOn: boolean;
  cameraOn: boolean;
  isLocal?: boolean;
}

interface RoomViewProps {
  roomId: string;
  e2eeEnabled?: boolean;
  isHost?: boolean;
}

export function RoomView({ roomId, e2eeEnabled = false, isHost = true }: RoomViewProps) {
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [showStats, setShowStats] = useState(true);
  const [showHost, setShowHost] = useState(false);
  const [locked, setLocked] = useState(false);
  const [recording, setRecording] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);

  const participants: ParticipantTile[] = [
    { id: 'local', displayName: 'You', isSpeaking: micOn, micOn, cameraOn, isLocal: true },
  ];

  const stats: RoomStatsSnapshot = {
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
    timestamp: Date.now(),
  };

  return (
    <main className="flex min-h-screen flex-col bg-[#0b0f14] text-slate-100">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="font-semibold tracking-tight">Voxora</span>
          <span className="text-slate-500">/</span>
          <span className="font-mono text-xs text-slate-300">Room {roomId}</span>
          {locked && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-200 ring-1 ring-amber-400/30">
              Locked
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400">SFU · mediasoup</span>
      </header>

      <div className="flex flex-1 gap-4 p-4">
        <section
          aria-label="Room participants"
          className="grid flex-1 auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {participants.map((p) => (
            <article
              key={p.id}
              className={`relative flex min-h-64 flex-col justify-between overflow-hidden rounded-2xl border bg-[#121821] p-4 ${
                p.isSpeaking
                  ? 'border-teal-400 ring-1 ring-teal-400/40'
                  : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-black/50 px-2.5 py-1 text-xs font-medium text-slate-100">
                  {p.displayName} {p.isLocal ? '(Local)' : ''}
                </span>
                <span className="rounded-full bg-black/50 px-2.5 py-1 text-xs text-slate-300">
                  {p.micOn ? (p.isSpeaking ? 'Speaking' : 'Mic On') : 'Muted'}
                </span>
              </div>

              <div className="flex flex-1 items-center justify-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/5 text-2xl font-semibold text-slate-200">
                  {p.displayName.slice(0, 1).toUpperCase()}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{p.cameraOn ? 'Camera ready' : 'Camera off'}</span>
                <span>Simulcast r0/r1/r2</span>
              </div>
            </article>
          ))}
        </section>

        {showStats && (
          <StatsDebugPanel
            stats={stats}
            connectionState="disconnected"
            e2eeEnabled={e2eeEnabled}
            onClose={() => setShowStats(false)}
          />
        )}

        {showHost && isHost && (
          <HostControlsDrawer
            locked={locked}
            e2eeEnabled={e2eeEnabled}
            recording={recording}
            broadcasting={broadcasting}
            onMuteAll={() => setMicOn(false)}
            onToggleLock={() => setLocked((v) => !v)}
            onToggleRecording={() => setRecording((v) => !v)}
            onToggleBroadcast={() => setBroadcasting((v) => !v)}
            onClose={() => setShowHost(false)}
          />
        )}
      </div>

      <footer className="flex justify-center px-4 pb-5">
        <ControlsBar
          micOn={micOn}
          cameraOn={cameraOn}
          screenSharing={screenSharing}
          showStats={showStats}
          isHost={isHost}
          e2eeEnabled={e2eeEnabled}
          onToggleMic={() => setMicOn((v) => !v)}
          onToggleCamera={() => setCameraOn((v) => !v)}
          onToggleScreenShare={() => setScreenSharing((v) => !v)}
          onToggleStats={() => setShowStats((v) => !v)}
          onOpenHostControls={() => setShowHost((v) => !v)}
          onLeave={() => {
            window.location.href = '/';
          }}
        />
      </footer>
    </main>
  );
}
