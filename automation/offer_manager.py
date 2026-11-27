"""Manage affiliate and non-affiliate benchmark entries in src/data/offers.json."""

from __future__ import annotations

import argparse
from typing import Any

from common import SRC_DATA_DIR, atomic_write_json, read_json


OFFERS_PATH = SRC_DATA_DIR / "offers.json"


def verify_offers(offers: list[dict[str, Any]]) -> list[str]:
    """Validate structure, Hetzner non-affiliate guardrail, and URL hygiene."""
    errors: list[str] = []
    required = {"id", "name", "is_affiliate", "status", "destination_url", "intro_monthly_usd", "renewal_monthly_usd"}
    has_non_affiliate = False
    seen_ids: set[str] = set()

    for idx, item in enumerate(offers):
        missing = required - set(item.keys())
        if missing:
            errors.append(f"Row {idx} missing fields: {sorted(missing)}")
            continue
        oid = str(item["id"])
        if oid in seen_ids:
            errors.append(f"Duplicate offer id: {oid}")
        seen_ids.add(oid)
        if not str(item["destination_url"]).startswith("https://"):
            errors.append(f"{oid}: destination_url must start with https://")
        if item["is_affiliate"] is False:
            has_non_affiliate = True

    if not has_non_affiliate:
        errors.append("Credibility invariant failed: at least one non-affiliate pick (Hetzner) is required.")
    return errors


def set_offer_url(offer_id: str, new_url: str, status: str = "active") -> dict[str, Any]:
    """Update an offer destination URL and status cleanly."""
    if not new_url.startswith("https://"):
        raise ValueError("new_url must start with https://")
    offers = read_json(OFFERS_PATH, [])
    for item in offers:
        if item.get("id") == offer_id:
            item["destination_url"] = new_url
            item["status"] = status
            atomic_write_json(OFFERS_PATH, offers)
            return item
    raise KeyError(f"Unknown offer id: {offer_id}")


def main() -> int:
    """CLI for inspecting, verifying, and updating offer links."""
    parser = argparse.ArgumentParser(description="Manage FlowCost Lab offers.json safely.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("list", help="List configured offers")
    sub.add_parser("verify", help="Verify offers schema & guardrails")

    upd = sub.add_parser("set-url", help="Update tracking URL & status for an offer")
    upd.add_argument("--id", required=True, help="Offer id (e.g. hostinger-kvm)")
    upd.add_argument("--url", required=True, help="Official HTTPS destination URL")
    upd.add_argument("--status", default="active", help="Offer status (active or pending_signup)")

    args = parser.parse_args()
    offers = read_json(OFFERS_PATH, [])

    if args.cmd == "list":
        for item in offers:
            print(f"{item['id']}: aff={item['is_affiliate']} status={item['status']} url={item['destination_url']}")
        return 0

    if args.cmd == "verify":
        errs = verify_offers(offers)
        for err in errs:
            print(f"ERROR: {err}")
        print(f"verified={len(offers)} errors={len(errs)}")
        return 1 if errs else 0

    if args.cmd == "set-url":
        updated = set_offer_url(args.id, args.url, args.status)
        print(f"Updated {updated['id']} -> {updated['status']}")
        return 0
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
