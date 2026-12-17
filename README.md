# `gift-waymark`

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20Zero--Dep-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict%20Zero--CDN-3178c6.svg)](./tsconfig.json)

**A bilingual (`中文 / EN`), person-first 4-step gifting decision funnel & local-first people archive.** Built in a warm editorial stationery aesthetic with zero ads, zero affiliate links, and zero zodiac/gender guesswork.

**[Live Interactive Workbench (GitHub Pages)](https://liyuk.github.io/gift-waymark/)** · **[中文工作台 (`?lang=zh`)](https://liyuk.github.io/gift-waymark/?tab=universe&lang=zh)** · **[中文文档](./README.zh-CN.md)** · **[Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md)** · **[Project Story](./docs/PROJECT_STORY.md)** · **[v2.2.0 Release](https://github.com/Liyuk/gift-waymark/releases/tag/v2.2.0)**

---

## The MECE 4-Step Gifting Decision Funnel (`v2.2.0`)

### Step 1 · Set Context (`?tab=context`)
Pick a saved recipient from your local archive (or start a custom profile), choose from **8 real scenarios including 4 high-pain situations** — **48h Emergency**, **Early Stage / Ambiguous (No Overstepping)**, **Partner's Parents / Elders**, and **Workplace Farewell / Housewarming / Wedding / Newborn** — then lock in your **Budget Cap**, **Days Left** (hard deadline filter), metal preference, known tastes, and redlines.

### Step 2 · Unified 4×3 (12-Cell) Gift Universe (`?tab=universe`)
One strictly **MECE 4×3 taxonomy** (**114 deduplicated real-world gift directions**, 7–14 per cell) merging consumables, durable gear, custom keepsakes, and experiences/services with zero split cost tables:
- **Consumables, Scent & Personal Care (`32`)**: `Food, Tea & Drinks (12)` · `Blooms, Plants & Scent (8)` · `Beauty & Wellness (12)`
- **Durable Objects, Wear & Gear (`33`)**: `Home & Kitchen (9)` · `Apparel, Bags & Jewelry (10)` · `Tech, Hobbies, Pets & Kids (14)`
- **Custom Keepsakes & Co-Creation (`25`)**: `Handwritten & Date Anchors (8)` · `Photo, Place & Engraved Objects (10)` · `Co-Created Works & Rituals (7)`
- **Experiences, Services & Vouchers (`24`)**: `Shows & Culture (7)` · `Spa, Sports & Workshops (7)` · `Dining, Chore-Relief & Gift Cards (10)`

Filter by **Recipient Group** (*All / Partner / Friend / Parents & Elders / Colleagues & Mentors / New Parents, Kids & Pets*), **Budget**, **Blind-Buy Risk**, **Deadline (`Fits Xd`)**, **Scenario**, or **Search**. Every single card uniformly displays **4 hard decision metrics** (**Budget Range** · **Latest Lead Time** · **Effort Level** · **Blind-Buy Risk**: `Safe Blind` / `Ask First` / `Never Guess`) plus a **1-click Add to Shortlist** toggle.

![Gift Waymark Unified 4×3 Gift Universe (EN)](docs/screenshots/hero.png)

![Gift Waymark 统一 4×3 礼物宇宙 (中文)](docs/screenshots/hero-zh.png)

### Step 3 · Shortlist & De-Risk Desk (`?tab=shortlist`)
Pre-seeded with context-matched candidates (and updated live as you toggle items in Step 2). Compare candidates side by side across **Budget Fit**, **Deadline Feasibility**, **Personal Effort**, **Missing Info & Redlines**, a **Copyable 1-Line Natural Confirmation Script**, an **Automatic Plan B Pivot** (*"If they already own it or decline → switch immediately to..."*), and a **Short, Honest Card Note Draft**.

![Gift Waymark Shortlist & De-Risk Desk](docs/screenshots/shortlist-desk.png)

### Step 4 · Delivery Checklist & People Archive (`?tab=archive`)
Complete a 6-item pre-gifting delivery checklist (remove price tags, keep exchange receipt, leave reschedule/opt-out room, check transit weight & weather), **1-click log your chosen gift into your local People Archive** (`localStorage` + JSON export), and prevent next-year repeats with quiet background anti-stereotype & past-miss reminders.

---

## Why This Exists

Grounded in Liyuk's essay [`gifting-question-framework`](https://liyuk.com/writing/2025/02/gifting-question-framework/) (*"送礼不是选商品：一套理解关系的提问框架"*), `gift-waymark` keeps three practical human rules front and center:

1. **Person first, category second**: Look at what they actually wear, drink, enjoy, or avoid — never guess from horoscopes, gender buckets, job titles, or price tags.
2. **Confirm before you gamble**: For high-miss categories (foundation shade, perfume, rings, camera lenses, vitamins, non-refundable tickets), use a casual question instead of turning a wrong guess into a rapport test.
3. **Always carry a Plan B**: Every recommendation pairs a natural check script with an immediate fallback if they already own it, decline, or the deadline tightens.

---

## Quickstart (CLI, Python Engine, Local Workbench & MCP)

Zero Python `pip` dependencies (Python `>=3.12` stdlib only); Node `24` + single `typescript` devDependency for rebuilding `docs/index.html`.

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. Run Python unit & integration tests
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. Optional: install editable `waymark` CLI
pip install -e . --no-build-isolation --no-deps
waymark --help
waymark verify

# 3. Explore the 4x3 universe & scenario matcher via CLI
PYTHONPATH=src python3 -m gift_waymark catalog --col food_tea_drink --scenario 48h_emergency
PYTHONPATH=src python3 -m gift_waymark catalog --who special
PYTHONPATH=src python3 -m gift_waymark match --who friend --scenario early_ambiguous

# 4. Run local Read + Proposal-Only MCP stdio server
PYTHONPATH=src python3 -m gift_waymark mcp

# 5. Typecheck strict TypeScript & rebuild standalone zero-CDN docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

---

## Scope Boundaries ("Who Should NOT Use This")

Full verified comparison matrix lives in [`docs/COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md).

- **Groups coordinating Secret Santa / White Elephant draws or anonymous multi-person claims**: Use **Elfster**, **GiftList**, **Giftster**, **Wishes**, or self-hosted **Wishlist (`cmintey/wishlist`)**.
- **Recipients creating wedding/baby registries or cash pools**: Use **GiftList**, **MyRegistry**, or **Giftful**.
- **Shoppers wanting instant 1-click Amazon affiliate links**: Use **DreamGift** or **Cisco Outshift Gift Search**.
- **Professionals needing automated LinkedIn/Gmail/WhatsApp contact sync across thousands of contacts**: Use **Dex**, **Mesh**, or **Monica**.

---

## Contributing & Security

- Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) before submitting PRs or new gift directions to the 4×3 MECE universe.
- See [`SECURITY.md`](./SECURITY.md) for local-first privacy boundaries and vulnerability reporting.

## License

MIT © 2026 [Liyuk](https://github.com/Liyuk)
