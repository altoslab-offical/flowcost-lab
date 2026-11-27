"""Generate weekly growth prioritization packet from keyword radar and QA state."""

from __future__ import annotations

import argparse

from common import AUTO_DATA_DIR, LOGS_DIR, atomic_write_text, ensure_dirs, read_json, utc_now_iso
from qa_gate import run_qa


def build_weekly_packet(dry_run: bool = False) -> str:
    """Synthesize next highest-ROI content/tool actions cleanly."""
    ensure_dirs()
    radar = read_json(AUTO_DATA_DIR / "keyword_radar.json", {})
    analytics = read_json(AUTO_DATA_DIR / "analytics_snapshot.json", {})
    qa_ok, qa_errors = run_qa(strict=False)

    candidates = radar.get("top_candidates", [])
    uncovered = [c for c in candidates if not c.get("covered_by_existing_guides")][:5]

    lines = [
        f"# FlowCost Lab Weekly Growth Packet ({utc_now_iso()})",
        f"- Pre-build QA: **{'PASS' if qa_ok else 'FAIL'}** ({len(qa_errors)} issues)",
        f"- Tracked keywords in latest radar: **{radar.get('unique_keywords', 0)}**",
        f"- Active affiliate offers: **{len(analytics.get('active_affiliates', []))}**",
        "\n## Top Uncovered High-Intent Keyword Candidates",
    ]
    if uncovered:
        for row in uncovered:
            lines.append(f"- `{row['keyword']}` (score={row['intent_score']})")
    else:
        lines.append("- Run `python3 automation/keyword_radar.py` with network access to refresh gaps.")

    body = "\n".join(lines) + "\n"
    if not dry_run:
        atomic_write_text(LOGS_DIR / "latest-weekly-packet.md", body)
    return body


def main() -> int:
    """CLI entry point for weekly growth prioritization packet."""
    parser = argparse.ArgumentParser(description="Build weekly growth action packet.")
    parser.add_argument("--dry-run", action="store_true", help="Print packet without saving file.")
    args = parser.parse_args()
    print(build_weekly_packet(dry_run=args.dry_run))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
