import { vi, describe, expect, it } from 'vitest';
import type { AudioLevelObserver, Router } from 'mediasoup/types';
import { Room } from '../../room.js';
import { SignalingSession } from '../handlers.js';
import type { RoomJoinTokenPayload } from '@voxora/shared';
import type { WebSocket } from 'ws';

const participantClaims: RoomJoinTokenPayload = {
  sub: 'user-123',
  displayName: 'Ada',
  roomId: 'room-123',
  role: 'participant',
  isGuest: false,
  e2eeEnabled: false,
  exp: Math.floor(Date.now() / 1_000) + 60,
};

class FakeSocket {
  readyState = 1;
  readonly messages: string[] = [];
  closeCode: number | undefined;

  send(message: string): void {
    this.messages.push(message);
  }

  close(code?: number): void {
    this.closeCode = code;
    this.readyState = 3;
  }

  responses() {
    return this.messages.map((message) => JSON.parse(message) as Record<string, unknown>);
  }
}

function createHarness(options: { e2eeEnabled?: boolean; disconnectGraceMs?: number } = {}) {
  const router = {
    rtpCapabilities: { codecs: [], headerExtensions: [] },
    close: vi.fn(),
    on: vi.fn(),
  } as unknown as Router;
  const observer = { close: vi.fn(), on: vi.fn() } as unknown as AudioLevelObserver;
  const room = new Room('room-123', options.e2eeEnabled ?? false, router, observer);
  const roomManager = {
    getOrCreateRoom: vi.fn(async () => room),
    leaveParticipant: vi.fn(async (_roomId: string, participantId: string) => {
      room.removeParticipant(participantId);
    }),
  };
  const sessionOptions = {
    roomManager,
    listenInfos: [],
    disconnectGraceMs: options.disconnectGraceMs ?? 15_000,
  };

  return { room, roomManager, sessionOptions };
}

async function join(session: SignalingSession, roomId = 'room-123', resumeToken?: string) {
  await session.handleMessage(JSON.stringify({
    type: 'joinRoom',
    requestId: 'join-1',
    payload: { roomId, ...(resumeToken ? { resumeToken } : {}) },
  }));
}

describe('signaling request handling', () => {
  it('rejects unknown message types and malformed payloads with structured errors', async () => {
    const { sessionOptions } = createHarness();
    const socket = new FakeSocket();
    const session = new SignalingSession(socket as unknown as WebSocket, participantClaims, sessionOptions);

    await session.handleMessage(JSON.stringify({ type: 'launchRocket', requestId: 'unknown-1', payload: {} }));
    await join(session);
    await session.handleMessage(JSON.stringify({
      type: 'createWebRtcTransport',
      requestId: 'bad-payload-1',
      payload: {},
    }));

    expect(socket.responses().find((response) => response.requestId === 'unknown-1')).toMatchObject({
      requestId: 'unknown-1',
      ok: false,
      error: { code: 'invalid_request' },
    });
    expect(socket.responses().find((response) => response.requestId === 'bad-payload-1')).toMatchObject({
      requestId: 'bad-payload-1',
      ok: false,
      error: { code: 'invalid_request' },
    });
  });

  it('rejects a requested Room that does not match the handshake token', async () => {
    const { roomManager, sessionOptions } = createHarness();
    const socket = new FakeSocket();
    const session = new SignalingSession(socket as unknown as WebSocket, participantClaims, sessionOptions);

    await join(session, 'another-room');

    expect(socket.responses().at(-1)).toMatchObject({
      ok: false,
      error: { code: 'wrong_room' },
    });
    expect(roomManager.getOrCreateRoom).not.toHaveBeenCalled();
  });

  it('denies Host actions to an unauthenticated Guest', async () => {
    const { room, sessionOptions } = createHarness();
    const socket = new FakeSocket();
    const guestClaims = { ...participantClaims, sub: 'guest-1', isGuest: true, role: 'guest' };
    const session = new SignalingSession(socket as unknown as WebSocket, guestClaims, sessionOptions);
    await join(session);

    await session.handleMessage(JSON.stringify({
      type: 'hostAction',
      requestId: 'host-action-1',
      payload: { action: 'lockRoom' },
    }));

    expect(socket.responses().at(-1)).toMatchObject({
      requestId: 'host-action-1',
      ok: false,
      error: { code: 'forbidden' },
    });
    expect(room.locked).toBe(false);
  });

  it('requires Host permission to start Recording in a non-E2EE Room', async () => {
    const { sessionOptions } = createHarness();
    const startRecording = vi.fn(async () => undefined);
    const socket = new FakeSocket();
    const session = new SignalingSession(socket as unknown as WebSocket, participantClaims, {
      ...sessionOptions,
      startRecording,
    });
    await join(session);

    await session.handleMessage(JSON.stringify({
      type: 'startRecording',
      requestId: 'record-unauthorized-1',
      payload: {},
    }));

    expect(socket.responses().at(-1)).toMatchObject({
      requestId: 'record-unauthorized-1',
      ok: false,
      error: { code: 'forbidden' },
    });
    expect(startRecording).not.toHaveBeenCalled();
  });

  it('rejects Recording in an E2EE Room before invoking the egress service', async () => {
    const { sessionOptions } = createHarness({ e2eeEnabled: true });
    const startRecording = vi.fn(async () => undefined);
    const socket = new FakeSocket();
    const hostClaims = { ...participantClaims, role: 'host', e2eeEnabled: true };
    const session = new SignalingSession(socket as unknown as WebSocket, hostClaims, {
      ...sessionOptions,
      startRecording,
    });
    await join(session);

    await session.handleMessage(JSON.stringify({
      type: 'startRecording',
      requestId: 'record-1',
      payload: {},
    }));

    expect(socket.responses().at(-1)).toMatchObject({
      requestId: 'record-1',
      ok: false,
      error: { code: 'e2ee_egress_forbidden' },
    });
    expect(startRecording).not.toHaveBeenCalled();
  });

  it('resumes the same Participant inside the reconnect grace window', async () => {
    vi.useFakeTimers();
    const { room, sessionOptions } = createHarness({ disconnectGraceMs: 15_000 });
    const firstSocket = new FakeSocket();
    const firstSession = new SignalingSession(firstSocket as unknown as WebSocket, participantClaims, sessionOptions);
    await join(firstSession);
    const firstResponse = firstSocket.responses().at(-1) as { payload: { participantId: string; resumeToken: string } };

    firstSession.handleSocketClosed();

    const secondSocket = new FakeSocket();
    const secondSession = new SignalingSession(secondSocket as unknown as WebSocket, participantClaims, sessionOptions);
    await join(secondSession, 'room-123', firstResponse.payload.resumeToken);
    const secondResponse = secondSocket.responses().at(-1) as { payload: { participantId: string; resumed: boolean } };

    await vi.advanceTimersByTimeAsync(15_000);

    expect(secondResponse.payload.participantId).toBe(firstResponse.payload.participantId);
    expect(secondResponse.payload.resumed).toBe(true);
    expect(room.participantCount).toBe(1);
    expect(sessionOptions.roomManager.leaveParticipant).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
