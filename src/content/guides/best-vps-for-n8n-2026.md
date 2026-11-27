---
title: "Best VPS for n8n in 2026: Hetzner vs Hostinger vs DigitalOcean vs Railway"
description: "Price-per-GB RAM benchmark, renewal traps, and real-world suitability for running n8nio/n8n:2.49.7 + PostgreSQL 16."
publishedAt: "2026-11-27"
updatedAt: "2026-11-27"
category: "hosting"
readTime: "7 min read"
keyTakeaway: "Hetzner CX23 ($6.00/mo flat, 4 GB RAM, $1.50/GB) wins pure long-term price-per-GB with no affiliate markup. Hostinger KVM 1/2 wins 1-click Docker ease if you budget for renewal rates."
sources:
  - label: "Hetzner Cloud Pricing"
    url: "https://www.hetzner.com/cloud/"
  - label: "Hostinger n8n VPS Hosting"
    url: "https://www.hostinger.com/vps/n8n-hosting"
  - label: "DigitalOcean Droplets Pricing"
    url: "https://www.digitalocean.com/pricing/droplets"
  - label: "Railway Pricing"
    url: "https://railway.com/pricing"
---

Searching for the best VPS for n8n turns up dozens of articles hiding one uncomfortable fact: **many low-end VPS hosts advertise `$3–$5/mo` intro rates for 1GB–2GB instances that crash under Puppeteer or double on renewal.**

## 2026 Cost-per-GB RAM Benchmark (4 GB Tier)

| Provider | Intro /mo | Standard Renewal /mo | Specs | Cost per GB (Renewal) | Relationship |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hetzner CX23** | `$6.00` | `$6.00` | 4 GB / 2 vCPU | `$1.50/GB` | Non-Affiliate (0%) |
| **Hostinger KVM 1** | `$6.99` | `$13.99` | 4 GB / 1 vCPU | `$3.50/GB` | Affiliate Partner |
| **Railway Pro** | Usage-based | `~$12.00+` | Elastic | Usage-metered | Affiliate Partner |
| **DigitalOcean** | `$24.00` | `$24.00` | 4 GB / 2 vCPU | `$6.00/GB` | Affiliate Partner |

## Which Host Fits Your Team?

1. **Choose Hetzner Cloud (`CX23 $6.00/mo` flat or `CX33 8 GB $9.50/mo`)** if you are comfortable running `docker compose up -d` over SSH, want EU/US/Singapore predictability, and refuse promotional renewal jumps.
2. **Choose Hostinger KVM (`4 GB–8 GB`)** if you are migrating from Zapier/Make and prefer a pre-provisioned n8n template before tuning custom Caddy/Postgres configs later.
3. **Choose Railway** if you already manage Redis + Postgres workers in Git and do not want to maintain Ubuntu security updates.
4. **Choose DigitalOcean** if your company compliance requires SOC-mapped VPC firewalls and standardized US/APAC team billing.
