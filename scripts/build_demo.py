#!/usr/bin/env python3
"""Build deterministic 5-persona bundle and compile standalone zero-CDN docs/index.html."""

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
    "components.js",
    "engine.js",
    "tabs/planner.js",
    "tabs/clues.js",
    "tabs/risk.js",
    "tabs/retro.js",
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

    meta = bundle["meta"]

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>Gift Waymark · Person-First Clue Notebook &amp; 3-Track Gifting Workbench</title>
<style>
{styles_css}
{themes_css}
</style>
</head>
<body>
<header>
  <div class="header-top">
    <div class="header-title">
      <h1>🧭 Gift Waymark Workbench</h1>
      <p>Person-First Relationship Clue Notebook &amp; 3-Track Planner ({meta['recipient_count']} Personas · {meta['clue_count']} Clues · {meta['shared_memory_count']} Memories · Seed {seed})</p>
    </div>
    <div class="header-controls">
      <div id="headerProofPill" class="proof-pill">✅ Zero Fabrication · Epistemic Gates Active</div>
      <button type="button" id="headerWarnPill" class="warn-pill">🛡️ {meta['stereotype_flags_caught']} Stereotypes Caught</button>
      <button type="button" id="headerResetBtn" class="header-btn" title="Reset interactive ledger state">↺ Reset</button>
      <div class="appearance-wrap">
        <button type="button" id="appearanceBtn" class="header-btn" aria-expanded="false" aria-haspopup="true">🎨 Appearance</button>
        <div id="appearancePopover" class="appearance-popover">
          <div class="appearance-pop-title">Workbench Theme</div>
          <select id="themeSelect" class="appearance-select" aria-label="Select visual theme">
            <option value="classic">Waymark Paper Light (Default)</option>
            <option value="linear-dark">Linear Dark</option>
            <option value="ft-ledger">Warm Print Ledger</option>
            <option value="eink">E-Ink Monochrome</option>
          </select>
        </div>
      </div>
    </div>
  </div>
  <nav class="tabs" role="tablist" aria-label="Gift Waymark Views">
    <button type="button" class="tab-btn active" role="tab" data-tab="planner" aria-selected="true">🧭 1. 3-Track Planner</button>
    <button type="button" class="tab-btn" role="tab" data-tab="clues" aria-selected="false">📒 2. Clue &amp; Memory Ledger</button>
    <button type="button" class="tab-btn" role="tab" data-tab="risk" aria-selected="false">🛡️ 3. Confirm-First Risk Matrix</button>
    <button type="button" class="tab-btn" role="tab" data-tab="retro" aria-selected="false">🗓️ 4. Occasions &amp; Retro Log</button>
  </nav>
</header>
<main>
  <div class="banner">
    <span><strong>Person-First Gifting Architecture:</strong> Zero external CDN · Python 3.12 stdlib kernel + Strict TypeScript interactive workbench · Deterministic seed <span class="mono">{seed}</span></span>
    <span class="mono" style="color:var(--primary);font-weight:600;">Epistemic Clues · Confirm-Before-Surprise · 3 Tracks</span>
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
