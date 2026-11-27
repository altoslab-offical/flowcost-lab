"""Harvest live US Google Suggest keyword opportunities for FlowCost Lab."""

from __future__ import annotations

import argparse
import json
from typing import Any

from common import AUTO_DATA_DIR, GUIDES_DIR, atomic_write_json, ensure_dirs, http_get, utc_now_iso


RADAR_FILE = AUTO_DATA_DIR / "keyword_radar.json"
DEFAULT_SEEDS = [
    "n8n vs make",
    "n8n vs zapier",
    "best vps for n8n",
    "n8n ram requirements",
    "n8n docker compose",
    "make.com pricing credits",
    "hostinger n8n",
    "hetzner n8n",
    "n8n queue mode",
]


def query_google_suggest(seed: str, timeout: int = 8) -> list[str]:
    """Query public Google Suggest US English endpoint for one seed phrase."""
    status, body = http_get(
        "https://suggestqueries.google.com/complete/search",
        params={"client": "firefox", "hl": "en", "gl": "us", "q": seed},
        timeout=timeout,
    )
    if status >= 400:
        raise RuntimeError(f"HTTP {status}")
    payload = json.loads(body)
    if isinstance(payload, list) and len(payload) > 1 and isinstance(payload[1], list):
        return [str(item) for item in payload[1]]
    return []


def collect_existing_slugs() -> list[str]:
    """List current guide slugs to detect already-covered topics."""
    if not GUIDES_DIR.exists():
        return []
    return sorted(p.stem for p in GUIDES_DIR.glob("*.md"))


def score_keyword(term: str, covered_slugs: list[str]) -> dict[str, Any]:
    """Assign simple commercial/technical priority score and gap status."""
    lower = term.lower()
    tokens = {tok for tok in lower.replace("-", " ").split() if len(tok) > 2}
    matched = [slug for slug in covered_slugs if any(tok in slug for tok in tokens if tok in {"pricing", "vps", "ram", "docker", "make", "zapier", "credits", "cloud"})]
    intent_bonus = 2 if any(k in lower for k in ("pricing", "vps", "hosting", "cost", "vs", "ram", "docker", "alternative")) else 0
    return {
        "keyword": term,
        "intent_score": len(tokens) + intent_bonus,
        "covered_by_existing_guides": bool(matched),
    }


def run_radar(dry_run: bool = False, seeds: list[str] | None = None) -> dict[str, Any]:
    """Collect unique US English suggestions and store ranked backlog."""
    ensure_dirs()
    seed_list = seeds or DEFAULT_SEEDS
    slugs = collect_existing_slugs()

    if dry_run:
        return {
            "mode": "dry_run",
            "checked_at": utc_now_iso(),
            "seeds_count": len(seed_list),
            "existing_guides": slugs,
            "unique_keywords": 0,
        }

    seen: set[str] = set()
    rows: list[dict[str, Any]] = []
    errors: list[str] = []
    for seed in seed_list:
        try:
            suggestions = query_google_suggest(seed)
            for item in suggestions:
                norm = item.strip().lower()
                if norm and norm not in seen:
                    seen.add(norm)
                    rows.append(score_keyword(item.strip(), slugs))
        except Exception as exc:
            errors.append(f"{seed}: {exc}")

    rows.sort(key=lambda r: r["intent_score"], reverse=True)
    report = {
        "checked_at": utc_now_iso(),
        "seeds_count": len(seed_list),
        "unique_keywords": len(rows),
        "existing_guides": slugs,
        "top_candidates": rows[:25],
        "errors": errors,
    }
    atomic_write_json(RADAR_FILE, report)
    return report


def main() -> int:
    """CLI entry point for keyword opportunity radar."""
    parser = argparse.ArgumentParser(description="Harvest live US search suggestions for FlowCost Lab.")
    parser.add_argument("--dry-run", action="store_true", help="Skip external HTTP calls.")
    args = parser.parse_args()
    report = run_radar(dry_run=args.dry_run)
    print(f"checked_at={report['checked_at']} unique_keywords={report['unique_keywords']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
