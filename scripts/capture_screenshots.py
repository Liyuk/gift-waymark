#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright v2.0.0 smoke checks across all 4 tabs, capture 1440x900 PNGs, and convert to WebP."""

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
    for old_name in ("clue-ledger.png", "clue-ledger.webp", "risk-matrix.png", "risk-matrix.webp"):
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

            # 1. Hero EN (?tab=catalog&lang=en)
            page.goto(f"{base_url}?tab=catalog&lang=en", wait_until="networkidle")
            page.wait_for_selector(".idea-card")
            card_count = page.locator(".idea-card").count()
            assert card_count >= 42, f"Expected >= 42 catalog cards, got {card_count}"
            page_text_en = page.inner_text("body")
            assert "44 of 44 ideas" in page_text_en
            for banned in ("ANTI-FABRICATION", "EPISTEMIC GATES", "UnverifiedGuess", "SharedMemoryAnchor"):
                assert banned not in page_text_en, f"Banned jargon appeared in EN UI: {banned}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # Verify catalog filters work interactively
            page.click('button[data-cat-type="experience"]')
            page.wait_for_timeout(80)
            assert page.locator(".idea-card").count() < 15
            page.click("#catalogResetBtn")
            page.wait_for_timeout(80)
            assert page.locator(".idea-card").count() >= 42

            # 2. Hero ZH (?tab=catalog&lang=zh)
            page.goto(f"{base_url}?tab=catalog&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".idea-card")
            assert "显示 44 / 44 个" in page.inner_text("body")
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero-zh.png"), full_page=False)

            # 3. Quick Gift Matcher ZH (?tab=matcher&lang=zh)
            page.goto(f"{base_url}?tab=matcher&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".match-card")
            assert page.locator(".match-card").count() == 3
            assert "怎么自然开口确认而不破坏惊喜" in page.inner_text("body")
            page.screenshot(path=str(SCREENSHOTS_DIR / "quick-matcher.png"), full_page=False)

            # Test toggling a hard limit updates reminders cleanly
            page.click('button[data-match-limit="no_clutter"]')
            page.wait_for_timeout(80)
            assert "反感占地方的小摆件" in page.inner_text(".matcher-results")

            # 4. Custom Gift Cost & Effort Matrix ZH (?tab=custom&lang=zh)
            page.goto(f"{base_url}?tab=custom&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".custom-card")
            custom_count = page.locator(".custom-card").count()
            assert custom_count >= 16, f"Expected >= 16 custom cards, got {custom_count}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "custom-cost-matrix.png"), full_page=False)

            # Test tight days filter flags long-lead custom formats
            page.click('button[data-custom-days="1"]')
            page.wait_for_timeout(80)
            assert "时间不够" in page.inner_text(".custom-grid")

            # 5. People & Gift Memo tab interactive sanity check & local persistence
            page.goto(f"{base_url}?tab=memo&lang=zh", wait_until="networkidle")
            page.wait_for_selector("#memoNoteText")
            page.fill("#memoNoteText", "天蝎座女生送玫瑰护手霜")
            page.wait_for_timeout(100)
            memo_body = page.inner_text("#tabContent")
            assert "别靠星座、性别、职业或价签去猜" in memo_body
            assert "避雷提醒" in memo_body

            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "hero-zh", "quick-matcher", "custom-cost-matrix"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        subprocess.run(["cwebp", "-q", "88", str(png), "-o", str(webp)], check=True)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
