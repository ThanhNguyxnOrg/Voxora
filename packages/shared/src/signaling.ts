import { z } from 'zod';

const payloadSchema = z.record(z.string(), z.unknown());
const requestIdSchema = z.string().min(1);

export const ClientSignalRequestSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('joinRoom'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('getRouterRtpCapabilities'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('createWebRtcTransport'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('connectTransport'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('restartIce'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('produce'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('closeProducer'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('pauseProducer'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('resumeProducer'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('consume'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('resumeConsumer'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('setConsumerPreferredLayers'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('hostAction'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('startRecording'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('stopRecording'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('startBroadcast'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('stopBroadcast'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
  z.object({ type: z.literal('leaveRoom'), requestId: requestIdSchema, payload: payloadSchema }).strict(),
]);

export type ClientSignalRequest = z.infer<typeof ClientSignalRequestSchema>;

export const ServerSignalNotificationSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('participantJoined'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('participantLeft'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('newProducer'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('producerClosed'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('producerPaused'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('activeSpeaker'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('waitingRoomUpdated'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('roomLocked'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('recordingStateChanged'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('broadcastStateChanged'), payload: payloadSchema }).strict(),
  z.object({ type: z.literal('forceDisconnected'), payload: payloadSchema }).strict(),
]);

export type ServerSignalNotification = z.infer<typeof ServerSignalNotificationSchema>;

export const ServerSignalResponseSchema = z.discriminatedUnion('ok', [
  z.object({
    requestId: requestIdSchema,
    ok: z.literal(true),
    payload: payloadSchema,
  }).strict(),
  z.object({
    requestId: requestIdSchema,
    ok: z.literal(false),
    error: z.object({ code: z.string().min(1), message: z.string().min(1) }).strict(),
  }).strict(),
]);

export type ServerSignalResponse = z.infer<typeof ServerSignalResponseSchema>;
