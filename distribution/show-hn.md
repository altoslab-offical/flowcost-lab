# Show HN: FlowCost Lab – Honest Zapier/Make/n8n Bill-Shock & RAM Sizing Tool

URL: <YOUR_PRODUCTION_OR_GITHUB_PAGES_URL>/calculator/

Hey HN — I built a free static calculator and Docker Compose generator after watching teams migrate AI workflows off Zapier/Make onto n8n only to hit two surprises:

1. Billing models don't scale linearly (Zapier counts tasks per step, Make charges dynamic credits + polling trigger checks, while n8n counts flat executions).
2. Tutorials keep recommending `$4` 1GB/2GB VPS plans for self-hosted n8n, which promptly get OOM-killed under PostgreSQL + Chromium nodes.

What is different here:
- If your volume is under 500 tasks/month, the calculator explicitly tells you **not to buy a VPS or paid plan yet**.
- The hosting matrix lists **Hetzner (0% affiliate commission)** right alongside commercial partners like Hostinger/Railway/n8n Cloud, separating intro rates from renewal rates.
- The Docker generator pins **`n8nio/n8n:2.49.7`**, enforces `postgres:16-alpine` healthchecks, toggles Redis Queue Mode (`EXECUTIONS_MODE=queue`), and uses placeholder-only `.env.example` output.

Would love feedback from anyone running high-concurrency n8n workers or Postgres/Redis tuning in production.
