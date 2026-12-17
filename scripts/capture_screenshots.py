#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright v2.2.0 smoke checks across all 4 MECE funnel steps, capture 1440x900 PNGs, and convert to WebP."""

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
    for old_name in (
        "clue-ledger.png",
        "clue-ledger.webp",
        "risk-matrix.png",
        "risk-matrix.webp",
        "quick-matcher.png",
        "quick-matcher.webp",
        "custom-cost-matrix.png",
        "custom-cost-matrix.webp",
    ):
        old_path = SCREENSHOTS_DIR / old_name
        if old_path.exists():
            old_path.unlink()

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

            # 1. Hero EN (?tab=universe&lang=en)
            page.goto(f"{base_url}?tab=universe&lang=en", wait_until="networkidle")
            page.wait_for_selector(".idea-card")
            card_count = page.locator(".idea-card").count()
            assert 110 <= card_count <= 118, f"Expected 110-118 universe cards, got {card_count}"
            assert page.locator(".mece-row").count() == 4, "Expected 4 MECE rows"
            assert page.locator(".mece-cell").count() == 12, "Expected 12 MECE cells"
            page_text_en = page.inner_text("body")
            assert f"{card_count} of {card_count} ideas" in page_text_en
            for banned in ("ANTI-FABRICATION", "EPISTEMIC GATES", "UnverifiedGuess", "SharedMemoryAnchor", "Seed = 20261214"):
                assert banned not in page_text_en, f"Banned jargon appeared in EN UI: {banned}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # Verify 4x3 MECE cell click, recipient-group pill & 1-click Shortlist toggle work interactively
            page.click('button[data-uni-col="handwritten_dates"]')
            page.wait_for_timeout(80)
            assert page.locator(".idea-card").count() == 8
            first_toggle = page.locator("[data-toggle-shortlist]").first
            first_toggle.click()
            page.wait_for_timeout(80)
            assert "Shortlist · 4" in page.inner_text("#headerShortlistPill")
            page.click("#universeResetBtn")
            page.wait_for_timeout(80)
            assert page.locator(".idea-card").count() == card_count

            page.click('button[data-uni-who="special"]')
            page.wait_for_timeout(80)
            special_count = page.locator(".idea-card").count()
            assert 5 <= special_count <= 20, f"Unexpected special recipient-group count: {special_count}"
            page.click("#universeResetBtn")
            page.wait_for_timeout(80)

            # 2. Hero ZH (?tab=universe&lang=zh)
            page.goto(f"{base_url}?tab=universe&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".idea-card")
            zh_count = page.locator(".idea-card").count()
            assert f"显示 {zh_count} / {zh_count}" in page.inner_text("body")
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero-zh.png"), full_page=False)

            # 3. Step 1: Set Context ZH (?tab=context&lang=zh)
            page.goto(f"{base_url}?tab=context&lang=zh", wait_until="networkidle")
            page.wait_for_selector('button[data-ctx-scenario="48h_emergency"]')
            page.click('button[data-ctx-scenario="48h_emergency"]')
            page.wait_for_timeout(80)
            assert page.input_value("#ctxDaysInput") == "2"

            # 4. Step 3: Shortlist & De-Risk Desk ZH (?tab=shortlist&lang=zh)
            page.goto(f"{base_url}?tab=shortlist&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".shortlist-card")
            assert page.locator(".shortlist-card").count() >= 2
            shortlist_body = page.inner_text("body")
            assert "Plan B 自动兜底" in shortlist_body
            assert "一句话自然确认话术" in shortlist_body
            page.screenshot(path=str(SCREENSHOTS_DIR / "shortlist-desk.png"), full_page=False)

            # 5. Step 4: Delivery & People Archive ZH (?tab=archive&lang=zh)
            page.goto(f"{base_url}?tab=archive&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".delivery-chk-input")
            page.locator(".delivery-chk-input").first.click()
            page.wait_for_timeout(80)
            assert "交付核对 1 / 6" in page.inner_text("body")

            page.fill("#memoNoteText", "天蝎座女生送玫瑰护手霜")
            page.wait_for_timeout(100)
            memo_body = page.inner_text("#tabContent")
            assert "别靠星座、性别、职业或价签去猜" in memo_body
            assert "避雷提醒" in memo_body

            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "hero-zh", "shortlist-desk"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        subprocess.run(["cwebp", "-q", "85", str(png), "-o", str(webp)], check=True)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()

