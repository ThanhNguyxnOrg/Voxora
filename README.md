# Voxora

Self-hosted real-time video calling, community voice/text Workspaces, and LL-HLS livestreaming built on WebRTC, `coturn`, and `mediasoup`.

## Architecture

Voxora separates its control plane and media plane inside a TypeScript monorepo (`pnpm` + Turborepo):

- **`apps/web`** — Next.js App Router web client (`mediasoup-client`, `hls.js`, Tailwind CSS, Dark & Light themes).
- **`services/api`** — Fastify control plane with PostgreSQL (Drizzle ORM), Redis, Argon2id auth + rotating refresh cookies, RBAC overrides, realtime chat (Redis pub/sub), S3/MinIO presigned uploads, Meeting invites & Waiting Rooms, and ephemeral HMAC-SHA1 TURN credentials.
- **`services/media`** — Node.js + `mediasoup` SFU worker pool with custom Zod-validated WebSocket signaling (`voxora.v1` subprotocol), single-active-session-per-User eviction, 15s reconnect grace window, Prometheus metrics, and FFmpeg `PlainTransport` egress (MP4 recording & LL-HLS broadcast).
- **`packages/shared`** — Shared Zod schemas, signaling contracts, RBAC bitmasks, and room-join token definitions.
- **`infra/`** — Docker Compose (`postgres`, `redis`, `coturn`, `minio`, `prometheus`, `grafana`) and production Caddy config.

See [GLOSSARY.md](./GLOSSARY.md), [DESIGN.md](./DESIGN.md), and [docs/adr/](./docs/adr/) for domain terms and key architectural trade-offs.

## Local Development

```bash
cp .env.example .env
# Start infrastructure (requires Docker Desktop)
docker compose --env-file .env -f infra/docker-compose.yml up -d

# Install dependencies & migrate database
pnpm install
pnpm --filter @voxora/api db:migrate

# Run services in separate terminals
pnpm --filter @voxora/api dev      # http://localhost:3001
pnpm --filter @voxora/media dev    # ws://localhost:4001
pnpm --filter @voxora/web dev      # http://localhost:3000
```

See [docs/local-dev.md](./docs/local-dev.md) for the full local walkthrough.

## Verification

```bash
pnpm test
pnpm typecheck
pnpm build
```
