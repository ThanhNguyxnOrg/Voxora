'use client';

import { useState } from 'react';
import Link from 'next/link';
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
    <main className="flex min-h-screen flex-col bg-[#f4f2ed] text-[#141413]">
      <header className="flex items-center justify-between border-b border-[#d9d5cc] px-6 py-3.5">
        <Link href="/" className="text-base font-semibold tracking-tight text-[#141413]">
          Voxora
        </Link>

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

        <div className="flex items-center gap-2 rounded-full border border-[#d9d5cc] bg-white px-3 py-1 text-xs font-medium text-[#141413]">
          <span
            className={`h-2 w-2 rounded-full ${
              recording || broadcasting ? 'bg-[#c9410e]' : 'bg-[#b9b4a8]'
            }`}
            aria-hidden="true"
          />
          <span className="font-mono-data">
            {recording ? 'REC' : broadcasting ? 'LIVE' : 'STANDBY'}
          </span>
        </div>
      </header>

      <div className="flex flex-1">
        <div className="flex flex-1 flex-col justify-between p-6">
          <section
            aria-label="Room participants"
            className={`grid flex-1 auto-rows-fr gap-4 ${
              participants.length === 1
                ? 'grid-cols-1'
                : participants.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {participants.map((p) => (
              <article
                key={p.id}
                className={`relative flex min-h-80 flex-col justify-between overflow-hidden rounded-xl border bg-[#eceae3] p-5 transition-colors ${
                  p.isSpeaking
                    ? 'border-[#c9410e]'
                    : 'border-[#d9d5cc]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-md bg-white/90 px-2.5 py-1 font-medium text-[#141413] border border-[#d9d5cc]">
                    {p.isSpeaking && (
                      <span
                        className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#c9410e] align-middle"
                        aria-hidden="true"
                      />
                    )}
                    {p.displayName} {p.isLocal ? '(Local)' : ''}
                  </span>
                  <span className="rounded-md bg-white/90 px-2.5 py-1 text-[#59564e] border border-[#d9d5cc]">
                    {p.micOn ? (p.isSpeaking ? 'Speaking' : 'Mic On') : 'Muted'}
                  </span>
                </div>

                <div className="flex flex-1 flex-col items-center justify-center gap-3">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#d9d5cc] bg-white text-2xl font-semibold text-[#141413]">
                    {p.displayName.slice(0, 1).toUpperCase()}
                  </div>
                  <p className="text-xs text-[#59564e]">
                    {p.cameraOn ? 'Camera preview ready — connect signaling server to stream' : 'Camera off'}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs text-[#59564e]">
                  <span>{p.cameraOn ? 'Simulcast r0 / r1 / r2' : 'Audio only'}</span>
                  <span className="font-mono-data">SFU · mediasoup</span>
                </div>
              </article>
            ))}
          </section>

          <footer className="mt-6 flex justify-center">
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
        </div>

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
    </main>
  );
}
