"""Unit tests for FlowCost Lab Python automation spine."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

AUTOMATION_DIR = Path(__file__).resolve().parent.parent
if str(AUTOMATION_DIR) not in sys.path:
    sys.path.insert(0, str(AUTOMATION_DIR))

from analytics_sync import sync_analytics
from common import ROOT_DIR, SRC_DATA_DIR, read_json
from keyword_radar import run_radar
from morning_brief import generate_brief
from offer_manager import verify_offers
from pricing_monitor import normalize_html_text, run_monitor
from qa_gate import run_qa
from weekly_advisor_packet import build_weekly_packet


class AutomationSuiteTests(unittest.TestCase):
    """Verify dry-runs, offer integrity invariants, and strict QA checks."""

    def test_offers_include_hetzner_non_affiliate_pick(self) -> None:
        offers = read_json(SRC_DATA_DIR / "offers.json", [])
        errors = verify_offers(offers)
        self.assertEqual(errors, [])
        self.assertTrue(any(o["id"] == "hetzner-cloud" and o["is_affiliate"] is False for o in offers))

    def test_html_normalization_strips_volatile_scripts(self) -> None:
        raw = "<html><script>var nonce='123';</script><body><h1>Pricing</h1>  <p>$24</p></body></html>"
        cleaned = normalize_html_text(raw)
        self.assertNotIn("nonce", cleaned)
        self.assertEqual(cleaned, "Pricing $24")

    def test_dry_runs_succeed_without_secrets(self) -> None:
        mon = run_monitor(dry_run=True)
        rad = run_radar(dry_run=True)
        ana = sync_analytics(dry_run=True)
        brief = generate_brief(dry_run=True)
        packet = build_weekly_packet(dry_run=True)

        self.assertEqual(mon["mode"], "dry_run")
        self.assertGreater(mon["monitored_urls"], 0)
        self.assertEqual(rad["mode"], "dry_run")
        self.assertGreaterEqual(len(rad["existing_guides"]), 6)
        self.assertEqual(ana["monthly_revenue_target_usd"], 300)
        self.assertIn("FlowCost Lab Daily Brief", brief)
        self.assertIn("FlowCost Lab Weekly Growth Packet", packet)

    def test_qa_gate_passes_source_and_built_dist(self) -> None:
        dist_dir = ROOT_DIR / "dist"
        strict_mode = dist_dir.exists()
        passed, errors = run_qa(strict=strict_mode)
        self.assertTrue(passed, f"QA errors: {errors}")


if __name__ == "__main__":
    unittest.main()
