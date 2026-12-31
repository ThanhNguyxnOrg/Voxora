import {
  collectDefaultMetrics,
  Counter,
  Gauge,
  Registry,
} from '@prometheus-io/client';

export function createMediaMetrics() {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry });

  const activeRooms = new Gauge({
    name: 'voxora_media_active_rooms',
    help: 'Number of Rooms currently hosted by this media node',
    registers: [registry],
  });
  const activeParticipants = new Gauge({
    name: 'voxora_media_active_participants',
    help: 'Number of Participants currently connected to this media node',
    registers: [registry],
  });
  const activeProducers = new Gauge({
    name: 'voxora_media_active_producers',
    help: 'Number of active media Producers on this media node',
    registers: [registry],
  });
  const activeConsumers = new Gauge({
    name: 'voxora_media_active_consumers',
    help: 'Number of active media Consumers on this media node',
    registers: [registry],
  });
  const workerRestarts = new Counter({
    name: 'voxora_media_worker_restarts_total',
    help: 'Number of mediasoup worker restarts on this media node',
    registers: [registry],
  });

  return { registry, activeRooms, activeParticipants, activeProducers, activeConsumers, workerRestarts };
}
