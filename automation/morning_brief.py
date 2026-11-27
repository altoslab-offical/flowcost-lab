"""Generate concise daily status brief for FlowCost Lab operations."""

from __future__ import annotations

import argparse

from common import AUTO_DATA_DIR, LOGS_DIR, atomic_write_text, ensure_dirs, read_json, utc_now_iso
from qa_gate import run_qa


def generate_brief(dry_run: bool = False) -> str:
    """Assemble daily status markdown digest from snapshots and QA gate."""
    ensure_dirs()
    pricing_snap = read_json(AUTO_DATA_DIR / "pricing_snapshot.json", {})
    analytics_snap = read_json(AUTO_DATA_DIR / "analytics_snapshot.json", {})
    qa_ok, qa_errors = run_qa(strict=False)

    diffs = pricing_snap.get("diffs", [])
    pending_aff = analytics_snap.get("pending_affiliates", [])
    lines = [
        f"# FlowCost Lab Daily Brief ({utc_now_iso()})",
        f"- Static QA status: **{'PASS' if qa_ok else 'FAIL'}** ({len(qa_errors)} errors)",
        f"- Pricing / Release diffs detected: **{len(diffs)}**",
        f"- Guides live: **{analytics_snap.get('guide_count', 6)}**",
        f"- Pending affiliate activations: `{', '.join(pending_aff) if pending_aff else 'none'}`",
    ]
    if diffs:
        lines.append("\n## Actionable Pricing/Release Changes")
        for d in diffs:
            lines.append(f"- `{d.get('source')}`: {d.get('type')}")
    body = "\n".join(lines) + "\n"
    if not dry_run:
        atomic_write_text(LOGS_DIR / "latest-morning-brief.md", body)
    return body


def main() -> int:
    """CLI entry point for daily morning brief."""
    parser = argparse.ArgumentParser(description="Generate FlowCost Lab morning brief.")
    parser.add_argument("--dry-run", action="store_true", help="Print brief without writing log file.")
    args = parser.parse_args()
    print(generate_brief(dry_run=args.dry_run))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
