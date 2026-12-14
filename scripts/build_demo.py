#!/usr/bin/env python3
"""Build deterministic bundle and compile standalone zero-CDN docs/index.html."""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from gift_waymark.demo_data import DEMO_SEED, write_demo_bundle  # noqa: E402

WEB_DIR = PROJECT_ROOT / "web"
COMPILED_DIR = WEB_DIR / "compiled"
DOCS_DIR = PROJECT_ROOT / "docs"

JS_ORDER = [
    "i18n.js",
    "components.js",
    "engine.js",
    "share.js",
    "tabs/catalog.js",
    "tabs/matcher.js",
    "tabs/custom.js",
    "tabs/memo.js",
    "app.js",
]

FAVICON_DATA_URI = (
    "data:image/svg+xml,"
    "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
    "%3Crect width='32' height='32' rx='8' fill='%23b94a39'/%3E"
    "%3Crect x='7' y='13' width='18' height='12' rx='2' fill='none' stroke='%23fffdf9' stroke-width='2'/%3E"
    "%3Crect x='6' y='10' width='20' height='4' rx='1' fill='none' stroke='%23fffdf9' stroke-width='2'/%3E"
    "%3Cline x1='16' y1='10' x2='16' y2='25' stroke='%23fffdf9' stroke-width='2'/%3E"
    "%3Cpath d='M16 10c-2-3-5-3-5-1s3 1 5 1zm0 0c2-3 5-3 5-1s-3 1-5 1z' fill='none' stroke='%23fffdf9' stroke-width='1.8'/%3E"
    "%3C/svg%3E"
)


def _ensure_compiled_ts() -> None:
    expected = [COMPILED_DIR / rel for rel in JS_ORDER]
    src_files = list((WEB_DIR / "src").rglob("*.ts"))
    tsconfig = PROJECT_ROOT / "tsconfig.json"
    if tsconfig.exists():
        src_files.append(tsconfig)

    needs_compile = any(not p.exists() for p in expected)
    if not needs_compile and src_files:
        newest_src = max(p.stat().st_mtime for p in src_files)
        oldest_out = min(p.stat().st_mtime for p in expected)
        if newest_src > oldest_out:
            needs_compile = True

    if needs_compile:
        subprocess.run(["npx", "--no-install", "tsc"], cwd=PROJECT_ROOT, check=True)


def _safe_json_for_script(obj: object) -> str:
    return json.dumps(obj, ensure_ascii=False).replace("</", "<\\/")


def build_demo(seed: int = DEMO_SEED) -> tuple[Path, Path]:
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    bundle_path = DOCS_DIR / "demo_bundle.json"
    bundle = write_demo_bundle(bundle_path, seed=seed)

    _ensure_compiled_ts()

    styles_css = (WEB_DIR / "styles.css").read_text(encoding="utf-8")
    themes_css = (WEB_DIR / "themes.css").read_text(encoding="utf-8")
    js_bundle = "\n\n".join((COMPILED_DIR / rel).read_text(encoding="utf-8") for rel in JS_ORDER)

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>Gift Waymark · 送礼不踩雷 · 30s Matcher, Hint Cards &amp; Custom Lead-Time Guide</title>
<link rel="icon" type="image/svg+xml" href="{FAVICON_DATA_URI}" />
<meta name="description" content="Person-first gifting advisor: 30-second gift matcher, no-spoiler hint cards, 44 grounded ideas, 17 custom format lead-time guide, and local-first memo." />
<meta property="og:title" content="Gift Waymark · Person-First Gifting Advisor" />
<meta property="og:description" content="30s gift matcher, no-spoiler hint cards, custom lead-time guide, and local-first gifting memo. 100% local, zero ads." />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://liyuk.github.io/gift-waymark/" />
<meta property="og:image" content="https://liyuk.github.io/gift-waymark/screenshots/hero-zh.webp" />
<meta name="twitter:card" content="summary_large_image" />
<style>
{styles_css}
{themes_css}
</style>
</head>
<body>
<header>
  <div class="header-top">
    <div class="brand-wrap">
      <span class="brand-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 12 20 22 4 22 4 12"></polyline>
          <rect x="2" y="7" width="20" height="5"></rect>
          <line x1="12" y1="22" x2="12" y2="7"></line>
          <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path>
          <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>
        </svg>
      </span>
      <div class="header-title">
        <h1 id="headerTitleText">送礼不踩雷<span class="brand-suffix"> · 送礼路标</span></h1>
        <p id="headerSubtitleText">Person-first gifting · 30s matcher, no-spoiler hint cards &amp; custom lead-time guide</p>
      </div>
    </div>
    <div class="header-controls">
      <button type="button" id="langToggleBtn" class="header-btn" aria-label="Switch language">中/EN</button>
      <button type="button" id="themeCycleBtn" class="header-btn" aria-label="Switch theme"><span class="theme-icon">📜</span><span class="theme-label"> 暖纸手账</span></button>
      <button type="button" id="openQuizBtn" class="header-btn">🎯 防踩雷小测</button>
      <button type="button" id="openHintCardBtn" class="header-btn header-btn-primary">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2"></rect>
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
        </svg>
        <span id="openHintCardBtnText">悄悄问 TA</span>
      </button>
    </div>
  </div>
  <nav class="tabs" role="tablist" aria-label="Gift Waymark Views">
    <button type="button" class="tab-btn active" role="tab" data-tab="matcher" aria-selected="true">✨ 30秒挑礼</button>
    <button type="button" class="tab-btn" role="tab" data-tab="catalog" aria-selected="false">🎁 灵感库</button>
    <button type="button" class="tab-btn" role="tab" data-tab="custom" aria-selected="false">🛠️ 定制工期</button>
    <button type="button" class="tab-btn" role="tab" data-tab="memo" aria-selected="false">📒 备忘本</button>
  </nav>
</header>
<main>
  <div id="hashViewRoot" style="display:none;"></div>
  <div id="tabContent"></div>
</main>
<footer class="gw-footer">
  <span id="footerCraftNote">100% local · Zero ads or affiliate links · Zero-CDN single file · MCP ready</span>
  <a href="https://github.com/Liyuk/gift-waymark" target="_blank" rel="noopener noreferrer">GitHub · Liyuk/gift-waymark</a>
</footer>

<div id="hintCardModal" class="gw-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="hintCardModalTitle">
  <div class="gw-modal">
    <div class="gw-modal-header">
      <h3 id="hintCardModalTitle">💌 悄悄问 TA / 我的送礼说明书</h3>
      <button type="button" class="gw-modal-close" data-close-modal="hintCardModal" aria-label="Close">×</button>
    </div>
    <div id="hintCardModalBody"></div>
  </div>
</div>

<div id="giftQuizModal" class="gw-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="giftQuizModalTitle">
  <div class="gw-modal">
    <div class="gw-modal-header">
      <h3 id="giftQuizModalTitle">🎯 3 题测出你的送礼防踩雷指数</h3>
      <button type="button" class="gw-modal-close" data-close-modal="giftQuizModal" aria-label="Close">×</button>
    </div>
    <div id="giftQuizModalBody"></div>
  </div>
</div>

<div id="shareCardModal" class="gw-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="shareCardModalTitle">
  <div class="gw-modal">
    <div class="gw-modal-header">
      <h3 id="shareCardModalTitle">🖼️ 专属手账卡片已生成</h3>
      <button type="button" class="gw-modal-close" data-close-modal="shareCardModal" aria-label="Close">×</button>
    </div>
    <div class="share-card-preview-wrap">
      <img id="shareCardPreviewImg" alt="Generated Gift Waymark Card" />
      <a id="downloadShareCardBtn" class="action-btn" href="#" download="gift-waymark-card.png">⬇ 保存高清图 (PNG)</a>
      <p id="shareCardMobileTip" style="margin:0;font-size:12px;color:var(--muted);text-align:center;"></p>
    </div>
  </div>
</div>

<script>
window.__GIFT_WAYMARK_BUNDLE__ = {_safe_json_for_script(bundle)};
{js_bundle}
</script>
</body>
</html>
"""

    index_path = DOCS_DIR / "index.html"
    index_path.write_text(html, encoding="utf-8")
    (DOCS_DIR / ".nojekyll").write_text("", encoding="utf-8")
    return index_path, bundle_path


if __name__ == "__main__":
    idx_path, json_path = build_demo()
    print(f"Built standalone workbench: {idx_path} ({idx_path.stat().st_size:,} bytes)")
    print(f"Exported bundle JSON:     {json_path} ({json_path.stat().st_size:,} bytes)")
