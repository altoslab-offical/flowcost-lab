"""Shared paths, atomic file I/O, and safe environment helpers for FlowCost Lab ops."""

from __future__ import annotations

import json
import os
import tempfile
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


ROOT_DIR = Path(__file__).resolve().parent.parent
SRC_DATA_DIR = ROOT_DIR / "src" / "data"
GUIDES_DIR = ROOT_DIR / "src" / "content" / "guides"
TEMPLATES_DIR = ROOT_DIR / "templates" / "n8n-production-docker"
AUTO_DATA_DIR = ROOT_DIR / "automation" / "data"
LOGS_DIR = ROOT_DIR / "automation" / "logs"


def ensure_dirs() -> None:
    """Create runtime data and log directories if missing."""
    AUTO_DATA_DIR.mkdir(parents=True, exist_ok=True)
    LOGS_DIR.mkdir(parents=True, exist_ok=True)


def utc_now_iso() -> str:
    """Return ISO-8601 UTC timestamp truncated to seconds."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def read_json(path: Path, default: Any = None) -> Any:
    """Read JSON from path, returning default if file does not exist."""
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def atomic_write_json(path: Path, payload: Any) -> None:
    """Write JSON atomically using temporary file + os.replace."""
    path.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    fd, tmp_name = tempfile.mkstemp(dir=str(path.parent), prefix=".tmp-", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(serialized)
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def atomic_write_text(path: Path, content: str) -> None:
    """Write text atomically using temporary file + os.replace."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(dir=str(path.parent), prefix=".tmp-", suffix=".txt")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(content)
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            os.unlink(tmp_name)
        raise


def load_env_value(key: str, default: str = "") -> str:
    """Load an env var from process env or .env without storing secrets."""
    if key in os.environ and os.environ[key].strip():
        return os.environ[key].strip()
    env_file = ROOT_DIR / ".env"
    if not env_file.exists():
        return default
    for raw_line in env_file.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        if k.strip() == key:
            return v.strip().strip('"').strip("'")
    return default


def resolve_site_base() -> tuple[str, str]:
    """Return normalized (origin_plus_base_url, base_path) from SITE_URL/BASE_PATH."""
    is_cf = load_env_value("CF_PAGES", "") == "1"
    default_site = "https://flowcost.altoslab.workers.dev" if is_cf else "https://altoslab-offical.github.io/flowcost-lab"
    raw_site = load_env_value("SITE_URL", default_site).rstrip("/")
    raw_base = load_env_value("BASE_PATH", "")
    if not raw_base:
        if is_cf:
            raw_base = "/"
        else:
            parts = raw_site.split("/", 3)
            raw_base = f"/{parts[3]}" if len(parts) > 3 and parts[3] else "/"
    if not raw_base.startswith("/"):
        raw_base = f"/{raw_base}"
    if raw_base != "/" and not raw_base.endswith("/"):
        raw_base = f"{raw_base}/"
    return raw_site, raw_base


def http_get(url: str, params: dict[str, str] | None = None, headers: dict[str, str] | None = None, timeout: int = 10) -> tuple[int, str]:
    """Perform stdlib HTTP GET request and return (status_code, decoded_body)."""
    full_url = f"{url}?{urllib.parse.urlencode(params)}" if params else url
    req = urllib.request.Request(full_url, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return int(resp.status), resp.read().decode("utf-8", errors="replace")


def http_post_json(url: str, payload: dict[str, Any], timeout: int = 10) -> int:
    """Perform stdlib HTTP POST with JSON payload and return HTTP status code."""
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return int(resp.status)
