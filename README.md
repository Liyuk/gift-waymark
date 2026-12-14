# `gift-waymark`

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20Zero--Dep-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict%20Zero--CDN-3178c6.svg)](./tsconfig.json)

**A bilingual (`中文 / EN`), human-first gift guide & local-first memo workbench built to solve the three real pain points of thoughtful gifting:** not knowing *what* actually makes a good gift, not knowing *which* option fits *this* person right now, and not knowing *how much money, lead time, and personal effort* custom gifts really take.

**[Live Interactive Workbench (GitHub Pages)](https://liyuk.github.io/gift-waymark/)** · **[中文主页 (`?lang=zh`)](https://liyuk.github.io/gift-waymark/?tab=catalog&lang=zh)** · **[中文文档](./README.zh-CN.md)** · **[Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md)** · **[Project Story](./docs/PROJECT_STORY.md)** · **[v2.0.0 Release](https://github.com/Liyuk/gift-waymark/releases/tag/v2.0.0)**

---

## What v2.0.0 Solves (4 Bilingual Tabs)

### 1. Gift Idea Catalog (`?tab=catalog&lang=en` / `?tab=catalog&lang=zh`)
*Solves Pain #1: "I don't even know what kinds of things make good gifts."*  
Browse **44 concrete, grounded gift directions** across **Everyday Goods** (bouquets, tea, single-origin coffee, snacks, massagers, gold/silver/pearls, Jellycat & museum merch, scarves, plus clear red flags against blind foundation, perfume, camera lenses, rings, and vitamins), **Custom Keepsakes**, and **Shared Experiences** — with instant filters for **Who × Budget × Type × Safety**.

![Gift Waymark Gift Idea Catalog (EN)](docs/screenshots/hero.png)

![Gift Waymark 礼物灵感库 (中文)](docs/screenshots/hero-zh.png)

### 2. 30-Second Quick Gift Matcher (`?tab=matcher&lang=zh`)
*Solves Pain #2: "I don't know what fits this specific person best."*  
Pick a saved person or custom relationship, set budget and days left, choose what fits right now (*Practical everyday* / *Meaningful keepsake* / *Lacks nothing — shared time*), and tap known preferences & hard limits. Instantly outputs **3 clear directions (Everyday / Custom / Experience)** with plain-language **why it fits**, **how to ask naturally without spoiling the surprise**, and a **short, non-cringey card note draft**.

![Gift Waymark 30-Second Quick Gift Matcher](docs/screenshots/quick-matcher.png)

### 3. Custom Gift Cost & Effort Matrix (`?tab=custom&lang=zh`)
*Solves Pain #3: "I want to make something personal, but don't know the options, cost, lead time, or effort."*  
Filter **17 custom gift formats** — from same-day postcards, letters, ticket-stub pages, AI-melody + hand-written songs, and vibe-coded mini websites (`¥0–¥150` / `$0–$22`) to low-sugar birthday cakes, birth-date newspapers, curated short photo albums, shared-city puzzles, pet portraits, oil paintings, and custom-motif jewelry (`¥300–¥1,200` / `$45–$180`, `3+ weeks`) — with live **"Days Left × Budget × Effort × Materials"** filtering and honest pitfall warnings.

![Gift Waymark Custom Gift Cost & Effort Matrix](docs/screenshots/custom-cost-matrix.png)

### 4. Local-First People & Gift Memo (`?tab=memo`)
Save everyday clues (*gold vs. silver, shoe size, dislikes, allergies, what you gave last year and how they reacted*) right in `localStorage` with 1-click JSON backup export, seeded with 5 realistic demo people. Quiet background checks warn gently against repeat misses and zodiac/gender/job-title guesswork.

---

## Why This Exists

Grounded in Liyuk's essay [`gifting-question-framework`](https://liyuk.com/writing/2025/02/gifting-question-framework/) (*"送礼不是选商品：一套理解关系的提问框架"*), `gift-waymark` keeps three practical human rules front and center without any robotic jargon or affiliate shopping links:

1. **Person first, category second**: Look at what they actually wear, drink, enjoy, or avoid — never guess from horoscopes, gender buckets, job titles, or price tags.
2. **Confirm before you gamble**: For high-miss categories (foundation shade, perfume, rings, camera lenses, vitamins, non-refundable tickets), use a casual question instead of turning a wrong guess into a rapport test.
3. **Three distinct tracks**: **Everyday** solves daily utility without bloated gift baskets; **Custom** carries real two-person context (or stays an honest handwritten card when none exists); **Experience** shares unhurried time when they lack nothing, always leaving room to reschedule or say "no."

---

## Quickstart (CLI, Python Engine, Local Workbench & MCP)

Zero Python `pip` dependencies (Python `>=3.12` stdlib only); Node `24` + single `typescript` devDependency for rebuilding `docs/index.html`.

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. Run Python unit & integration tests (19 tests)
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. Browse catalog, custom cost matrix, quick matcher, and invariant checks via CLI
PYTHONPATH=src python3 -m gift_waymark catalog --who partner
PYTHONPATH=src python3 -m gift_waymark custom-matrix --days 5 --max-rmb 300
PYTHONPATH=src python3 -m gift_waymark match --who friend --fit experience
PYTHONPATH=src python3 -m gift_waymark verify

# 3. Run local Read + Proposal-Only MCP stdio server
PYTHONPATH=src python3 -m gift_waymark mcp

# 4. Typecheck strict TypeScript & rebuild standalone zero-CDN docs/index.html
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

## License

MIT © 2026 [Liyuk](https://github.com/Liyuk)
