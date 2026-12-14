#!/usr/bin/env python3
"""Serve docs/ locally, run Playwright v2.1.0 smoke checks across desktop & mobile, capture PNGs, and convert to WebP."""

from __future__ import annotations

import functools
import http.server
import shutil
import socketserver
import subprocess
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DOCS_DIR = PROJECT_ROOT / "docs"
SCREENSHOTS_DIR = DOCS_DIR / "screenshots"
REVIEW_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/438479a4-0233-4d05-87be-e81461e63113/scratch/gift_review"
)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def convert_png_to_webp(png: Path, webp: Path) -> None:
    if shutil.which("cwebp"):
        subprocess.run(["cwebp", "-q", "88", str(png), "-o", str(webp)], check=True)
    else:
        from PIL import Image

        with Image.open(png) as img:
            img.save(webp, "WEBP", quality=88)


def main() -> None:
    SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)
    REVIEW_DIR.mkdir(parents=True, exist_ok=True)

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

            # 1. hero-zh.png (?tab=matcher&lang=zh, 1440x900)
            page.goto(f"{base_url}?tab=matcher&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".match-card")
            assert page.locator(".match-card").count() == 3, "Expected 3 .match-card items in matcher"
            matcher_text_zh = page.inner_text("body")
            assert "自然开口问法" in matcher_text_zh, "Expected natural ask script label in matcher ZH"
            for i in range(2):
                box = page.locator(".match-card").nth(i).bounding_box()
                assert box is not None, f"Missing bounding box for card {i}"
                assert box["y"] < 900, f"Card {i} starts below fold: y={box['y']}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero-zh.png"), full_page=False)

            # 2. hero.png (?tab=matcher&lang=en, 1440x900)
            page.goto(f"{base_url}?tab=matcher&lang=en", wait_until="networkidle")
            page.wait_for_selector(".match-card")
            assert page.locator(".match-card").count() == 3
            page_text_en = page.inner_text("body")
            for banned in ("ANTI-FABRICATION", "EPISTEMIC GATES", "UnverifiedGuess", "SharedMemoryAnchor"):
                assert banned not in page_text_en, f"Banned jargon appeared in EN UI: {banned}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "hero.png"), full_page=False)

            # 3. Matcher .prefs-drawer test (ZH)
            page.goto(f"{base_url}?tab=matcher&lang=zh", wait_until="networkidle")
            page.wait_for_selector("details.prefs-drawer summary")
            page.click("details.prefs-drawer summary")
            page.wait_for_selector('button[data-match-limit="no_clutter"]')
            page.click('button[data-match-limit="no_clutter"]')
            page.wait_for_timeout(80)
            assert "反感占地方的小摆件" in page.inner_text(".matcher-results")

            # 4. Boutique Stationery Gift Card PNG test
            page.locator("button[data-gift-card-track]").first.click()
            page.wait_for_selector("#shareCardModal.open #shareCardPreviewImg")
            src = page.get_attribute("#shareCardPreviewImg", "src") or ""
            assert src.startswith("data:image/png;base64,"), "Gift card src must be PNG data URL"
            assert len(src) > 15000, f"Gift card PNG data URL too short: {len(src)}"
            page.screenshot(path=str(REVIEW_DIR / "gift-card-png-zh.png"), full_page=False)
            page.click('#shareCardModal [data-close-modal="shareCardModal"]')
            page.wait_for_timeout(80)

            # 5. Hint Card (#profile=) two-player test
            page.click("#openHintCardBtn")
            page.wait_for_selector("#hintCardModal.open #previewProfileHashBtn")
            page.click("#previewProfileHashBtn")
            page.wait_for_selector("#hashViewRoot #applyProfileToMatcherBtn")
            hash_text = page.inner_text("#hashViewRoot")
            assert "防踩雷" in hash_text
            assert "按 TA 的喜好直接挑" in hash_text
            page.screenshot(path=str(REVIEW_DIR / "profile-card-mode-zh.png"), full_page=False)
            page.click("#exitHashViewBtn")
            page.wait_for_selector("#tabContent .match-card")

            # 6. 3-Question Gifting Quiz (#giftQuizModal) + PNG Poster test
            page.click("#openQuizBtn")
            page.wait_for_selector("#giftQuizModal.open")
            page.click('[data-quiz-q="0"][data-quiz-o="0"]')
            page.click('[data-quiz-q="1"][data-quiz-o="1"]')
            page.click('[data-quiz-q="2"][data-quiz-o="0"]')
            page.wait_for_selector("#exportQuizCardBtn")
            assert "人间清醒送礼大师" in page.inner_text("#giftQuizModalBody")
            page.click("#exportQuizCardBtn")
            page.wait_for_selector("#shareCardModal.open #shareCardPreviewImg")
            quiz_src = page.get_attribute("#shareCardPreviewImg", "src") or ""
            assert quiz_src.startswith("data:image/png;base64,")
            assert len(quiz_src) > 15000, f"Quiz poster PNG data URL too short: {len(quiz_src)}"
            page.screenshot(path=str(REVIEW_DIR / "quiz-poster-zh.png"), full_page=False)
            page.click('#shareCardModal [data-close-modal="shareCardModal"]')
            assert not page.locator("#giftQuizModal.open").is_visible()
            page.wait_for_timeout(80)

            # 7. quick-matcher.png (?tab=catalog&lang=zh, 1440x900)
            page.goto(f"{base_url}?tab=catalog&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".idea-card")
            card_count = page.locator(".idea-card").count()
            assert card_count >= 42, f"Expected >= 42 catalog cards, got {card_count}"
            page.screenshot(path=str(SCREENSHOTS_DIR / "quick-matcher.png"), full_page=False)
            page.click('button[data-cat-type="experience"]')
            page.wait_for_timeout(80)
            assert page.locator(".idea-card").count() < 15
            page.click("#catalogResetBtn")
            page.wait_for_timeout(80)
            assert page.locator(".idea-card").count() >= 42

            # 8. custom-cost-matrix.png (?tab=custom&lang=zh, 1440x900)
            page.goto(f"{base_url}?tab=custom&lang=zh", wait_until="networkidle")
            page.wait_for_selector(".custom-card")
            custom_count = page.locator(".custom-card").count()
            assert custom_count >= 16, f"Expected >= 16 custom cards, got {custom_count}"
            assert page.locator(".timeline-tier").count() == 3, "Expected 3 traffic-light tiers"
            page.screenshot(path=str(SCREENSHOTS_DIR / "custom-cost-matrix.png"), full_page=False)
            page.click('button[data-custom-days="1"]')
            page.wait_for_timeout(80)
            assert "时间不够" in page.inner_text("#tabContent")

            # 9. Memo sanity & date check (?tab=memo&lang=zh)
            page.goto(f"{base_url}?tab=memo&lang=zh", wait_until="networkidle")
            page.wait_for_selector("#memoNoteText")
            page.fill("#memoNoteText", "天蝎座女生送玫瑰护手霜")
            page.wait_for_timeout(100)
            memo_body = page.inner_text("#tabContent")
            assert "别靠星座、性别、职业或价签去猜" in memo_body
            assert "避雷提醒" in memo_body

            # 10. Mobile 390x844 check (?tab=matcher&lang=zh)
            mobile_ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            mobile_page = mobile_ctx.new_page()
            mobile_page.on("pageerror", lambda err: errors.append(f"mobile pageerror: {err}"))
            mobile_page.on(
                "console",
                lambda msg: errors.append(f"mobile console.error: {msg.text}") if msg.type == "error" else None,
            )
            mobile_page.goto(f"{base_url}?tab=matcher&lang=zh", wait_until="networkidle")
            mobile_page.wait_for_selector(".match-card")
            overflow_ok = mobile_page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
            assert overflow_ok, "Horizontal overflow detected on mobile 390x844"
            assert mobile_page.locator(".tab-btn").count() == 4
            mobile_page.screenshot(path=str(REVIEW_DIR / "mobile-matcher-zh.png"), full_page=False)
            mobile_ctx.close()

            browser.close()

        httpd.shutdown()

    if errors:
        raise RuntimeError(f"Browser console/page errors detected: {errors}")

    for name in ["hero", "hero-zh", "quick-matcher", "custom-cost-matrix"]:
        png = SCREENSHOTS_DIR / f"{name}.png"
        webp = SCREENSHOTS_DIR / f"{name}.webp"
        convert_png_to_webp(png, webp)
        print(f"Captured {png.name} ({png.stat().st_size:,} B) -> {webp.name} ({webp.stat().st_size:,} B)")


if __name__ == "__main__":
    main()
