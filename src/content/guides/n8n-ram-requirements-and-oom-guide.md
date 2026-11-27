---
title: "n8n RAM Requirements & OOM Prevention Guide (2GB vs 4GB vs 8GB)"
description: "Why 2GB RAM droplets hit out-of-memory kills during binary PDF processing or Chromium nodes, and exact sizing thresholds for n8n@2.49.7."
publishedAt: "2026-11-27"
updatedAt: "2026-11-27"
category: "architecture"
readTime: "5 min read"
keyTakeaway: "Treat 4GB RAM as the minimum safe production floor for n8n + PostgreSQL. Move to 8GB+ once adding Queue Mode workers, Puppeteer/Chromium, or >15MB payloads."
sources:
  - label: "n8n GitHub Release n8n@2.49.7"
    url: "https://github.com/n8n-io/n8n/releases/tag/n8n%402.49.7"
  - label: "n8n Queue Mode Documentation"
    url: "https://docs.n8n.io/hosting/scaling/queue-mode/"
---

The #1 self-hosted failure report on Reddit (`r/n8n` and `r/selfhosted`) is not PostgreSQL corruption—it is Linux killing the Node.js `n8n` process with `SIGKILL` (`Exit Code 137`) because a `1GB` or `2GB` VPS ran out of RAM mid-execution.

## Realistic Memory Budget per Service

- **Ubuntu / Debian OS + Docker daemon**: `~350MB`
- **PostgreSQL 16 + Caddy reverse proxy**: `~300MB–450MB`
- **n8n Main Node.js process (idle)**: `~350MB–500MB`
- **Active workflow JSON heap + AI streaming**: `~400MB–1.2GB`
- **Headless Chromium / PDF extraction spike**: `~500MB–900MB` per tab

Add those spikes up cleanly and a `2GB` droplet hits `100%` utilization the moment two large webhooks land simultaneously.

## Recommended Hardware Floors

1. **4GB RAM / 2 vCPU**: Single-container `n8nio/n8n:2.49.7` + Postgres 16 + Caddy for up to ~20 concurrent lightweight API/AI workflows.
2. **8GB RAM / 4 vCPU**: Mandatory when enabling **Redis Queue Mode** (`EXECUTIONS_MODE=queue`), running headless browsers, or parsing large PDF/CSV attachments.
3. **Emergency Guardrail**: Always add a `2GB` Linux swap file on SSD-backed VPS nodes so sudden Node garbage-collection spikes slow down briefly instead of crashing mid-webhook.
