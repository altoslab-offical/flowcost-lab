---
title: "n8n Cloud vs Self-Hosted Break-Even Analysis (2026)"
description: "When paying $24-$60/month for managed n8n Cloud beats owning a $5-$12/month VPS—and when engineering economics flip."
publishedAt: "2026-11-27"
updatedAt: "2026-11-27"
category: "migration"
readTime: "5 min read"
keyTakeaway: "Pay $24/mo for n8n Cloud Starter when your runs sit under 2,500/mo and you value zero DevOps maintenance. Flip to VPS once needing >10,000 executions/mo or custom binaries."
sources:
  - label: "n8n Cloud Pricing"
    url: "https://n8n.io/pricing/"
  - label: "n8n Self-Hosting Docs"
    url: "https://docs.n8n.io/hosting/"
---

Self-hosting is not automatically "better" than n8n Cloud for every builder. An honest TCO model includes **your engineering time**, automated backups, and uptime alerts alongside the VPS invoice.

## Break-Even Decision Table

| Monthly Executions | Need Custom Python/Chromium? | Recommended Choice | Monthly Software + Infra Cost |
| :--- | :--- | :--- | :--- |
| `< 2,500` runs | No | **n8n Cloud Starter** | `$24/mo` |
| `2,500 – 10,000` runs | No | **n8n Cloud Pro** or **4GB VPS** | `$60/mo` vs `$4.50–$12/mo` |
| `10,000 – 50,000+` runs | Often Yes | **Self-Hosted 8GB VPS** | `$11.99/mo` fixed |
| Regulated / SOC team | Managed SSO needed | **n8n Cloud Pro / Business** | `$60–$800/mo` |

## Practical Migration Rule

Start on whichever path removes friction first:
- Need to ship client automations this afternoon without touching SSH, firewalls, or TLS? Take **n8n Cloud Starter (`$24/mo`)**—you can export workflows as clean JSON and migrate onto Docker later in under 30 minutes.
- Already running high-volume AI webhooks, Queue Mode workers, or `1-minute` polling loops? Deploy on a `4GB–8GB` VPS from day one using our pinned Compose template.
