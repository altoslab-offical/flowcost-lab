# FlowCost Lab — Autonomous AI Growth Playbook

## Operating Loop
1. **Daily (`08:30 Asia/Taipei`)**:
   - `python3 automation/pricing_monitor.py` hashes official pricing pages (`zapier.com`, `make.com`, `n8n.io`, `hetzner.com`, `hostinger.com`, `railway.com`, `digitalocean.com`) and compares `n8n-io/n8n` latest release against `src/data/site.json`.
   - `python3 automation/analytics_sync.py` checks revenue/analytics readiness.
   - `python3 automation/morning_brief.py` emits a concise status digest and flags any diff.
2. **Weekly (`Monday 09:00 Asia/Taipei`)**:
   - `python3 automation/keyword_radar.py` queries live US Google Suggest across core workflow/VPS seeds.
   - `npm run build && python3 automation/qa_gate.py --strict` checks build integrity, Docker template rules, and affiliate `rel` attributes.
   - `python3 automation/weekly_advisor_packet.py` recommends the top uncovered comparison or guide to ship next.

## Safety Guardrails
- Never delete or hide Hetzner (`is_affiliate: false`).
- Never relax `<500 tasks/mo` free-tier honesty rules in `src/lib/pricingEngine.ts`.
- Never place real tokens or credentials inside `.env.example` or generated Compose outputs.
