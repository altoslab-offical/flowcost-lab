---
title: "Production n8n Docker Compose + PostgreSQL 16 + Caddy TLS Setup"
description: "Step-by-step production deployment pinned to n8nio/n8n:2.49.7 with PostgreSQL healthchecks, N8N_PROXY_HOPS, and persistent encryption keys."
publishedAt: "2026-11-27"
updatedAt: "2026-11-27"
category: "architecture"
readTime: "6 min read"
keyTakeaway: "Never run production n8n on latest tags with SQLite. Pin n8nio/n8n:2.49.7, wait on postgres:16-alpine healthchecks, and back up N8N_ENCRYPTION_KEY off-server."
sources:
  - label: "n8n Docker Hosting Documentation"
    url: "https://docs.n8n.io/hosting/installation/docker/"
  - label: "n8n@2.49.7 Release Notes"
    url: "https://github.com/n8n-io/n8n/releases/tag/n8n%402.49.7"
---

Most quick-start tutorials bind SQLite inside a single ephemeral container with `:latest`. That works for a weekend test—until a container rebuild silently generates a new encryption key and locks every stored API credential.

## Three Non-Negotiable Production Rules

1. **Pin exact image versions (`n8nio/n8n:2.49.7`)**: Deliberately upgrade after backing up `postgres_data` instead of letting watchtower break active client webhooks.
2. **Enforce `pg_isready` healthchecks**: Force the `n8n` container to wait until `postgres:16-alpine` accepts connections cleanly after VPS reboots.
3. **Configure `N8N_PROXY_HOPS=1` behind Caddy or Cloudflare**: Ensures rate limiters and webhook URL signatures see real client headers rather than container NAT IPs.

## Quick Verification Command

```bash
cp .env.example .env
# Edit .env with openssl rand -hex 32 for N8N_ENCRYPTION_KEY
docker compose up -d
docker compose ps
```

Use our interactive [Docker Generator](/flowcost-lab/docker-generator/) (or `/docker-generator/` on custom domain) to toggle Redis Queue Mode or Cloudflare Tunnel ingress automatically.
