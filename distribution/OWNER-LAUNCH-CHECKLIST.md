# FlowCost by AltosLab — Owner Launch & Domain Switch Checklist

All code, tools, guides, Docker templates, CI pipelines, and live Cloudflare hosting are configured under the **AltosLab / FlowCost** brand:
- **Live Cloudflare Worker URL**: `https://flowcost.altoslab.workers.dev/` (auto-updates from GitHub `cf-dist` branch on every push to `main` via `.github/workflows/cloudflare-pages.yml`).
- **GitHub Pages Mirror**: `https://altoslab-offical.github.io/flowcost-lab/`

## 1. Bind Your GoDaddy Custom Domain on Cloudflare (When Ready)
1. Point your chosen GoDaddy domain's nameservers to **Cloudflare** (Free plan -> `$0` SSL, edge caching, unlimited commercial bandwidth).
2. In Cloudflare Dashboard -> **Workers & Pages -> `flowcost` -> Settings -> Domains & Routes -> Add -> Custom Domain**, attach your domain (e.g., `flowcost.yourdomain.com` or root `yourdomain.com`).
3. In GitHub Repository (`altoslab-offical/flowcost-lab` -> Settings -> Secrets and variables -> Actions -> **Variables**), add:
   - `SITE_URL=https://yourdomain.com`
   - Push any change or re-run the **Deploy FlowCost by AltosLab to Cloudflare** workflow so canonical tags and `sitemap-index.xml` immediately reflect your custom domain.
4. *(Optional)* Turn on Cloudflare Web Analytics (`analytics.cloudflareBeaconToken` in `src/data/site.json`).

## 2. Apply for Global Affiliate Programs (With Verified Wise / PayPal Payouts)
Use your deployed live URL when submitting applications:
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
