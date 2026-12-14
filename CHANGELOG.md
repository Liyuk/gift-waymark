# Changelog

All notable changes to `gift-waymark` will be documented in this file.

## [2.1.0] - 2026-12-14

### Added & Changed — Viral Two-Player Sharing, Stationery PNG Cards & Warm Editorial Polish
- **30-Second Matcher (`?tab=matcher`) as Default Landing Tab**: Streamlined 3-step controls with collapsible preferences/red-lines drawer (`details.prefs-drawer`), multi-reminder summary, natural ask scripts, non-cringey card notes, and **1-click 3:4 Boutique Stationery Gift Card PNG** export (`web/src/share.ts`, zero prices printed).
- **Two-Player No-Spoiler Hint Loop (`#quiz=` & `#profile=`)**:
  - **Ask Without Spoiling (`#quiz=`)**: Send a 10-second, 3-question link (*drink vibe, gold/silver/minimalist, what collects dust*); recipient taps through and sends back a `#profile=` reply link or saves a 3:4 PNG card.
  - **My Gifting Guide (`#profile=`)**: Build a personal "Happy to receive / Please skip" cheat-sheet link or 3:4 PNG card, with a 1-click **"Match 3 Gift Ideas for Them"** handoff into the Matcher.
- **3-Question Gifting Savvy Quiz (`#giftQuizModal`) + PNG Result Poster**: Interactive 3-question quiz scoring gifting instincts and exporting a shareable 3:4 PNG poster.
- **17 Custom Gift Lead-Time Traffic Lights (`?tab=custom`)**: Grouped into **Same-Day (`0–1d`)**, **3–5 Days Ahead**, and **1–3 Weeks Ahead** tiers with 1-click **Custom Guide PNG** export.
- **Warm Paper Editorial UI, SEO & Social Cards**: Added `og:title`, `og:description`, `og:image`, and `twitter:card` in `docs/index.html`, responsive `390×844` mobile layout, human-first `README.md` / `README.zh-CN.md`, and `docs/SHARE_KIT.md`.

## [2.0.0] - 2026-12-14

### Changed — De-AI & 3-Pain-Point Bilingual Redesign
- **Eliminated Robotic AI-Compliance Jargon from UI**: Removed internal engineering labels (*"ANTI-FABRICATION GATE: 0 SKUs"*, *"EPISTEMIC GATES ACTIVE"*, *"[C-PTN-01]"*, *"UnverifiedGuess"*, *"SharedMemoryAnchor"*, *"Surprise-Preserving Pivot"*) from all visible browser UI cards and banners, rewriting every underlying safety rule as warm, practical human advice.
- **4 Human-First Bilingual Tabs (`中文 / EN` toggle + `?lang=zh|en`)**:
  - **Tab 1 · Gift Idea Catalog (`?tab=catalog`)**: **44 concrete gift ideas** (`src/gift_waymark/catalog.py`) grounded in Liyuk's gifting essay across Everyday Goods, Custom Keepsakes, and Shared Experiences, with instant filters for **Who × Budget × Type × Safety** and natural confirmation scripts.
  - **Tab 2 · 30-Second Quick Gift Matcher (`?tab=matcher`)**: 4-step interactive matcher outputting **3 clear recommendations (Everyday / Custom / Experience)** with plain-language **why it fits**, **how to ask naturally without spoiling the surprise**, and a **short, non-cringey card note draft**.
  - **Tab 3 · Custom Gift Cost & Effort Matrix (`?tab=custom`)**: **17 custom gift formats** showing real **Budget Range (`¥` / `$`)**, **Lead Time Needed**, **Personal Effort**, **Materials Required**, **Common Pitfalls**, and live **Days Left × Budget × Effort × Materials** feasibility filtering + quick fallbacks.
  - **Tab 4 · People & Gift Memo (`?tab=memo`)**: Clean local-first notebook (`localStorage` + JSON export, seeded with 5 realistic demo people) with quiet background anti-repeat and blind-buy/stereotype sanity checks.
- **CLI, Tests & Screenshots**: Added `catalog`, `custom-matrix`, and `match` CLI subcommands (`src/gift_waymark/cli.py`); expanded unit test suite to **19 passing tests** including de-AI HTML verification; regenerated all 4 `1440×900` screenshots (`hero`, `hero-zh`, `quick-matcher`, `custom-cost-matrix`) in PNG and WebP.

## [1.0.0] - 2026-12-14

### Added
- **Typed Epistemic Clue & Shared-Memory Notebook (`src/gift_waymark/clues.py`)**: Zero-dependency SQLite store separating `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, and `UnverifiedGuess`; `SharedMemoryAnchor` records with `display_consent` (`yes` / `private_only` / `unknown`); and **Anti-Stereotype Lint** catching gender, zodiac/astrology, job-title, and price-proxy heuristics.
- **Deterministic Confirm-Before-Surprise Risk Matrix (`src/gift_waymark/risk.py`)**: Evaluates 14 gift categories across `Low`, `Moderate`, and `High-Gate` tiers (`skincare_foundation`, `fragrance_scent`, `fitted_apparel_shoes`, `ring`, `camera_lens_digital_gear`, `health_supplements`, `non_refundable_experience`), emitting `Confirm First — Do Not Gamble` gates, low-awkwardness confirmation prompts, and surprise-preserving fallback pivots.
- **Evidence-Gated Three-Track Planner (`src/gift_waymark/planner.py`)**: Evaluates `Generic` (anti-padding), `Custom` (hard-gated on `>= 1` `SharedMemoryAnchor`), and `Experience` (mandatory `opt_out_clause` + interest/schedule checks), with integer-cent budget caps, workplace compliance limits, anti-fabrication URL/SKU blocking, grounded card-note drafts, past-gift dedup, and retrospective logging.
- **Deterministic 5-Persona Dataset, CLI & Scoped MCP Server (`demo_data.py`, `cli.py`, `mcp_server.py`)**: `Seed = 20261214` covering Partner, Best Friend, Tech Mentor, Mom, and Colleague; `waymark` CLI (`demo`, `verify`, `plan`, `risk`, `lint`, `clues`, `retro`, `mcp`); and JSON-RPC 2.0 stdio MCP server separating read tools from `PENDING_HUMAN_CONFIRMATION` proposals.
- **Zero-CDN Strict TypeScript 4-Tab Workbench (`web/`, `scripts/build_demo.py`, `docs/index.html`)**: Interactive browser workbench featuring 3-Track Decision Planner, Live Clue & Anti-Stereotype Validator, Confirm-Before-Surprise Risk Matrix, and Occasions / Retro Log.
