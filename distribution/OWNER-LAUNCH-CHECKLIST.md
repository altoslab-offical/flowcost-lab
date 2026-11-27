# FlowCost Lab — Owner Launch & Domain Switch Checklist

All code, tools, guides, Docker templates, and AI ops scripts are built and live on GitHub Pages preview first. Since your GoDaddy domains are currently accessible when you return home, complete these short manual steps in order:

## 1. Bind Your GoDaddy Custom Domain + Cloudflare Pages ($0 Commercial Hosting)
1. Pick one clean domain from your GoDaddy account (short `.com` / `.dev` / `.io` engineering or automation name).
2. Point DNS nameservers to **Cloudflare** (Free plan -> `$0` SSL, edge cache, Web Analytics, unlimited commercial bandwidth).
3. Create a **Cloudflare Pages** project linked to `altoslab-offical/flowcost-lab`:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variables:
     - `SITE_URL=https://yourdomain.com`
     - `BASE_PATH=/`
4. Update `analytics.cloudflareBeaconToken` in `src/data/site.json` (optional free privacy analytics) and set `.env` (`SITE_URL=https://yourdomain.com`, `BASE_PATH=/`).

## 2. Apply for Global Affiliate Programs (With Verified Wise / PayPal Payouts)
Use your deployed live custom-domain URL when submitting applications:
1. **Hostinger Affiliates** (40%–60% VPS, PayPal `$100` min) → insert tracking URL into `src/data/offers.json` (`hostinger-kvm`).
2. **Make.com Affiliate** (35% x 12m, Wise personal, `$100` min + `>=3` paying referrals) → update `make-com`.
3. **n8n PartnerStack** (30% x 12m, 90d cookie, PayPal/Airwallex) → update `n8n-cloud`.
4. **Railway / DigitalOcean / Vultr** → update corresponding entries in `src/data/offers.json` and run `python3 automation/offer_manager.py verify`.

## 3. Submit to Search Engines & Trigger Initial Distribution
1. Verify ownership in **Google Search Console** & **Bing Webmaster Tools**; submit `https://yourdomain.com/sitemap-index.xml`.
2. Export `INDEXNOW_KEY` and ping with `python3 automation/indexnow_ping.py`.
3. Publish the canonical Show HN, `r/n8n` / `r/selfhosted`, and Dev.to posts from `distribution/` after filling in your custom domain URL.

## 4. Enable Autonomous Sidecar Schedules in Antigravity
Open `[Open Automations Dashboard](sidecar://dashboard)` to review and enable:
- `flowcost-daily-monitor` (`08:30 Asia/Taipei` daily pricing/release hash check + brief)
- `flowcost-weekly-growth` (`09:00 Monday Asia/Taipei` keyword radar + QA + weekly advisor packet)
