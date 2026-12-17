# Changelog

All notable changes to `gift-waymark` will be documented in this file.

## [2.2.0] - 2026-12-17

### Changed — Complete 4×3 (12-Cell) MECE Gift Universe (`114` Deduplicated Ideas) & Recipient-Group Filters
- **Refactored 3×3 (`59` items) into a Complete 4×3 (`12`-cell, `114`-item) MECE Gift Taxonomy (`src/gift_waymark/catalog.py`)**:
  - **Row 1 · `consumables_care` (`32` items)**: `food_tea_drink` (食品茶酒 · 12), `flowers_scent` (鲜花绿植与香氛 · 8), `beauty_wellness` (美妆个护与健康仪器 · 12).
  - **Row 2 · `durable_gear` (`33` items)**: `home_kitchen` (家居软装与厨房小家电 · 9), `wear_jewelry` (服饰鞋包与珠宝配饰 · 10), `tech_hobby_special` (数码办公、兴趣文创与专项人群 · 14, including pets, kids' enrichment & new-parent relief).
  - **Row 3 · `custom_keepsake` (`25` items)**: `handwritten_dates` (手写纸品与时间锚点 · 8), `photo_place_object` (影像地理与专属器物 · 10), `cocreate_ritual` (共创作品与仪式定制 · 7).
  - **Row 4 · `experience_voucher` (`24` items)**: `shows_culture` (观演看展与艺文活动 · 7), `wellness_workshops` (疗愈放松、运动与手作课 · 7), `dining_service_cards` (饭局出行、生活代劳与自由权益 · 10, including home deep-cleaning, meal relief, annual checkups/detailing, memberships, gift cards & charity sponsorships).
- **Web UI & Filtering Upgrade (`web/src/`)**:
  - Updated Tab 2 (`?tab=universe`) to render the interactive **4×3 (12-cell) MECE Gift Matrix** with live row totals and cell counts summing strictly to `114`.
  - Added **Recipient-Group filter pills** (`全部对象 / 伴侣 / 朋友 / 父母长辈 / 职场同事 / 新手爸妈与宠物主`) alongside Budget, Risk, Deadline (`Fits Xd`), Scenario, and Search.
  - Updated tag-driven redline conflict detection (`engine.ts`) and CLI `catalog --who special` support (`cli.py`).
- **Tests & Verification**: Added strict MECE integrity tests in `tests/test_gift_waymark.py` enforcing zero duplicate IDs, zero duplicate ZH/EN titles, exact 4×3 row/column mapping, `>= 6` items in every cell, and `>= 110` total items.

## [2.1.0] - 2026-12-17

### Changed — MECE 4-Step Gifting Decision Funnel & Warm Editorial Stationery Redesign
- **Eliminated Duplication Between Catalog and Custom Cost Matrix**:
  - Merged the former Tab 1 (Catalog) and Tab 3 (Custom Cost Matrix) into a single strictly **MECE 3×3 Gift Universe (`?tab=universe`)** across **3 Rows** (*Everyday Objects*, *Custom Keepsakes*, *Shared Experiences*) × **9 Columns** (*Consumables*, *Daily Utility*, *Hobby Gear*, *Handwritten*, *Photo & Place*, *Co-Created Song/Web/Art*, *Shows & Museums*, *Wellness & Spa*, *Dining & Trips*), expanded and deduplicated to **59 concrete gift items** (`src/gift_waymark/catalog.py`).
  - Every card now uniformly displays all **4 hard decision metrics**: **Budget Range (`¥` / `$`)**, **Latest Lead Time (`Same day / 2d / 5d / 2w+`)**, **Personal Effort (`Low / Medium / High`)**, and **Blind-Buy Risk (`Safe Blind / Ask First / Never Guess`)**, plus a **1-click Add to Shortlist** toggle.
- **Connected 4-Step Gifting Decision Funnel**:
  - **Step 1 · Set Context (`?tab=context`)**: Select recipient or custom person, choose from **8 scenarios including 4 high-pain scenarios** (`48h_emergency`, `early_ambiguous`, `partner_parents`, `workplace_milestone`), set budget cap & hard `daysLeft` filter, metal preference, preferences, and redlines.
  - **Step 2 · Unified 3×3 Gift Universe (`?tab=universe`)**: Interactive 3×3 MECE grid navigator + live filters + redline/deadline badges + 1-click Shortlist toggle.
  - **Step 3 · Shortlist & De-Risk Desk (`?tab=shortlist`)**: Pre-seeded with context-matched candidates (or updated dynamically from Step 2), comparing **Budget Fit**, **Deadline Feasibility**, **Effort**, **Missing Info & Redlines**, **Copyable 1-Line Natural Confirmation Script**, **Automatic Plan B Pivot**, and **Non-Cringey Card Note Draft**.
  - **Step 4 · Delivery & People Archive (`?tab=archive`)**: Interactive 6-item pre-gifting delivery checklist (`localStorage`), 1-click logging from Shortlist into the People Archive, and local JSON export.
- **Warm Editorial Stationery Aesthetic**: Replaced the dark-navy SaaS admin chrome with warm cream paper (`#FBF7F0`), soft card linen (`#FFFDF9`), terracotta accent (`#B8543A`), sage green (`#3D6B53`), ink charcoal (`#231F20`), editorial serif display headings, and removed developer-brag clutter (`Seed = 20261214`, `Python 3.12 stdlib`) from the visible hero header.
- **OSS Customization & Story**: Added `CONTRIBUTING.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/{gift-idea-submission.yml,bug-report.yml,config.yml}`, full `pyproject.toml` metadata, and expanded `docs/PROJECT_STORY.md`.

## [2.0.0] - 2026-12-14

### Changed — De-AI & 3-Pain-Point Bilingual Redesign
- **Eliminated Robotic AI-Compliance Jargon from UI**: Removed internal engineering labels from all visible browser UI cards and banners, rewriting every underlying safety rule as warm, practical human advice.
- **4 Human-First Bilingual Tabs (`中文 / EN` toggle + `?lang=zh|en`)**: Catalog (44 items), 30-Second Quick Gift Matcher, Custom Gift Cost & Effort Matrix (17 formats), and local-first People & Gift Memo.
- **CLI, Tests & Screenshots**: Added `catalog`, `custom-matrix`, and `match` CLI subcommands (`src/gift_waymark/cli.py`); expanded unit test suite to 19 passing tests.

## [1.0.0] - 2026-12-14

### Added
- **Typed Epistemic Clue & Shared-Memory Notebook (`src/gift_waymark/clues.py`)**: Zero-dependency SQLite store separating `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, and `UnverifiedGuess`; `SharedMemoryAnchor` records with `display_consent`; and Anti-Stereotype Lint.
- **Deterministic Confirm-Before-Surprise Risk Matrix (`src/gift_waymark/risk.py`)** & **Evidence-Gated Three-Track Planner (`src/gift_waymark/planner.py`)**.
- **Deterministic 5-Persona Dataset, CLI & Scoped MCP Server (`demo_data.py`, `cli.py`, `mcp_server.py`)**.
