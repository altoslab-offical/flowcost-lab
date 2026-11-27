# Production n8n Docker Templates (`n8n@2.49.7`)

Verified production Compose stacks generated and maintained by **FlowCost Lab**.

## Included Stacks

1. `docker-compose.yml` — **Single-node hardened baseline** (`>=4GB RAM`, `n8nio/n8n:2.49.7`, `postgres:16-alpine` healthcheck, Caddy automatic HTTPS).
2. `docker-compose.queue.yml` — **Scale / Queue Mode** (`>=8GB RAM`, adds `redis:7-alpine` + dedicated `n8n-worker` with `EXECUTIONS_MODE=queue`).

## Quick Start

```bash
cp .env.example .env
# Generate encryption key: openssl rand -hex 32
nano .env
docker compose up -d
```

Customize domains, TLS (Caddy vs Cloudflare Tunnel), or RAM sizing interactively at FlowCost Lab (`/docker-generator/`).
