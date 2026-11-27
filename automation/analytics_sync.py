"""Sync traffic and conversion snapshots cleanly (graceful zero-key dry-run)."""

from __future__ import annotations

import argparse
from typing import Any

from common import AUTO_DATA_DIR, GUIDES_DIR, SRC_DATA_DIR, atomic_write_json, ensure_dirs, load_env_value, read_json, utc_now_iso


ANALYTICS_FILE = AUTO_DATA_DIR / "analytics_snapshot.json"


def sync_analytics(dry_run: bool = False) -> dict[str, Any]:
    """Snapshot local revenue readiness, active affiliate count, and beacon state."""
    ensure_dirs()
    offers = read_json(SRC_DATA_DIR / "offers.json", [])
    site = read_json(SRC_DATA_DIR / "site.json", {})
    beacon_token = load_env_value("CF_BEACON_TOKEN", site.get("analytics", {}).get("cloudflareBeaconToken", ""))
    plausible_key = load_env_value("PLAUSIBLE_API_KEY", "")

    active_affiliates = [o["id"] for o in offers if o.get("is_affiliate") and o.get("status") == "active"]
    pending_affiliates = [o["id"] for o in offers if o.get("is_affiliate") and o.get("status") != "active"]
    guide_count = len(list(GUIDES_DIR.glob("*.md"))) if GUIDES_DIR.exists() else 0

    snapshot = {
        "checked_at": utc_now_iso(),
        "mode": "dry_run" if dry_run or not plausible_key else "live_api",
        "guide_count": guide_count,
        "active_affiliates": active_affiliates,
        "pending_affiliates": pending_affiliates,
        "cloudflare_beacon_configured": bool(beacon_token),
        "plausible_api_configured": bool(plausible_key),
        "monthly_revenue_target_usd": 300,
    }
    if not dry_run:
        atomic_write_json(ANALYTICS_FILE, snapshot)
    return snapshot


def main() -> int:
    """CLI entry point for analytics readiness sync."""
    parser = argparse.ArgumentParser(description="Sync analytics readiness snapshot.")
    parser.add_argument("--dry-run", action="store_true", help="Print snapshot without writing.")
    args = parser.parse_args()
    snap = sync_analytics(dry_run=args.dry_run)
    print(f"mode={snap['mode']} guides={snap['guide_count']} pending_aff={len(snap['pending_affiliates'])}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
