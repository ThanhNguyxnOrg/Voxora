import type { AudioLevelObserver, Router } from 'mediasoup/types';

export interface RoomParticipant {
  id: string;
  userId: string;
  close(): void;
}

export class E2eeEgressError extends Error {
  readonly statusCode = 409;

  constructor(action: 'Recording' | 'Broadcast') {
    super(`${action} is not available in an E2EE Room`);
    this.name = 'E2eeEgressError';
  }
}

export class Room {
  locked = false;
  private readonly participantsById = new Map<string, RoomParticipant>();
  private readonly participantByUser = new Map<string, RoomParticipant>();
  private closed = false;

  constructor(
    readonly id: string,
    readonly e2eeEnabled: boolean,
    readonly router: Router,
    readonly audioLevelObserver: AudioLevelObserver,
    onActiveSpeaker?: (producerId: string | null, volume?: number) => void,
  ) {
    audioLevelObserver.on('volumes', (volumes) => {
      const loudest = volumes[0];
      if (loudest) onActiveSpeaker?.(loudest.producer.id, loudest.volume);
    });
    audioLevelObserver.on('silence', () => onActiveSpeaker?.(null));
  }

  get participants(): readonly RoomParticipant[] {
    return [...this.participantsById.values()];
  }

  get participantCount(): number {
    return this.participantsById.size;
  }

  getParticipant(participantId: string): RoomParticipant | undefined {
    return this.participantsById.get(participantId);
  }

  getParticipantByUserId(userId: string): RoomParticipant | undefined {
    return this.participantByUser.get(userId);
  }

  addParticipant(participant: RoomParticipant): void {
    if (this.closed) throw new Error('Cannot add a Participant to a closed Room');
    if (!participant.id || !participant.userId) throw new Error('Participant id and userId are required');

    const idCollision = this.participantsById.get(participant.id);
    if (idCollision === participant) return;
    if (idCollision && idCollision.userId !== participant.userId) {
      throw new Error('Participant id is already in use');
    }

    const existing = this.participantByUser.get(participant.userId);
    if (existing) this.removeParticipant(existing.id);

    this.participantsById.set(participant.id, participant);
    this.participantByUser.set(participant.userId, participant);
  }

  removeParticipant(participantId: string): boolean {
    const participant = this.participantsById.get(participantId);
    if (!participant) return false;

    this.participantsById.delete(participantId);
    this.participantByUser.delete(participant.userId);
    try {
      participant.close();
    } catch (error) {
      console.error(`Failed to close Participant ${participant.id} in Room ${this.id}:`, error);
    }
    return true;
  }

  async startRecording(start: () => Promise<void>): Promise<void> {
    this.assertOpen();
    if (this.e2eeEnabled) throw new E2eeEgressError('Recording');
    await start();
  }

  async startBroadcast(start: () => Promise<void>): Promise<void> {
    this.assertOpen();
    if (this.e2eeEnabled) throw new E2eeEgressError('Broadcast');
    await start();
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;

    for (const participant of this.participantsById.values()) {
      try {
        participant.close();
      } catch (error) {
        console.error(`Failed to close Participant ${participant.id} in Room ${this.id}:`, error);
      }
    }
    this.participantsById.clear();
    this.participantByUser.clear();
    try {
      this.audioLevelObserver.close();
    } catch (error) {
      console.error(`Failed to close AudioLevelObserver in Room ${this.id}:`, error);
    }
    try {
      this.router.close();
    } catch (error) {
      console.error(`Failed to close Router in Room ${this.id}:`, error);
    }
  }

  private assertOpen(): void {
    if (this.closed) throw new Error('Room is closed');
  }
}
