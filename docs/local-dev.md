# Running Voxora Locally (Full Stack)

Voxora has three runnable TypeScript apps plus Docker infrastructure (`postgres`, `redis`, `coturn`, `minio`, `prometheus`, `grafana`).

## 1. Start infrastructure

Make sure **Docker Desktop** is running, then from the repo root:

```bash
docker compose --env-file .env -f infra/docker-compose.yml up -d
```

Note: `--env-file .env` is required because `docker-compose.yml` lives under `infra/`.

## 2. Run database migrations

```bash
pnpm --filter @voxora/api db:migrate
```

## 3. Start all 3 services (in separate terminals)

```bash
# Control plane API (http://localhost:3001)
pnpm --filter @voxora/api dev

# Media plane SFU + WSS signaling (ws://localhost:4001)
pnpm --filter @voxora/media dev

# Web client (http://localhost:3000)
pnpm --filter @voxora/web dev
```

## 4. Test end-to-end

- **Quick local camera/mic/screen-share preview:** open `http://localhost:3000/room/demo-room`.
- **Full authenticated SFU call:** open `http://localhost:3000/auth`, register an account, create a Meeting, and join with a signed `voxora.v1` room-join JWT.
- **Observability:** Prometheus `http://localhost:9090` · Grafana `http://localhost:3002` · MinIO console `http://localhost:9001`.
