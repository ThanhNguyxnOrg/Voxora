import { ClientSignalRequestSchema } from '@voxora/shared';
import type {
  ClientSignalRequest,
  RoomJoinTokenPayload,
  ServerSignalNotification,
  ServerSignalResponse,
} from '@voxora/shared';
import { ServerSignalNotificationSchema, ServerSignalResponseSchema } from '@voxora/shared';
import type {
  Consumer,
  DtlsParameters,
  Producer,
  RtpCapabilities,
  RtpParameters,
  TransportListenInfo,
  WebRtcTransport,
} from 'mediasoup/types';
import { z } from 'zod';
import type { Room } from '../room.js';
import { E2eeEgressError } from '../room.js';
import type { RoomManager } from '../roomManager.js';
import { SignalingParticipant } from './participant.js';
import type { WebSocket } from 'ws';

const emptyPayload = z.object({}).strict();
const joinRoomPayload = z.object({ roomId: z.string().min(1).optional(), resumeToken: z.string().min(16).max(256).optional() }).strict();
const createTransportPayload = z.object({ direction: z.enum(['send', 'recv']) }).strict();
const transportIdPayload = z.object({ transportId: z.string().min(1) }).strict();
const connectTransportPayload = transportIdPayload.extend({ dtlsParameters: z.record(z.string(), z.unknown()) }).strict();
const producePayload = z.object({
  transportId: z.string().min(1),
  kind: z.enum(['audio', 'video']),
  rtpParameters: z.record(z.string(), z.unknown()),
}).strict();
const producerIdPayload = z.object({ producerId: z.string().min(1) }).strict();
const consumePayload = z.object({
  transportId: z.string().min(1),
  producerId: z.string().min(1),
  rtpCapabilities: z.record(z.string(), z.unknown()),
}).strict();
const consumerIdPayload = z.object({ consumerId: z.string().min(1) }).strict();
const preferredLayersPayload = consumerIdPayload.extend({
  spatialLayer: z.number().int().min(0).max(3),
  temporalLayer: z.number().int().min(0).max(3).optional(),
}).strict();
const hostActionPayload = z.object({
  action: z.enum(['muteAll', 'kick', 'lockRoom', 'admitGuest', 'spotlight']),
  targetParticipantId: z.string().min(1).optional(),
}).strict();

export class SignalHandlerError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = 'SignalHandlerError';
  }
}

export interface SignalingHandlersOptions {
  roomManager: Pick<RoomManager, 'getOrCreateRoom' | 'leaveParticipant'>;
  listenInfos: TransportListenInfo[];
  disconnectGraceMs?: number;
  startRecording?: (room: Room, participant: SignalingParticipant) => Promise<void>;
  stopRecording?: (room: Room, participant: SignalingParticipant) => Promise<void>;
  startBroadcast?: (room: Room, participant: SignalingParticipant) => Promise<void>;
  stopBroadcast?: (room: Room, participant: SignalingParticipant) => Promise<void>;
}

function parsePayload<T>(schema: z.ZodType<T>, payload: Record<string, unknown>): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new SignalHandlerError('invalid_request', 'Invalid signaling request payload');
  return parsed.data;
}

function requireRoom(room: Room | undefined): Room {
  if (!room) throw new SignalHandlerError('not_joined', 'Join a Room before sending this request');
  return room;
}

function requireParticipant(participant: SignalingParticipant | undefined): SignalingParticipant {
  if (!participant) throw new SignalHandlerError('not_joined', 'Join a Room before sending this request');
  return participant;
}

function requireTransport(participant: SignalingParticipant, transportId: string): WebRtcTransport {
  const transport = participant.transports.get(transportId);
  if (!transport) throw new SignalHandlerError('not_found', 'Transport not found');
  return transport;
}

export class SignalingSession {
  private room: Room | undefined;
  private participant: SignalingParticipant | undefined;
  private readonly disconnectGraceMs: number;

  constructor(
    private readonly socket: WebSocket,
    private readonly claims: RoomJoinTokenPayload,
    private readonly options: SignalingHandlersOptions,
  ) {
    this.disconnectGraceMs = options.disconnectGraceMs ?? 15_000;
  }

  async handleMessage(raw: string): Promise<void> {
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      this.sendError('unknown', 'invalid_json', 'Invalid JSON message');
      return;
    }

    const parsed = ClientSignalRequestSchema.safeParse(input);
    if (!parsed.success) {
      const requestId = typeof input === 'object' && input !== null && 'requestId' in input &&
        typeof input.requestId === 'string'
        ? input.requestId
        : 'unknown';
      this.sendError(requestId, 'invalid_request', 'Invalid signaling request');
      return;
    }

    const request = parsed.data;
    try {
      const payload = await this.dispatch(request);
      this.sendSuccess(request.requestId, payload);
      if (request.type === 'leaveRoom') await this.leaveRoom();
    } catch (error) {
      if (error instanceof SignalHandlerError) {
        this.sendError(request.requestId, error.code, error.message);
      } else if (error instanceof E2eeEgressError) {
        this.sendError(request.requestId, 'e2ee_egress_forbidden', error.message);
      } else {
        this.sendError(request.requestId, 'request_failed', 'The signaling request could not be completed');
      }
    }
  }

  handleSocketClosed(): void {
    const participant = this.participant;
    const room = this.room;
    if (!participant || !room || !participant.ownsSocket(this.socket)) return;

    participant.disconnect(this.disconnectGraceMs, () => {
      void this.options.roomManager.leaveParticipant(room.id, participant.id).then(() => {
        this.notifyRoom(room, 'participantLeft', { participantId: participant.id });
      }).catch(() => undefined);
    });
  }

  async shutdown(): Promise<void> {
    const participant = this.participant;
    const room = this.room;
    if (participant && room) {
      await this.options.roomManager.leaveParticipant(room.id, participant.id);
    }
    this.socket.close(1001, 'Media server shutting down');
  }

  private async dispatch(request: ClientSignalRequest): Promise<Record<string, unknown>> {
    if (request.type === 'joinRoom') return this.joinRoom(request.payload);
    if (request.type === 'leaveRoom') {
      parsePayload(emptyPayload, request.payload);
      requireParticipant(this.participant);
      return {};
    }

    const room = requireRoom(this.room);
    const participant = requireParticipant(this.participant);

    switch (request.type) {
      case 'getRouterRtpCapabilities':
        parsePayload(emptyPayload, request.payload);
        return { rtpCapabilities: room.router.rtpCapabilities };
      case 'createWebRtcTransport':
        return this.createWebRtcTransport(room, participant, request.payload);
      case 'connectTransport':
        return this.connectTransport(participant, request.payload);
      case 'restartIce':
        return this.restartIce(participant, request.payload);
      case 'produce':
        return this.produce(room, participant, request.payload);
      case 'closeProducer':
        return this.closeProducer(room, participant, request.payload);
      case 'pauseProducer':
        return this.setProducerPaused(room, participant, request.payload, true);
      case 'resumeProducer':
        return this.setProducerPaused(room, participant, request.payload, false);
      case 'consume':
        return this.consume(room, participant, request.payload);
      case 'resumeConsumer':
        return this.resumeConsumer(participant, request.payload);
      case 'setConsumerPreferredLayers':
        return this.setConsumerPreferredLayers(participant, request.payload);
      case 'hostAction':
        return this.hostAction(room, participant, request.payload);
      case 'startRecording':
        parsePayload(emptyPayload, request.payload);
        this.assertHost(participant);
        await room.startRecording(async () => {
          if (!this.options.startRecording) throw new SignalHandlerError('not_ready', 'Recording is not configured');
          await this.options.startRecording(room, participant);
        });
        this.notifyRoom(room, 'recordingStateChanged', { state: 'recording' });
        return {};
      case 'stopRecording':
        parsePayload(emptyPayload, request.payload);
        this.assertHost(participant);
        if (!this.options.stopRecording) throw new SignalHandlerError('not_ready', 'Recording is not configured');
        await this.options.stopRecording(room, participant);
        this.notifyRoom(room, 'recordingStateChanged', { state: 'stopped' });
        return {};
      case 'startBroadcast':
        parsePayload(emptyPayload, request.payload);
        this.assertHost(participant);
        await room.startBroadcast(async () => {
          if (!this.options.startBroadcast) throw new SignalHandlerError('not_ready', 'Broadcast is not configured');
          await this.options.startBroadcast(room, participant);
        });
        this.notifyRoom(room, 'broadcastStateChanged', { state: 'live' });
        return {};
      case 'stopBroadcast':
        parsePayload(emptyPayload, request.payload);
        this.assertHost(participant);
        if (!this.options.stopBroadcast) throw new SignalHandlerError('not_ready', 'Broadcast is not configured');
        await this.options.stopBroadcast(room, participant);
        this.notifyRoom(room, 'broadcastStateChanged', { state: 'stopped' });
        return {};
      default:
        throw new SignalHandlerError('not_implemented', 'This signaling request is not implemented');
    }
  }

  private async joinRoom(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (this.participant) throw new SignalHandlerError('already_joined', 'This signaling session already joined a Room');
    const input = parsePayload(joinRoomPayload, payload);
    if (input.roomId && input.roomId !== this.claims.roomId) {
      throw new SignalHandlerError('wrong_room', 'Room join token is scoped to a different Room');
    }

    const room = await this.options.roomManager.getOrCreateRoom(this.claims.roomId, {
      e2eeEnabled: this.claims.e2eeEnabled,
    });
    const isHost = !this.claims.isGuest && this.claims.role === 'host';
    if (room.locked && !isHost) throw new SignalHandlerError('room_locked', 'This Room is locked');

    const existing = room.getParticipantByUserId(this.claims.sub);
    let participant: SignalingParticipant;
    let resumeToken: string;
    let resumed = false;

    if (
      existing instanceof SignalingParticipant &&
      existing.isDisconnected &&
      input.resumeToken &&
      existing.matchesResumeToken(input.resumeToken)
    ) {
      participant = existing;
      participant.attach(this.socket);
      resumeToken = input.resumeToken;
      resumed = true;
    } else {
      if (existing instanceof SignalingParticipant) {
        existing.send({ type: 'forceDisconnected', payload: { reason: 'session_replaced' } });
        existing.closeSocket(4002, 'Session moved to another device');
      }
      resumeToken = SignalingParticipant.createResumeToken();
      participant = new SignalingParticipant(this.claims, resumeToken, this.socket);
      room.addParticipant(participant);
    }

    this.room = room;
    this.participant = participant;
    const otherParticipants = room.participants
      .filter((entry): entry is SignalingParticipant => entry instanceof SignalingParticipant && entry.id !== participant.id)
      .map((entry) => ({ participantId: entry.id, userId: entry.userId, displayName: entry.claims.displayName, isGuest: entry.claims.isGuest }));
    const producers = room.participants
      .filter((entry): entry is SignalingParticipant => entry instanceof SignalingParticipant && entry.id !== participant.id)
      .flatMap((entry) => [...entry.producers.values()].map((producer) => ({
        producerId: producer.id,
        participantId: entry.id,
        kind: producer.kind,
      })));

    if (!resumed) {
      this.notifyRoom(room, 'participantJoined', {
        participantId: participant.id,
        userId: participant.userId,
        displayName: participant.claims.displayName,
        isGuest: participant.claims.isGuest,
      }, participant.id);
    }

    return {
      participantId: participant.id,
      resumeToken,
      rtpCapabilities: room.router.rtpCapabilities,
      participants: otherParticipants,
      producers,
      resumed,
    };
  }

  private async createWebRtcTransport(
    room: Room,
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const { direction } = parsePayload(createTransportPayload, payload);
    const transport = await room.router.createWebRtcTransport({
      listenInfos: this.options.listenInfos,
      initialAvailableOutgoingBitrate: 1_000_000,
      appData: { participantId: participant.id, direction },
    });
    participant.transports.set(transport.id, transport);
    transport.on('routerclose', () => {
      participant.transports.delete(transport.id);
      participant.send({ type: 'forceDisconnected', payload: { reason: 'router_closed' } });
    });

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
      sctpParameters: transport.sctpParameters,
    };
  }

  private async connectTransport(
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const input = parsePayload(connectTransportPayload, payload);
    await requireTransport(participant, input.transportId).connect({
      dtlsParameters: input.dtlsParameters as unknown as DtlsParameters,
    });
    return {};
  }

  private async restartIce(
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const { transportId } = parsePayload(transportIdPayload, payload);
    return { iceParameters: await requireTransport(participant, transportId).restartIce() };
  }

  private async produce(
    room: Room,
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const input = parsePayload(producePayload, payload);
    const transport = requireTransport(participant, input.transportId);
    if (transport.appData.direction !== 'send') {
      throw new SignalHandlerError('wrong_direction', 'Producer requires a send transport');
    }
    const producer = await transport.produce({
      kind: input.kind,
      rtpParameters: input.rtpParameters as unknown as RtpParameters,
      appData: { participantId: participant.id, userId: participant.userId },
    });
    participant.producers.set(producer.id, producer);

    if (producer.kind === 'audio') {
      await room.audioLevelObserver.addProducer({ producerId: producer.id });
    }
    producer.on('transportclose', () => {
      participant.producers.delete(producer.id);
      this.notifyRoom(room, 'producerClosed', { producerId: producer.id, participantId: participant.id });
    });

    this.notifyRoom(room, 'newProducer', {
      producerId: producer.id,
      participantId: participant.id,
      kind: producer.kind,
    }, participant.id);
    return { id: producer.id };
  }

  private async closeProducer(
    room: Room,
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const { producerId } = parsePayload(producerIdPayload, payload);
    const producer = participant.producers.get(producerId);
    if (!producer) throw new SignalHandlerError('not_found', 'Producer not found');
    if (producer.kind === 'audio') {
      await room.audioLevelObserver.removeProducer({ producerId });
    }
    participant.producers.delete(producerId);
    producer.close();
    this.notifyRoom(room, 'producerClosed', { producerId, participantId: participant.id });
    return {};
  }

  private async setProducerPaused(
    room: Room,
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
    paused: boolean,
  ): Promise<Record<string, unknown>> {
    const { producerId } = parsePayload(producerIdPayload, payload);
    const producer = participant.producers.get(producerId);
    if (!producer) throw new SignalHandlerError('not_found', 'Producer not found');
    if (paused) await producer.pause();
    else await producer.resume();
    this.notifyRoom(room, 'producerPaused', { producerId, participantId: participant.id, paused });
    return {};
  }

  private async consume(
    room: Room,
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const input = parsePayload(consumePayload, payload);
    const producerOwner = room.participants
      .find((entry): entry is SignalingParticipant => entry instanceof SignalingParticipant && entry.producers.has(input.producerId));
    const producer: Producer | undefined = producerOwner?.producers.get(input.producerId);
    if (!producer) throw new SignalHandlerError('not_found', 'Producer not found');

    const rtpCapabilities = input.rtpCapabilities as unknown as RtpCapabilities;
    if (!room.router.canConsume({ producerId: producer.id, rtpCapabilities })) {
      throw new SignalHandlerError('cannot_consume', 'The requested media is not compatible with this client');
    }

    const transport = requireTransport(participant, input.transportId);
    if (transport.appData.direction !== 'recv') {
      throw new SignalHandlerError('wrong_direction', 'Consumer requires a receive transport');
    }
    const consumer: Consumer = await transport.consume({
      producerId: producer.id,
      rtpCapabilities,
      paused: true,
      appData: { participantId: participant.id },
    });
    participant.consumers.set(consumer.id, consumer);
    consumer.on('producerclose', () => {
      participant.consumers.delete(consumer.id);
      participant.send({ type: 'producerClosed', payload: { producerId: producer.id } });
    });
    consumer.on('producerpause', () => {
      participant.send({ type: 'producerPaused', payload: { producerId: producer.id, paused: true } });
    });
    consumer.on('producerresume', () => {
      participant.send({ type: 'producerPaused', payload: { producerId: producer.id, paused: false } });
    });

    return {
      id: consumer.id,
      producerId: producer.id,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters,
      type: consumer.type,
      producerPaused: consumer.producerPaused,
    };
  }

  private async resumeConsumer(
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const { consumerId } = parsePayload(consumerIdPayload, payload);
    const consumer = participant.consumers.get(consumerId);
    if (!consumer) throw new SignalHandlerError('not_found', 'Consumer not found');
    await consumer.resume();
    return {};
  }

  private async setConsumerPreferredLayers(
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const input = parsePayload(preferredLayersPayload, payload);
    const consumer = participant.consumers.get(input.consumerId);
    if (!consumer) throw new SignalHandlerError('not_found', 'Consumer not found');
    await consumer.setPreferredLayers({
      spatialLayer: input.spatialLayer,
      ...(input.temporalLayer === undefined ? {} : { temporalLayer: input.temporalLayer }),
    });
    return {};
  }

  private async hostAction(
    room: Room,
    participant: SignalingParticipant,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    const input = parsePayload(hostActionPayload, payload);
    this.assertHost(participant);

    switch (input.action) {
      case 'muteAll': {
        for (const entry of room.participants) {
          if (!(entry instanceof SignalingParticipant) || entry.id === participant.id) continue;
          for (const producer of entry.producers.values()) {
            if (producer.kind === 'audio' && !producer.paused) {
              await producer.pause();
              this.notifyRoom(room, 'producerPaused', { producerId: producer.id, participantId: entry.id, paused: true });
            }
          }
        }
        return {};
      }
      case 'kick': {
        if (!input.targetParticipantId) throw new SignalHandlerError('invalid_request', 'targetParticipantId is required');
        const target = room.getParticipant(input.targetParticipantId);
        if (!target) throw new SignalHandlerError('not_found', 'Participant not found');
        if (target instanceof SignalingParticipant) {
          target.send({ type: 'forceDisconnected', payload: { reason: 'kicked' } });
        }
        await this.options.roomManager.leaveParticipant(room.id, target.id);
        this.notifyRoom(room, 'participantLeft', { participantId: target.id });
        return {};
      }
      case 'lockRoom':
        room.locked = true;
        this.notifyRoom(room, 'roomLocked', { locked: true });
        return {};
      case 'spotlight':
        if (!input.targetParticipantId || !room.getParticipant(input.targetParticipantId)) {
          throw new SignalHandlerError('not_found', 'Participant not found');
        }
        this.notifyRoom(room, 'activeSpeaker', { participantId: input.targetParticipantId, spotlight: true });
        return {};
      case 'admitGuest':
        throw new SignalHandlerError('not_ready', 'Waiting Room admission is not configured');
    }
  }

  private async leaveRoom(): Promise<void> {
    const room = this.room;
    const participant = this.participant;
    if (!room || !participant) return;
    this.room = undefined;
    this.participant = undefined;
    await this.options.roomManager.leaveParticipant(room.id, participant.id);
    this.notifyRoom(room, 'participantLeft', { participantId: participant.id });
  }

  private assertHost(participant: SignalingParticipant): void {
    if (participant.claims.isGuest || participant.claims.role !== 'host') {
      throw new SignalHandlerError('forbidden', 'Host permission is required');
    }
  }

  private notifyRoom(
    room: Room,
    type: ServerSignalNotification['type'],
    payload: Record<string, unknown>,
    skipParticipantId?: string,
  ): void {
    const notification = ServerSignalNotificationSchema.parse({ type, payload });
    for (const participant of room.participants) {
      if (participant instanceof SignalingParticipant && participant.id !== skipParticipantId) {
        participant.send(notification);
      }
    }
  }

  private sendSuccess(requestId: string, payload: Record<string, unknown>): void {
    this.send(ServerSignalResponseSchema.parse({ requestId, ok: true, payload }));
  }

  private sendError(requestId: string, code: string, message: string): void {
    this.send(ServerSignalResponseSchema.parse({ requestId, ok: false, error: { code, message } }));
  }

  private send(message: ServerSignalResponse | ServerSignalNotification): void {
    if (this.socket.readyState === 1) this.socket.send(JSON.stringify(message));
  }
}
