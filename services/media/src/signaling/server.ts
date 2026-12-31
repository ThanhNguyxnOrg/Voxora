import { createHash } from 'node:crypto';
import type { IncomingMessage, Server } from 'node:http';
import type { ServerSignalNotification } from '@voxora/shared';
import { ServerSignalNotificationSchema } from '@voxora/shared';
import type { Socket } from 'node:net';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import type { RoomManager } from '../roomManager.js';
import type { SignalingHandlersOptions } from './handlers.js';
import { SignalingSession } from './handlers.js';
import { SignalingParticipant } from './participant.js';
import { extractRoomJoinToken, SIGNALING_PROTOCOL, verifyRoomJoinToken } from './auth.js';

export interface SignalingServerOptions extends Omit<SignalingHandlersOptions, 'roomManager'> {
  httpServer: Server;
  jwtSecret: string;
  allowedOrigin?: string;
  connectionRateLimiter?: { allow(key: string): Promise<boolean> };
  roomManager: Pick<RoomManager, 'getOrCreateRoom' | 'leaveParticipant' | 'getRoom' | 'getRooms'>;
}

type TrackedWebSocket = WebSocket & { isAlive: boolean };

export class SignalingServer {
  private readonly webSocketServer: WebSocketServer;
  private readonly sessions = new Set<SignalingSession>();
  private readonly heartbeat: ReturnType<typeof setInterval>;
  private readonly onUpgrade = (request: IncomingMessage, socket: Socket, head: Buffer) => {
    void this.handleUpgrade(request, socket, head);
  };

  constructor(private readonly options: SignalingServerOptions) {
    this.webSocketServer = new WebSocketServer({
      noServer: true,
      clientTracking: true,
      maxPayload: 64 * 1_024,
      perMessageDeflate: false,
      handleProtocols: (protocols) => protocols.has(SIGNALING_PROTOCOL) ? SIGNALING_PROTOCOL : false,
    });
    options.httpServer.on('upgrade', this.onUpgrade);
    this.heartbeat = setInterval(() => {
      for (const socket of this.webSocketServer.clients as Set<TrackedWebSocket>) {
        if (!socket.isAlive) {
          socket.terminate();
          continue;
        }
        socket.isAlive = false;
        socket.ping();
      }
    }, 5_000);
    this.heartbeat.unref();
  }

  async close(): Promise<void> {
    clearInterval(this.heartbeat);
    this.options.httpServer.off('upgrade', this.onUpgrade);
    await Promise.allSettled([...this.sessions].map((session) => session.shutdown()));

    await new Promise<void>((resolve, reject) => {
      this.webSocketServer.close((error) => error ? reject(error) : resolve());
    });
  }

  broadcastRoom(
    roomId: string,
    type: ServerSignalNotification['type'],
    payload: Record<string, unknown>,
  ): void {
    const room = this.options.roomManager.getRoom(roomId);
    if (!room) return;
    const notification = ServerSignalNotificationSchema.parse({ type, payload });
    for (const participant of room.participants) {
      if (participant instanceof SignalingParticipant) participant.send(notification);
    }
  }

  getMediaStats(): { activeRooms: number; activeParticipants: number; activeProducers: number; activeConsumers: number } {
    const rooms = this.options.roomManager.getRooms();
    const participants = rooms.flatMap((room) => room.participants)
      .filter((participant): participant is SignalingParticipant => participant instanceof SignalingParticipant);
    return {
      activeRooms: rooms.length,
      activeParticipants: participants.length,
      activeProducers: participants.reduce((count, participant) => count + participant.producers.size, 0),
      activeConsumers: participants.reduce((count, participant) => count + participant.consumers.size, 0),
    };
  }

  private async handleUpgrade(request: IncomingMessage, socket: Socket, head: Buffer): Promise<void> {
    let pathname: string;
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    } catch {
      this.reject(socket, 400, 'Bad Request');
      return;
    }

    if (pathname !== '/ws') {
      this.reject(socket, 404, 'Not Found');
      return;
    }

    const origin = request.headers.origin;
    if (origin && this.options.allowedOrigin) {
      try {
        if (new URL(origin).origin !== new URL(this.options.allowedOrigin).origin) {
          this.reject(socket, 403, 'Forbidden');
          return;
        }
      } catch {
        this.reject(socket, 403, 'Forbidden');
        return;
      }
    }

    if (this.options.connectionRateLimiter) {
      const address = socket.remoteAddress ?? 'unknown';
      const key = createHash('sha256').update(address).digest('hex');
      try {
        if (!(await this.options.connectionRateLimiter.allow(key))) {
          this.reject(socket, 429, 'Too Many Requests');
          return;
        }
      } catch {
        this.reject(socket, 503, 'Service Unavailable');
        return;
      }
    }

    const token = extractRoomJoinToken(request);
    if (!token) {
      this.reject(socket, 401, 'Unauthorized');
      return;
    }

    let claims;
    try {
      claims = await verifyRoomJoinToken(token, this.options.jwtSecret);
    } catch {
      this.reject(socket, 401, 'Unauthorized');
      return;
    }

    if (socket.destroyed) return;
    this.webSocketServer.handleUpgrade(request, socket, head, (webSocket) => {
      this.accept(webSocket, claims);
    });
  }

  private accept(webSocket: WebSocket, claims: Awaited<ReturnType<typeof verifyRoomJoinToken>>): void {
    const trackedSocket = webSocket as TrackedWebSocket;
    trackedSocket.isAlive = true;
    webSocket.on('pong', () => {
      trackedSocket.isAlive = true;
    });
    const session = new SignalingSession(webSocket, claims, this.options);
    this.sessions.add(session);

    webSocket.on('message', (data, isBinary) => {
      if (isBinary) {
        webSocket.close(1003, 'Text messages only');
        return;
      }
      void session.handleMessage(data.toString('utf8'));
    });
    webSocket.on('close', () => {
      session.handleSocketClosed();
      this.sessions.delete(session);
    });
    webSocket.on('error', () => {
      session.handleSocketClosed();
      this.sessions.delete(session);
    });
  }

  private reject(socket: Socket, status: number, reason: string): void {
    if (socket.destroyed) return;
    socket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  }
}
