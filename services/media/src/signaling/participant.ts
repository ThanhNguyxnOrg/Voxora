import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { RoomJoinTokenPayload } from '@voxora/shared';
import type { Consumer, Producer, WebRtcTransport } from 'mediasoup/types';
import type { WebSocket } from 'ws';
import type { RoomParticipant } from '../room.js';

function hashResumeToken(token: string): Buffer {
  return createHash('sha256').update(token).digest();
}

export class SignalingParticipant implements RoomParticipant {
  readonly id = randomUUID();
  readonly transports = new Map<string, WebRtcTransport>();
  readonly producers = new Map<string, Producer>();
  readonly consumers = new Map<string, Consumer>();
  private socket: WebSocket | null;
  private disconnectTimer: ReturnType<typeof setTimeout> | undefined;
  private closed = false;
  private readonly resumeTokenHash: Buffer;

  constructor(
    readonly claims: RoomJoinTokenPayload,
    resumeToken: string,
    socket: WebSocket,
  ) {
    this.resumeTokenHash = hashResumeToken(resumeToken);
    this.socket = socket;
  }

  get userId(): string {
    return this.claims.sub;
  }

  get isDisconnected(): boolean {
    return this.socket === null && !this.closed;
  }

  ownsSocket(socket: WebSocket): boolean {
    return this.socket === socket;
  }

  attach(socket: WebSocket): void {
    if (this.closed) throw new Error('Cannot resume a closed Participant');
    if (this.disconnectTimer) clearTimeout(this.disconnectTimer);
    this.disconnectTimer = undefined;
    this.socket = socket;
  }

  matchesResumeToken(token: string): boolean {
    const candidate = hashResumeToken(token);
    return timingSafeEqual(this.resumeTokenHash, candidate);
  }

  disconnect(graceMs: number, onExpired: () => void): void {
    if (this.closed) return;
    this.socket = null;
    if (this.disconnectTimer) clearTimeout(this.disconnectTimer);
    this.disconnectTimer = setTimeout(() => {
      this.disconnectTimer = undefined;
      if (this.isDisconnected) onExpired();
    }, graceMs);
    this.disconnectTimer.unref();
  }

  send(message: unknown): void {
    if (this.socket?.readyState !== 1) return;
    this.socket.send(JSON.stringify(message));
  }

  closeSocket(code: number, reason: string): void {
    if (this.socket?.readyState === 1) this.socket.close(code, reason);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    if (this.disconnectTimer) clearTimeout(this.disconnectTimer);
    this.disconnectTimer = undefined;
    this.closeSocket(4001, 'Participant session closed');

    for (const consumer of this.consumers.values()) consumer.close();
    for (const producer of this.producers.values()) producer.close();
    for (const transport of this.transports.values()) transport.close();
    this.consumers.clear();
    this.producers.clear();
    this.transports.clear();
    this.socket = null;
  }

  static createResumeToken(): string {
    return randomBytes(32).toString('base64url');
  }
}
