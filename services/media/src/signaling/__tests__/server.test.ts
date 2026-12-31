import { createServer } from 'node:http';
import { once } from 'node:events';
import { SignJWT } from 'jose';
import type { AudioLevelObserver, Router } from 'mediasoup/types';
import WebSocket from 'ws';
import { describe, expect, it } from 'vitest';
import { Room } from '../../room.js';
import { SIGNALING_PROTOCOL } from '../auth.js';
import { SignalingServer } from '../server.js';
import type { SignalingServerOptions } from '../server.js';

const secret = 'a-media-jwt-secret-used-by-signaling-tests-32';

async function createToken(): Promise<string> {
  return new SignJWT({
    displayName: 'Ada',
    roomId: 'room-123',
    role: 'participant',
    isGuest: false,
    e2eeEnabled: false,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('voxora-api')
    .setAudience('voxora-media')
    .setSubject('user-123')
    .setExpirationTime('60s')
    .sign(new TextEncoder().encode(secret));
}

describe('SignalingServer', () => {
  it('authenticates the WebSocket subprotocol and serves a correlated join response', async () => {
    const httpServer = createServer();
    const router = {
      rtpCapabilities: { codecs: [], headerExtensions: [] },
      close() {},
      on() {},
    } as unknown as Router;
    const observer = { close() {}, on() {} } as unknown as AudioLevelObserver;
    const room = new Room('room-123', false, router, observer);
    const options: SignalingServerOptions = {
      httpServer,
      jwtSecret: secret,
      allowedOrigin: 'https://voxora.example',
      roomManager: {
        async getOrCreateRoom() {
          return room;
        },
        async leaveParticipant(_roomId, participantId) {
          room.removeParticipant(participantId);
        },
      },
      listenInfos: [],
    };
    const signaling = new SignalingServer(options);
    httpServer.listen(0, '127.0.0.1');
    await once(httpServer, 'listening');
    const address = httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Expected TCP address');
    const token = await createToken();
    const socket = new WebSocket(`ws://127.0.0.1:${address.port}/ws`, [
      SIGNALING_PROTOCOL,
      `voxora.auth.${token}`,
    ]);

    try {
      await once(socket, 'open');
      socket.send(JSON.stringify({ type: 'joinRoom', requestId: 'join-1', payload: { roomId: 'room-123' } }));
      const [rawMessage] = await once(socket, 'message');
      const response = JSON.parse(rawMessage.toString()) as Record<string, unknown>;

      expect(socket.protocol).toBe(SIGNALING_PROTOCOL);
      expect(response).toMatchObject({ requestId: 'join-1', ok: true });

      const unauthenticated = new WebSocket(`ws://127.0.0.1:${address.port}/ws`, SIGNALING_PROTOCOL);
      const [request, rejectedResponse] = await once(unauthenticated, 'unexpected-response');
      request.destroy();
      rejectedResponse.resume();
      expect(rejectedResponse.statusCode).toBe(401);

      const forbiddenOrigin = new WebSocket(
        `ws://127.0.0.1:${address.port}/ws`,
        [SIGNALING_PROTOCOL, 'voxora.auth.not-a-real-token'],
        { headers: { origin: 'https://evil.example' } },
      );
      const [originRequest, originResponse] = await once(forbiddenOrigin, 'unexpected-response');
      originRequest.destroy();
      originResponse.resume();
      expect(originResponse.statusCode).toBe(403);
    } finally {
      await signaling.close();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    }
  });
});
