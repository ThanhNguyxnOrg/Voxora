import { Device, type types as mediasoupTypes } from 'mediasoup-client';

export const VIDEO_SIMULCAST_ENCODINGS: mediasoupTypes.RtpEncodingParameters[] = [
  { rid: 'r0', maxBitrate: 150_000, scaleResolutionDownBy: 4 },
  { rid: 'r1', maxBitrate: 500_000, scaleResolutionDownBy: 2 },
  { rid: 'r2', maxBitrate: 1_500_000, scaleResolutionDownBy: 1 },
];

export interface SignalingEnvelope {
  type: string;
  requestId: string;
  payload: Record<string, unknown>;
}

interface PendingRequest {
  resolve: (value: Record<string, unknown>) => void;
  reject: (reason: Error) => void;
}

export class VoxoraMediaClient {
  private ws: WebSocket | null = null;
  private device: Device | null = null;
  private sendTransport: mediasoupTypes.Transport | null = null;
  private recvTransport: mediasoupTypes.Transport | null = null;
  private readonly pending = new Map<string, PendingRequest>();
  private requestCounter = 0;

  readonly producers = new Map<string, mediasoupTypes.Producer>();
  readonly consumers = new Map<string, mediasoupTypes.Consumer>();

  onNotification?: (type: string, payload: Record<string, unknown>) => void;
  onConnectionStateChange?: (state: 'connecting' | 'connected' | 'reconnecting' | 'disconnected') => void;

  async connect(wsUrl: string, token: string): Promise<void> {
    this.onConnectionStateChange?.('connecting');

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(wsUrl, ['voxora.v1', `voxora.auth.${token}`]);
      this.ws = ws;

      ws.onopen = () => {
        this.onConnectionStateChange?.('connected');
        resolve();
      };
      ws.onerror = () => reject(new Error('WebSocket signaling connection failed'));
      ws.onclose = () => {
        this.onConnectionStateChange?.('disconnected');
        for (const req of this.pending.values()) {
          req.reject(new Error('Signaling connection closed'));
        }
        this.pending.clear();
      };
      ws.onmessage = (event) => this.handleMessage(String(event.data));
    });

    const capabilities = await this.request('getRouterRtpCapabilities', {});
    this.device = new Device();
    await this.device.load({
      routerRtpCapabilities: capabilities.rtpCapabilities as mediasoupTypes.RtpCapabilities,
    });
  }

  private handleMessage(raw: string): void {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    if (typeof msg.requestId === 'string') {
      const pending = this.pending.get(msg.requestId);
      if (!pending) return;
      this.pending.delete(msg.requestId);
      if (msg.error) {
        pending.reject(new Error(String(msg.error)));
      } else {
        pending.resolve((msg.payload ?? {}) as Record<string, unknown>);
      }
      return;
    }

    if (typeof msg.type === 'string') {
      this.onNotification?.(msg.type, (msg.payload ?? {}) as Record<string, unknown>);
    }
  }

  request(type: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('Signaling socket is not open'));
    }
    const requestId = `req_${++this.requestCounter}`;
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      this.ws!.send(JSON.stringify({ type, requestId, payload }));
    });
  }

  async ensureSendTransport(iceServers?: RTCIceServer[]): Promise<mediasoupTypes.Transport> {
    if (this.sendTransport) return this.sendTransport;
    if (!this.device) throw new Error('Device not initialized');

    const params = await this.request('createWebRtcTransport', { direction: 'send' });
    const transport = this.device.createSendTransport({
      ...(params as unknown as mediasoupTypes.TransportOptions),
      iceServers,
    });

    transport.on('connect', ({ dtlsParameters }, callback, errback) => {
      this.request('connectTransport', { transportId: transport.id, dtlsParameters })
        .then(() => callback())
        .catch((err) => errback(err instanceof Error ? err : new Error(String(err))));
    });

    transport.on('produce', ({ kind, rtpParameters, appData }, callback, errback) => {
      this.request('produce', { transportId: transport.id, kind, rtpParameters, appData })
        .then((res) => callback({ id: String(res.producerId) }))
        .catch((err) => errback(err instanceof Error ? err : new Error(String(err))));
    });

    this.sendTransport = transport;
    return transport;
  }

  async ensureRecvTransport(iceServers?: RTCIceServer[]): Promise<mediasoupTypes.Transport> {
    if (this.recvTransport) return this.recvTransport;
    if (!this.device) throw new Error('Device not initialized');

    const params = await this.request('createWebRtcTransport', { direction: 'recv' });
    const transport = this.device.createRecvTransport({
      ...(params as unknown as mediasoupTypes.TransportOptions),
      iceServers,
    });

    transport.on('connect', ({ dtlsParameters }, callback, errback) => {
      this.request('connectTransport', { transportId: transport.id, dtlsParameters })
        .then(() => callback())
        .catch((err) => errback(err instanceof Error ? err : new Error(String(err))));
    });

    this.recvTransport = transport;
    return transport;
  }

  async publishTrack(track: MediaStreamTrack, source: 'mic' | 'camera' | 'screen'): Promise<mediasoupTypes.Producer> {
    const transport = await this.ensureSendTransport();
    const isCamera = source === 'camera';
    const producer = await transport.produce({
      track,
      encodings: isCamera ? VIDEO_SIMULCAST_ENCODINGS : undefined,
      codecOptions: isCamera ? { videoGoogleStartBitrate: 1000 } : undefined,
      appData: { source },
    });
    this.producers.set(producer.id, producer);
    return producer;
  }

  async setConsumerPreferredLayers(consumerId: string, spatialLayer: number, temporalLayer = 2): Promise<void> {
    await this.request('setConsumerPreferredLayers', { consumerId, spatialLayer, temporalLayer });
  }

  async getStats(): Promise<RTCStatsReport[]> {
    const reports: RTCStatsReport[] = [];
    if (this.sendTransport) reports.push(await this.sendTransport.getStats());
    if (this.recvTransport) reports.push(await this.recvTransport.getStats());
    return reports;
  }

  close(): void {
    for (const producer of this.producers.values()) producer.close();
    for (const consumer of this.consumers.values()) consumer.close();
    this.producers.clear();
    this.consumers.clear();
    this.sendTransport?.close();
    this.recvTransport?.close();
    this.sendTransport = null;
    this.recvTransport = null;
    this.ws?.close();
    this.ws = null;
  }
}
