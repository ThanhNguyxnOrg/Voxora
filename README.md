<p align="center">
  <img src="./docs/assets/social-preview.jpg" alt="Voxora — Self-hosted WebRTC video rooms, voice workspaces, and LL-HLS livestreams" width="100%" />
</p>

# Voxora

Self-hosted real-time video calling, community voice/text Workspaces, and LL-HLS livestreaming built on WebRTC, `coturn`, and `mediasoup`.

## Screenshots

| Landing Page & Interactive Desktop Preview | Room Stage & Connection Stats (Dark Mode) |
| --- | --- |
| ![Voxora landing page](./docs/assets/landing-dark.png) | ![Voxora room with connection stats](./docs/assets/room-stats-dark.png) |

## Architecture

Voxora separates its control plane and media plane inside a TypeScript monorepo (`pnpm` + Turborepo):

- **`apps/web`** — Next.js 15 App Router client (`mediasoup-client`, `hls.js`, Tailwind CSS v4, Dark & Light themes, custom cropped V-arc brand mark, scroll-driven `SignalJourney` on `/`, clean uncluttered `/room/[id]` with optional `Connection Stats` drawer).
- **`services/api`** — Fastify control plane (`:3001`) with PostgreSQL (Drizzle ORM), Redis, Argon2id password hashing + rotating `HttpOnly` refresh cookies, Workspaces/Channels/RBAC overrides, realtime chat (Redis pub/sub), S3/MinIO presigned uploads, Meeting invites & Waiting Rooms, Broadcast/Recording metadata routes, and ephemeral HMAC-SHA1 TURN credentials.
- **`services/media`** — Node.js + `mediasoup` SFU worker pool (`:4001`) with custom Zod-validated WebSocket signaling (`voxora.v1` subprotocol), single-active-session-per-User eviction, 15s reconnect grace window, Prometheus metrics, and FFmpeg `PlainTransport` egress (MP4 recording & fMP4 LL-HLS broadcast).
- **`packages/shared`** — Shared Zod schemas, signaling protocol contracts, RBAC bitmasks, and room-join token definitions.
- **`infra/`** — Docker Compose (`postgres`, `redis`, `coturn`, `minio`, `prometheus`, `grafana`) and production Caddy config.

### Documentation
- [GLOSSARY.md](./GLOSSARY.md) — Canonical domain vocabulary
- [DESIGN.md](./DESIGN.md) — Studio Desktop (Dark & Light) design system & tokens
- [SECURITY.md](./SECURITY.md) — Security controls, `postcss` override, and TURN `HMAC-SHA1` CodeQL note
- [docs/local-dev.md](./docs/local-dev.md) — Full local development walkthrough
- [docs/adr/](./docs/adr/) — Architectural decision records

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

> **Quick UI/device preview without Docker:** open `http://localhost:3000/room/demo-room` to test real browser camera, microphone, and screen sharing directly. Open `http://localhost:3000/auth` once Docker is running for full multi-participant SFU calls.

## Verification

```bash
pnpm test       # 68/68 tests passing across 23 test files
pnpm typecheck  # 5/5 packages passing
pnpm build      # 4/4 packages passing (Next.js production build)
```

| Package | Test Files | Tests |
| --- | ---: | ---: |
| `@voxora/shared` | 1 | 6 |
| `@voxora/api` | 10 | 29 |
| `@voxora/media` | 9 | 27 |
| `@voxora/web` | 3 | 6 |
| **Total** | **23** | **68** |

## Security Notes

See [SECURITY.md](./SECURITY.md) for details on:
- **`postcss@8.5.35` override** in `pnpm-workspace.yaml` resolving transitive `postcss@8.4.31` alerts.
- **CodeQL `HMAC-SHA1` alerts** in `services/api/src/modules/turn/` — required by `coturn` `use-auth-secret` (`draft-uberti-behave-turn-rest-00`) and **must not** be changed to SHA-256.
