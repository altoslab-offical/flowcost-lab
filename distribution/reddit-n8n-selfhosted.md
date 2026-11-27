# Draft for r/n8n & r/selfhosted (Helpful Benchmark Angle — No Spam)

**Title:** I mapped Zapier Tasks vs Make Credits vs n8n Cloud vs Self-Hosted VPS costs + built a pinned `n8n@2.49.7` Compose & RAM generator

I kept seeing two recurring threads here:
1. Builders unsure whether migrating off Make/Zapier actually saves money at their current volume.
2. People asking why their fresh `2GB` droplet got OOM-killed when adding Chromium or big JSON arrays.

So I open-sourced the cost model and a Compose generator (all client-side math, zero email wall):
- **Cost calculator:** `/calculator/` — models steps, AI/LLM weight, and 5-min/1-min polling waste. Even warns `<500 tasks/mo` users to stay on free tiers.
- **Docker + RAM sizer:** `/docker-generator/` — toggles Single Postgres vs Redis Queue Mode (`EXECUTIONS_MODE=queue`), Caddy TLS vs Cloudflare Tunnel, pinned to `n8nio/n8n:2.49.7` + `postgres:16-alpine`.
- **Transparent host table:** `/hosting/` — includes Hetzner directly with 0% commission next to Hostinger/DO/Railway so renewal traps are visible.

Happy to take PRs or corrections if any tier pricing or Postgres flag should be tweaked!
