"""Ping IndexNow for updated sitemap URLs when deployed with INDEXNOW_KEY."""

from __future__ import annotations

import argparse
import urllib.parse
import xml.etree.ElementTree as ET
from pathlib import Path

import requests

from common import ROOT_DIR, load_env_value, resolve_site_base


def extract_urls_from_sitemaps(dist_dir: Path) -> list[str]:
    """Read built sitemap XML files and extract unique page URLs."""
    urls: list[str] = []
    for xml_path in sorted(dist_dir.glob("sitemap-*.xml")):
        try:
            root = ET.fromstring(xml_path.read_text(encoding="utf-8"))
        except ET.ParseError:
            continue
        for elem in root.iter():
            if elem.tag.endswith("loc") and elem.text:
                urls.append(elem.text.strip())
    return list(dict.fromkeys(urls))


def submit_indexnow(dry_run: bool = True) -> dict[str, object]:
    """Build or submit IndexNow batch JSON payload."""
    site_url, _ = resolve_site_base()
    parsed = urllib.parse.urlparse(site_url)
    host = parsed.netloc
    key = load_env_value("INDEXNOW_KEY", "flowcostlab2026indexnowkey")
    urls = extract_urls_from_sitemaps(ROOT_DIR / "dist")
    payload = {
        "host": host,
        "key": key,
        "keyLocation": f"{site_url}/{key}.txt",
        "urlList": urls[:100],
    }
    if dry_run or not urls:
        return {"mode": "dry_run", "url_count": len(urls), "host": host}

    resp = requests.post("https://api.indexnow.org/indexnow", json=payload, timeout=10)
    return {"mode": "submitted", "status_code": resp.status_code, "url_count": len(urls)}


def main() -> int:
    """CLI entry point for IndexNow submission."""
    parser = argparse.ArgumentParser(description="Ping IndexNow with built FlowCost Lab URLs.")
    parser.add_argument("--submit", action="store_true", help="Actually send HTTP POST to api.indexnow.org.")
    args = parser.parse_args()
    result = submit_indexnow(dry_run=not args.submit)
    print(result)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
