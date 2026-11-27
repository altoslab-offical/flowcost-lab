"""Strict static & content quality gate for FlowCost Lab source and dist build."""

from __future__ import annotations

import argparse
import re
from pathlib import Path

from common import GUIDES_DIR, ROOT_DIR, SRC_DATA_DIR, TEMPLATES_DIR, read_json, resolve_site_base
from offer_manager import verify_offers


SECRET_PATTERNS = [
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"AIza[0-9A-Za-z\-_]{30,}"),
]


def check_templates() -> list[str]:
    """Ensure Compose templates stay pinned, hardened, and free of real secrets."""
    errors: list[str] = []
    compose_single = TEMPLATES_DIR / "docker-compose.yml"
    compose_queue = TEMPLATES_DIR / "docker-compose.queue.yml"
    env_ex = TEMPLATES_DIR / ".env.example"

    for path in (compose_single, compose_queue, env_ex):
        if not path.exists():
            errors.append(f"Missing template file: {path}")
            return errors

    single_txt = compose_single.read_text(encoding="utf-8")
    queue_txt = compose_queue.read_text(encoding="utf-8")
    if "n8nio/n8n:2.49.7" not in single_txt or "pg_isready" not in single_txt:
        errors.append("docker-compose.yml must pin n8nio/n8n:2.49.7 and postgres pg_isready healthcheck")
    if "EXECUTIONS_MODE=queue" not in queue_txt or "redis:7-alpine" not in queue_txt:
        errors.append("docker-compose.queue.yml must configure Redis + EXECUTIONS_MODE=queue")

    for pattern in SECRET_PATTERNS:
        if pattern.search(env_ex.read_text(encoding="utf-8")):
            errors.append(".env.example matched secret token pattern")
    return errors


def check_guides() -> list[str]:
    """Check guide count and reject raw unrendered $$ LaTeX blocks."""
    errors: list[str] = []
    guides = list(GUIDES_DIR.glob("*.md")) if GUIDES_DIR.exists() else []
    if len(guides) < 6:
        errors.append(f"Expected >= 6 guides, found {len(guides)}")
    for path in guides:
        content = path.read_text(encoding="utf-8")
        if "$$" in content:
            errors.append(f"Unrendered $$ LaTeX detected in {path.name}")
    return errors


def check_dist(dist_dir: Path) -> list[str]:
    """Validate built Astro output: required routes, SEO files, and asset integrity."""
    errors: list[str] = []
    if not dist_dir.exists():
        return [f"Build output directory missing: {dist_dir}"]

    required_pages = [
        "index.html",
        "calculator/index.html",
        "docker-generator/index.html",
        "hosting/index.html",
        "changelog/index.html",
        "methodology/index.html",
        "disclosure/index.html",
        "guides/index.html",
        "robots.txt",
        "llms.txt",
        "_headers",
        "_redirects",
    ]
    for rel in required_pages:
        if not (dist_dir / rel).exists():
            errors.append(f"Missing built artifact: dist/{rel}")

    if not list(dist_dir.glob("sitemap*.xml")):
        errors.append("Missing generated sitemap XML file in dist/")

    robots = (dist_dir / "robots.txt").read_text(encoding="utf-8") if (dist_dir / "robots.txt").exists() else ""
    _, base_path = resolve_site_base()
    expected_disallow = f"{base_path}go/" if base_path != "/" else "/go/"
    if f"Disallow: {expected_disallow}" not in robots:
        errors.append(f"robots.txt missing expected '{expected_disallow}' rule")

    go_files = list((dist_dir / "go").glob("**/index.html"))
    for gf in go_files:
        html = gf.read_text(encoding="utf-8")
        if 'name="robots" content="noindex, nofollow"' not in html:
            errors.append(f"Missing noindex meta on affiliate redirect: {gf}")
        if 'rel="sponsored nofollow' not in html:
            errors.append(f"Missing rel=sponsored nofollow on affiliate redirect: {gf}")
    return errors


def run_qa(strict: bool = False) -> tuple[bool, list[str]]:
    """Run all QA checks and return (passed, errors)."""
    errors: list[str] = []
    offers = read_json(SRC_DATA_DIR / "offers.json", [])
    errors.extend(verify_offers(offers))
    errors.extend(check_templates())
    errors.extend(check_guides())
    if strict:
        errors.extend(check_dist(ROOT_DIR / "dist"))
    return (len(errors) == 0, errors)


def main() -> int:
    """CLI entry point for FlowCost Lab strict QA verification."""
    parser = argparse.ArgumentParser(description="Verify FlowCost Lab templates, offers, guides, and dist output.")
    parser.add_argument("--strict", action="store_true", help="Also verify built dist/ output routes and SEO rules.")
    args = parser.parse_args()
    passed, errors = run_qa(strict=args.strict)
    for err in errors:
        print(f"FAIL: {err}")
    print(f"qa_passed={passed} error_count={len(errors)}")
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
