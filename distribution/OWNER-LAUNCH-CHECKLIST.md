# FlowCost by AltosLab — Owner Launch & Domain Switch Checklist

All code, tools, guides, Docker templates, and AI ops scripts live under the **AltosLab / FlowCost** brand and verify cleanly for both GitHub Pages (`/flowcost-lab/`) and free Cloudflare Pages (`/`).

## 1. Go Live on Free Cloudflare Pages (`altoslab-flowcost`) + Bind GoDaddy Domain
Choose either zero-secret Dashboard Git Integration **(simplest)** or automated Wrangler CI:

### Option A: Cloudflare Dashboard Git Integration (`$0`, Unlimited Bandwidth)
1. In **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git**, select `altoslab-offical/flowcost-lab`.
2. Project name: `altoslab-flowcost` (`altoslab-flowcost.pages.dev`).
3. Build settings:
   - Framework preset: `None` (or `Astro`)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Note: `astro.config.mjs` auto-detects Cloudflare Pages (`CF_PAGES=1`) and builds with `BASE_PATH=/`. Once your custom domain is bound, also set `SITE_URL=https://yourdomain.com` in Cloudflare Pages Environment Variables.
4. Bind your GoDaddy domain under **Custom domains** in Cloudflare Pages and turn on Cloudflare's free Web Analytics if desired (`analytics.cloudflareBeaconToken` in `src/data/site.json`).

### Option B: Push-Driven Wrangler CLI Deploy via `.github/workflows/cloudflare-pages.yml`
- Add repository secrets `CLOUDFLARE_API_TOKEN` (Pages Edit permission) and `CLOUDFLARE_ACCOUNT_ID` in GitHub Settings, plus repository variable `SITE_URL=https://yourdomain.com`. Every push to `main` deploys directly to `altoslab-flowcost`.

## 2. Apply for Global Affiliate Programs (With Verified Wise / PayPal Payouts)
Use your deployed live custom-domain URL when submitting applications:
1. **Hostinger Affiliates** (40%–60% VPS, PayPal `$100` min) -> insert tracking URL into `src/data/offers.json` (`hostinger-kvm`).
2. **Make.com Affiliate** (35% x 12m, Wise personal, `$100` min + `>=3` paying referrals) -> update `make-com`.
3. **n8n PartnerStack** (30% x 12m, 90d cookie, PayPal/Airwallex) -> update `n8n-cloud`.
4. **Railway / DigitalOcean / Vultr** -> update `src/data/offers.json` and run `python3 automation/offer_manager.py verify`.

## 3. Submit to Search Engines & Trigger Initial Distribution
1. Verify ownership in **Google Search Console** & **Bing Webmaster Tools**; submit `https://yourdomain.com/sitemap-index.xml`.
2. Export `INDEXNOW_KEY` and ping with `python3 automation/indexnow_ping.py --submit`.
3. Publish the canonical Show HN, `r/n8n` / `r/selfhosted`, and Dev.to posts from `distribution/` after filling in your custom domain URL.

## 4. Enable Autonomous Sidecar Schedules in Antigravity
Open `[Open Automations Dashboard](sidecar://dashboard)` to review and enable:
- `flowcost-daily-monitor` (`08:30 Asia/Taipei` daily pricing/release hash check + brief)
- `flowcost-weekly-growth` (`09:00 Monday Asia/Taipei` keyword radar + QA + weekly advisor packet)
