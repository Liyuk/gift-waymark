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
    "tabs/context.js",
    "tabs/universe.js",
    "tabs/shortlist.js",
    "tabs/archive.js",
    "app.js",
]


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
<title>Gift Waymark · Person-First 4-Step Gifting Funnel</title>
<style>
{styles_css}
{themes_css}
</style>
</head>
<body>
<header>
  <div class="header-top">
    <div class="header-title">
      <h1 id="headerTitleText">Gift Waymark</h1>
      <p id="headerSubtitleText">Set boundaries first, then pick a thoughtful fit from one calm 3×3 gift universe</p>
    </div>
    <div class="header-controls">
      <button type="button" id="headerShortlistPill" class="shortlist-pill-btn">Shortlist · 3</button>
      <div class="lang-switch" role="group" aria-label="Language switch">
        <button type="button" id="langToggleZh" class="lang-btn">中文</button>
        <button type="button" id="langToggleEn" class="lang-btn active">EN</button>
      </div>
      <div class="appearance-wrap">
        <button type="button" id="appearanceBtn" class="header-btn" aria-expanded="false" aria-haspopup="true">Theme</button>
        <div id="appearancePopover" class="appearance-popover">
          <div id="appearancePopTitle" class="appearance-pop-title">Paper Theme</div>
          <select id="themeSelect" class="appearance-select" aria-label="Select visual theme">
            <option value="classic">Warm Stationery (Default)</option>
            <option value="ft-ledger">Warm Print Ledger</option>
            <option value="eink">E-Ink Paper</option>
            <option value="night-study">Night Study</option>
          </select>
        </div>
      </div>
    </div>
  </div>
  <nav class="tabs" role="tablist" aria-label="Gift Waymark Steps">
    <button type="button" class="tab-btn" role="tab" data-tab="context" aria-selected="false">01 · Set Context</button>
    <button type="button" class="tab-btn active" role="tab" data-tab="universe" aria-selected="true">02 · 3×3 Gift Universe</button>
    <button type="button" class="tab-btn" role="tab" data-tab="shortlist" aria-selected="false">03 · Shortlist Desk</button>
    <button type="button" class="tab-btn" role="tab" data-tab="archive" aria-selected="false">04 · Delivery &amp; Archive</button>
  </nav>
</header>
<main>
  <div class="context-ribbon">
    <span id="contextRibbonLeft"><strong>Active Context:</strong> Lin Wei · Anniversary · Cap ¥1500 · 12d left</span>
    <button type="button" id="contextRibbonEdit" class="ribbon-link">Edit Context</button>
  </div>
  <div id="tabContent"></div>
</main>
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
