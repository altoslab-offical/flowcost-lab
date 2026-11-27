"""Monitor official workflow pricing pages and n8n-io/n8n GitHub releases."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from typing import Any

from common import AUTO_DATA_DIR, SRC_DATA_DIR, atomic_write_json, ensure_dirs, http_get, read_json, utc_now_iso


SNAPSHOT_FILE = AUTO_DATA_DIR / "pricing_snapshot.json"
DEFAULT_TIMEOUT = 10
USER_AGENT = "FlowCostLabMonitor/1.0 (+https://github.com/altoslab-offical/flowcost-lab)"


def normalize_html_text(raw_html: str) -> str:
    """Strip volatile scripts, styles, and whitespace for stable hashing."""
    stripped = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw_html, flags=re.IGNORECASE | re.DOTALL)
    no_tags = re.sub(r"<[^>]+>", " ", stripped)
    return re.sub(r"\s+", " ", no_tags).strip()


def compute_sha256(text: str) -> str:
    """Return hex SHA-256 digest for normalized text."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def fetch_n8n_release(timeout: int = DEFAULT_TIMEOUT) -> dict[str, Any]:
    """Fetch latest n8n release tag from GitHub Releases API."""
    url = "https://api.github.com/repos/n8n-io/n8n/releases/latest"
    try:
        status, body = http_get(url, headers={"User-Agent": USER_AGENT}, timeout=timeout)
        if status >= 400:
            raise RuntimeError(f"HTTP {status}")
        data = json.loads(body)
        return {
            "ok": True,
            "tag": data.get("tag_name", ""),
            "published_at": str(data.get("published_at", ""))[:10],
            "html_url": data.get("html_url", ""),
        }
    except Exception as exc:
        return {"ok": False, "error": str(exc), "tag": "", "published_at": ""}


def fetch_endpoint_digest(name: str, url: str, timeout: int = DEFAULT_TIMEOUT) -> dict[str, Any]:
    """Fetch official pricing page and return normalized SHA-256 digest."""
    try:
        status, raw_html = http_get(url, headers={"User-Agent": USER_AGENT}, timeout=timeout)
        text = normalize_html_text(raw_html)
        return {
            "name": name,
            "url": url,
            "ok": status < 400,
            "status_code": status,
            "sha256": compute_sha256(text),
            "sample_bytes": len(text),
        }
    except Exception as exc:
        return {
            "name": name,
            "url": url,
            "ok": False,
            "status_code": 0,
            "sha256": "",
            "error": str(exc),
        }


def run_monitor(dry_run: bool = False) -> dict[str, Any]:
    """Compare current official URLs and n8n release tag against stored snapshot."""
    ensure_dirs()
    pricing = read_json(SRC_DATA_DIR / "pricing.json", {})
    site = read_json(SRC_DATA_DIR / "site.json", {})
    previous = read_json(SNAPSHOT_FILE, {"sources": {}, "n8n_tag": ""})
    sources = pricing.get("sources", {})

    if dry_run:
        return {
            "mode": "dry_run",
            "checked_at": utc_now_iso(),
            "pinned_n8n_tag": site.get("n8nLatestRelease", {}).get("tag", ""),
            "monitored_urls": len(sources),
            "diffs": [],
        }

    release = fetch_n8n_release()
    results: dict[str, Any] = {}
    diffs: list[dict[str, str]] = []
    prev_sources = previous.get("sources", {})

    for key, url in sources.items():
        if key == "n8nReleases":
            continue
        digest = fetch_endpoint_digest(key, url)
        results[key] = digest
        old_hash = prev_sources.get(key, {}).get("sha256", "")
        if digest.get("ok") and old_hash and digest["sha256"] != old_hash:
            diffs.append({"source": key, "type": "content_hash_changed", "url": url})

    pinned_tag = site.get("n8nLatestRelease", {}).get("tag", "")
    if release.get("ok") and release.get("tag") and release["tag"] != pinned_tag:
        diffs.append({
            "source": "n8n-io/n8n",
            "type": "new_release",
            "pinned": pinned_tag,
            "latest": release["tag"],
        })

    snapshot = {
        "checked_at": utc_now_iso(),
        "n8n_release": release,
        "sources": results,
        "diffs": diffs,
    }
    atomic_write_json(SNAPSHOT_FILE, snapshot)
    return snapshot


def main() -> int:
    """CLI entry point for pricing and release monitoring."""
    parser = argparse.ArgumentParser(description="Check official workflow pricing & n8n release diffs.")
    parser.add_argument("--dry-run", action="store_true", help="Validate config without making network calls.")
    args = parser.parse_args()
    report = run_monitor(dry_run=args.dry_run)
    print(f"checked_at={report['checked_at']} diffs={len(report.get('diffs', []))}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
