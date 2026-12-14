#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright interactive smoke checks, capture 1440x900 PNGs, and convert to WebP."""

from __future__ import annotations

import functools
import http.server
import socketserver
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DOCS_DIR = PROJECT_ROOT / "docs"
SCREENSHOTS_DIR = DOCS_DIR / "screenshots"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def main() -> None:
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(QuietHandler, directory=str(DOCS_DIR))

    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        base_url = f"http://127.0.0.1:{port}/index.html"

        errors: list[str] = []
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            page = context.new_page()
            page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
            page.on("console", lambda msg: errors.append(f"console.error: {msg.text}") if msg.type == "error" else None)

            # 1. Hero screenshot: 3-Track Planner tab (Partner default)
            page.goto(f"{base_url}?tab=planner", wait_until="networkidle")
            page.wait_for_selector("#headerProofPill")
            proof_text = page.inner_text("#headerProofPill")
            assert "Epistemic Gates Active" in proof_text, f"Unexpected proof text: {proof_text}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # Verify Tech Mentor hard-gates Custom Track due to 0 SharedMemoryAnchors
            page.click('button[data-select-recipient="p_mentor"]')
            page.wait_for_timeout(120)
            custom_card = page.inner_text('section[data-track="custom"]')
            assert "GATED · 0 SHARED MEMORIES" in custom_card, f"Custom gate missing for mentor: {custom_card}"

            # 2. Clue Ledger tab: test "Guessed foundation" -> Risk gate, then "Scorpio female" -> Anti-Stereotype Lint
            page.click('button[data-tab="clues"]')
            page.wait_for_selector("#clueStatementInput")
            page.click('button[data-preset-clue="foundation"]')
            page.wait_for_selector("#liveClueRiskAlert")
            risk_alert = page.inner_text("#liveClueRiskAlert")
            assert "Confirm First" in risk_alert, f"Expected Confirm First alert, got: {risk_alert}"

            page.click('button[data-preset-clue="scorpio"]')
            page.wait_for_selector("#liveClueLintAlert")
            lint_alert = page.inner_text("#liveClueLintAlert")
            assert "STEREOTYPE_ZODIAC_PROXY" in lint_alert and "STEREOTYPE_GENDER_PROXY" in lint_alert
            page.screenshot(path=str(SCREENSHOTS_DIR / "clue-ledger.png"), full_page=False)

            # Test adding a real SharedMemoryAnchor unlocks Custom Track for Tech Mentor
            page.fill("#memPlaceInput", "2026 Systems Architecture Coffee Review")
            page.fill("#memSummaryInput", "Shared espresso and sketched incident tree on a napkin")
            page.click("#addMemoryBtn")
            page.wait_for_selector("#clueActionMsg")
            page.click('button[data-tab="planner"]')
            page.wait_for_selector('section[data-track="custom"]')
            unlocked_custom = page.inner_text('section[data-track="custom"]')
            assert "RECOMMENDED" in unlocked_custom, f"Custom track failed to unlock: {unlocked_custom}"

            # Reset state cleanly
            page.click("#headerResetBtn")
            page.wait_for_timeout(100)

            # 3. Risk Matrix tab: inspect Partner's Confirm-Before-Surprise matrix (Safe + Confirm First + Blocked)
            page.click('button[data-tab="risk"]')
            page.wait_for_selector('tr[data-select-risk-cat="skincare_foundation"]')
            page.click('button[data-select-recipient="p_partner"]')
            page.wait_for_timeout(150)
            page.screenshot(path=str(SCREENSHOTS_DIR / "risk-matrix.png"), full_page=False)

            # 4. Occasions & Retro Log tab: verify SVG timeline and retro submission
            page.click('button[data-tab="retro"]')
            page.wait_for_selector("#retroTitleInput")
            page.fill("#retroTitleInput", "Pour-Over Kettle")
            page.click("#addRetroBtn")
            page.wait_for_timeout(120)
            assert "Pour-Over Kettle" in page.inner_text("#tabContent")

            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "clue-ledger", "risk-matrix"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        subprocess.run(["cwebp", "-q", "88", str(png), "-o", str(webp)], check=True)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
