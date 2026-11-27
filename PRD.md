# FlowCost by AltosLab — Product Requirements Document (PRD)

- **Product Name**: FlowCost by AltosLab (`AltosLab / FlowCost — AI Workflow Billing & n8n Self-Hosting Benchmark Lab`)
- **Primary Goal**: Build a global English, 95% AI-operated web utility and benchmark authority compounding search & GitHub trust under **AltosLab** toward **`$300/month` (`~NT$9,500+/month`) stable affiliate & sponsor revenue**.
- **Domain Status**: Portable static build (`SITE_URL` + `BASE_PATH` env vars + auto `CF_PAGES=1` detection). Runs on `https://altoslab-offical.github.io/flowcost-lab/` (GitHub Pages) and `https://altoslab-flowcost.pages.dev/` (free Cloudflare Pages) until bound to a GoDaddy custom domain.

---

## 1. Evidence & Market Opportunity (Verified 2026-11-27)

1. **Structural Bill-Shock Pain**: Zapier bills per task/step (a 10-step workflow running 5,000 times/month consumes `50,000` tasks), Make.com transitioned from operations to dynamic credits (where AI/LLM modules and high-frequency polling multiply consumption), while n8n Cloud bills per **workflow execution** regardless of step count, and self-hosted n8n removes artificial execution ceilings entirely on `$4–$12/month` VPS hardware.
2. **Macro Tailwinds & Ecosystem Velocity**:
   - `n8n-io/n8n` official GitHub release reached **`n8n@2.49.7`** (`2026-11-26`), with 204K+ GitHub stars and 230K+ active builders.
   - Global workflow automation market sits at ~$26B–$27.9B in 2026 (9.4%–11.2% CAGR, AI hyperautomation >19% CAGR).
3. **Search Demand & Winnable SERP**:
   - US Google Suggest across 21 automation/hosting seeds yielded **200 unique commercial/technical queries** (`best vps for n8n`, `n8n ram requirements`, `n8n self hosted`, `n8n vs make`, `n8n vs zapier`, `make.com pricing`, `hostinger n8n`, `hetzner n8n`, `railway n8n`, `n8n queue mode`).
   - Top-10 SERPs contain Reddit threads, Medium posts, and small single-author blogs rather than impenetrable enterprise publishers.
4. **Why This Wins**: Interactive engineering calculators + runnable, version-pinned Docker stacks + an automated weekly pricing diff changelog earn backlinks and repeat bookmarks that pure blog listicles cannot replicate.

---

## 2. Target Audience & Jobs-To-Be-Done (JTBD)

| Persona | Situation | Struggle | Desired Outcome |
| :--- | :--- | :--- | :--- |
| **Indie AI Builder / Operator** | Building multi-step GPT/Claude/webhook automations in Zapier or Make | Monthly bill jumps from `$29` to `$299+` after adding loops or polling triggers | Know exact break-even cost across Zapier, Make, n8n Cloud, and self-hosted VPS in 30 seconds |
| **Technical Founder / DevOps Lead** | Migrating workflows to self-hosted `n8n@2.49.7` | Fear of OOM crashes (`2GB` vs `4GB` vs `8GB`), losing SQLite data on restarts, or broken webhook SSL | Copy-paste a hardened Postgres + Caddy + optional Redis Queue Mode stack sized to workload |
| **Agency / Automation Consultant** | Recommending infrastructure to clients | Untrustworthy "affiliate-only" host rankings that hide Hetzner or omit real renewal rates | Use a transparent host benchmark showing raw non-affiliate EU/US picks alongside managed/affiliate options |

---

## 3. Core Product Architecture & Scope

### Interactive Tools (Zero Paywall, Instant Value)
1. **Workflow Bill-Shock Calculator** (`/calculator/`):
   - Inputs: monthly workflow runs, average action steps/run, AI/LLM agent steps/run, polling vs webhook trigger, team seats, currency (`USD`), plus 1-click realistic presets (`Solo Creator`, `AI Agency`, `High-Volume SaaS`).
   - Outputs: Side-by-side monthly & annual cost cards for **Zapier**, **Make Credits**, **n8n Cloud**, and **Self-Hosted n8n VPS**, plus Polling Tax alert, Stay-on-Free-Tier honesty flag (`<500 tasks/mo`), recommended VPS RAM tier, annual savings, and shareable URL state.
2. **n8n RAM Sizer & Production `docker-compose.yml` Generator** (`/docker-generator/`):
   - Inputs: concurrent executions, queue mode (`single` vs `queue` with Redis + worker), headless Chromium/Puppeteer toggle, binary file payload size, domain hostname, timezone, HTTPS via Caddy vs Cloudflare Tunnel.
   - Outputs: Required RAM (`>=4GB` baseline, `>=8GB` for Queue Mode or Chromium), vCPU sizing, OOM risk warning, and tabbed copy/downloadable **`docker-compose.yml`**, **`Caddyfile`**, and **`.env.example`** pinned to **`n8nio/n8n:2.49.7`** + **`postgres:16-alpine`**.

### Benchmark Matrix, Trust Layer & Content Hub
3. **VPS & Cloud Hosting Matrix** (`/hosting/`): Filterable table & comparison cards covering **Hetzner** (`is_affiliate: false`, direct official URL for credibility), **Hostinger KVM**, **DigitalOcean**, **Railway**, **Vultr**, and **n8n Cloud**, showing intro vs renewal price, RAM/vCPU, 1-click Docker suitability, US/EU/APAC locations, and transparent `Affiliate` vs `Non-Affiliate Pick` badges.
4. **Pricing Diff & Release Changelog** (`/changelog/`): Automated weekly audit trail tracking official Zapier/Make/n8n/VPS pricing snapshots and `n8n-io/n8n` GitHub release changes (`n8n@2.49.7`).
5. **High-Intent Technical Guides** (`/guides/` — 6 Launch Guides):
   - `n8n-vs-make-vs-zapier-2026-pricing`: Exact step-vs-execution math & break-even thresholds.
   - `best-vps-for-n8n-2026`: Hetzner vs Hostinger vs DigitalOcean vs Railway with `$100` cost-per-GB benchmark.
   - `n8n-ram-requirements-and-oom-guide`: Why `2GB` OOMs under Puppeteer/large JSON and how Queue Mode scales.
   - `n8n-docker-compose-postgres-caddy-guide`: Production setup from zero to TLS webhooks in 10 minutes.
   - `make-credits-vs-operations-explained`: How AI nodes & polling eat Make credits faster than legacy ops.
   - `n8n-cloud-vs-self-hosted-break-even`: When to pay `$24/mo` for managed n8n Cloud vs owning a VPS.
6. **Affiliate Redirect Router & Trust Pages**: `/go/<id>/` clean `noindex` interstitials with `rel="sponsored nofollow noopener"`, `/methodology/`, `/disclosure/`, `llms.txt`, and dynamic `robots.txt` + XML sitemap.

---

## 4. Monetization & Unit Economics (Path to `$300/month`)

| Program | Commission | Hold / Eligibility | Role in Stack |
| :--- | :--- | :--- | :--- |
| **Hostinger** | 40%–60% per VPS sale | 30–45d hold, PayPal `$100` min | Primary beginner 1-click Docker VPS pick |
| **Make.com** | 35% recurring x 12m | Wise personal, `$100` min, >=3 unique payers | "Keep Make for quick prototypes" switchover |
| **n8n Cloud (PartnerStack)** | 30% recurring x 12m | 90d cookie, PayPal/Airwallex | "Don't want to manage Linux" managed path |
| **Railway / DigitalOcean / Vultr** | 10%–15% recurring or `$25–$100` CPA | Standard partner verification | PaaS / developer cloud alternatives |
| **Hetzner** | **0% (Non-Affiliate Pick)** | Direct `hetzner.com` link | Credibility anchor proving unbiased math |

- **Math to `$300/month`**: Combining `4–6` Hostinger VPS conversions (`~$25–$40` each) + `4–5` active Make/n8n Cloud recurring seats (`~$10–$18/mo` each) crosses **`$300/month`** within 60–180 days once monthly high-intent organic + referral traffic reaches `2,500–4,000` visits/mo at `10–15%` calculator-to-outbound CTR.

---

## 5. Strategy Red-Team Pre-Mortem

1. **Failure Mode — Thin Affiliate Cloak Penalty**: Google Helpful Content / Spam filters demote bare wrapper sites.
   - *Defense*: Every commercial link sits behind a genuine software utility, pinned downloadable Docker templates, raw Hetzner transparency, and versioned changelogs.
2. **Failure Mode — Stale Pricing Destroys Developer Trust**: Make/Zapier/n8n silently tweak tier quotas.
   - *Defense*: `automation/pricing_monitor.py` hashes official pricing pages & checks `n8n-io/n8n` latest GitHub releases automatically and opens an actionable diff brief before stale numbers stay live.
3. **Failure Mode — Mobile Overflow or Layout Regression**: Wide comparison tables break 375px viewports.
   - *Defense*: Mandatory `kb train audit-render --strict` headless Chrome verification across Desktop (`1280x800`) + Mobile (`375x812`) plus `automation/qa_gate.py --strict` blocking every build/deploy.

---

## 6. Metrics & Day-1 Event Taxonomy

- **North Star Metric**: **Qualified Outbound Solution Clicks + Recurring Affiliate Commissions (`$300/mo` target)**
- **Input Metrics**:
  - Weekly indexed pages & non-brand impressions (GSC/Bing).
  - Calculator & Docker Generator completion/copy rate (`>=20%`).
  - Outbound `/go/<id>/` + Hetzner CTR (`>=10%` of tool users).
- **Analytics Events** (Plausible / CF Web Analytics compatible):
  - `calc_preset_selected`, `calc_cost_computed`, `calc_link_copied`
  - `docker_stack_generated`, `docker_file_copied`, `docker_file_downloaded`
  - `hosting_filter_changed`, `outbound_offer_click` (`offer_id`, `is_affiliate`, `surface`)

---

## 7. Autonomous AI Operating Cadence

- **Daily (`08:30 Asia/Taipei` sidecar)**: Run `pricing_monitor.py` (official URL hashes + n8n GitHub release check), `analytics_sync.py` snapshot, `morning_brief.py` status digest, and alert if any pricing page changed or QA check failed.
- **Weekly (`Monday 09:00 Asia/Taipei` sidecar)**: Run `keyword_radar.py` (live US Google Suggest delta), `qa_gate.py --strict`, and generate `weekly_advisor_packet.py` prioritizing the next 1–2 highest-ROI guide updates or calculator refinements.
