---
status: accepted
---

# Separate control plane and media plane services

Control-plane concerns (auth, RBAC, workspaces, channels, chat, meeting scheduling, uploads) have very different scaling, failure, and network profiles from WebRTC media processing (CPU-bound RTP forwarding, large UDP port ranges, sticky room affinity). We split Voxora into `services/api` (Fastify + PostgreSQL + Redis) and `services/media` (Node.js + `mediasoup` + signaling WebSocket) inside a pnpm/Turborepo monorepo, coordinated via Redis and shared Zod contracts in `packages/shared`.

## Consequences

- `services/api` can scale horizontally behind a standard HTTP load balancer and deploy independently without dropping active calls.
- `services/media` nodes require host/UDP port mapping and sticky routing by `roomId`, tracked in Redis.
- Inter-service auth uses short-lived signed room-join tokens issued by `services/api` and verified by `services/media`.
