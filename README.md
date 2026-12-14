# Gift Waymark · Person-First Gifting Advisor

**Stop guessing gifts from horoscopes or shopping lists — get 3 tailored directions, natural ask scripts, and a printable stationery card in 30 seconds.**

> **[✨ Open Web App (Zero Install · Works on Phone & Desktop) →](https://liyuk.github.io/gift-waymark/)**  
> **[中文主页 (`?lang=zh`)](https://liyuk.github.io/gift-waymark/?tab=matcher&lang=zh)** · **[中文说明](./README.zh-CN.md)** · **[Share Kit](./docs/SHARE_KIT.md)** · **[Project Story](./docs/PROJECT_STORY.md)**

100% local in your browser. Zero ads, zero affiliate links, zero tracking, zero sign-up.

---

## What You Can Do in 30 Seconds

### 1. 30-Second Person-First Gift Matcher
Pick who you're gifting, your budget, days left, and what fits them right now (*Practical upgrade*, *Meaningful keepsake*, or *Lacks nothing — shared time*). Instantly get **3 clear directions (Everyday / Custom / Experience)**, **how to ask naturally without spoiling the surprise**, a **non-cringey card note**, and a **1-click 3:4 stationery PNG gift card** (zero prices printed).

![Gift Waymark 30-Second Matcher (EN)](docs/screenshots/hero.webp)

### 2. Two-Player No-Spoiler Hint Loop (`#quiz=` & `#profile=`) & 3-Question Gifting Quiz
- **💌 Ask Without Spoiling (`#quiz=`)**: Send a 10-second, 3-question link (*drink vibe, gold/silver/minimalist, what collects dust*). When they tap through, they get a reply link back to you — no awkward interrogation.
- **📋 My Gifting Guide (`#profile=`)**: Build your own "Please gift / Please skip" cheat-sheet link or 3:4 PNG card to share with friends or a partner.
- **🎯 3-Question Gifting Quiz**: Test your gifting instincts and export a shareable 3:4 PNG result poster.

### 3. 44 Grounded Ideas, 17 Custom Lead-Time Traffic Lights & Local Memo
- **🎁 44 Grounded Gift Ideas**: Filter by **Who × Budget × Type × Safety** — from tea, single-origin coffee, and fine gold/silver to clear red flags against blind foundation shades, perfume, rings, or camera lenses.

![44 Grounded Gift Ideas](docs/screenshots/quick-matcher.webp)

- **🛠️ 17 Custom Gift Lead-Time Traffic Lights**: Instantly see what's **🟢 Same-Day (`0–1d`)**, **🟡 3–5 Days Ahead**, or **🔴 1–3 Weeks Ahead**, with real cost ranges, effort levels, and quick fallbacks when you're short on time.

![17 Custom Gift Lead-Time & Cost Guide](docs/screenshots/custom-cost-matrix.webp)

- **📒 Local People & Gift Memo**: Save metal tone, shoe size, allergies, shared memories, and past gift reactions in `localStorage` with 1-click JSON backup.

---

## Why It Works

Grounded in Liyuk's essay [`gifting-question-framework`](https://liyuk.com/writing/2025/02/gifting-question-framework/) (*"Gifting isn't picking products — it's a framework for understanding a relationship"*):

1. **Person first, category second**: Look at what they actually wear, drink, enjoy, or avoid — never guess from horoscopes, gender buckets, job titles, or price tags.
2. **Confirm before you gamble**: For high-miss categories (foundation shade, perfume, rings, camera lenses, vitamins, non-refundable tickets), use a casual question instead of turning a wrong guess into a rapport test.
3. **Three distinct tracks**: **Everyday** solves daily utility without bloated gift baskets; **Custom** carries real two-person context (or stays an honest handwritten card when none exists); **Experience** shares unhurried time when they lack nothing, always leaving room to reschedule or say "no."

---

## Scope Boundaries ("Who Should NOT Use This")

Full verified comparison matrix lives in [`docs/COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md).

- **Groups coordinating Secret Santa / White Elephant draws or anonymous multi-person claims**: Use **Elfster**, **GiftList**, **Giftster**, **Wishes**, or self-hosted **Wishlist (`cmintey/wishlist`)**.
- **Recipients creating wedding/baby registries or cash pools**: Use **GiftList**, **MyRegistry**, or **Giftful**.
- **Shoppers wanting instant 1-click Amazon affiliate links**: Use **DreamGift** or **Cisco Outshift Gift Search**.
- **Professionals needing automated LinkedIn/Gmail/WhatsApp contact sync across thousands of contacts**: Use **Dex**, **Mesh**, or **Monica**.

---

## For Developers & AI Harness Integration

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20Zero--Dep-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict%20Zero--CDN-3178c6.svg)](./tsconfig.json)

Underneath the warm UI, `gift-waymark` is a zero-dependency Python `>=3.12` stdlib engine + strict TypeScript standalone zero-CDN bundle (`docs/index.html`) with 6 enforced domain invariants:

1. **Epistemic Clue Separation**: `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, `UnverifiedGuess`.
2. **Anti-Stereotype Lint**: Blocks heuristics inferred from gender, zodiac/astrology, job title, or price-equals-thoughtfulness.
3. **Confirm-Before-Surprise Risk Matrix**: High-Gate categories require `exact_spec_verified=True` on `ConfirmedLiked`/`ObservedInUse` or trigger `Confirm First — Do Not Gamble`.
4. **Evidence-Gated Three-Track Planner**: Custom track hard-gated on `>= 1` `SharedMemoryAnchor`; Experience track requires explicit `opt_out_clause`.
5. **Budget Ceiling & Anti-Fabrication Gate**: Integer-cent budgets (`ensure_int_cents`), workplace caps, and strict prohibition of synthetic URLs/ASINs/SKUs (`assert_no_fabricated_commerce`).
6. **Read + Proposal-Only MCP Boundary**: Diagnostic tools are read-only; `propose_clue_from_chat` clamps agent-extracted clues to `UnverifiedGuess` (`PENDING_HUMAN_CONFIRMATION`) until a distinct human `approver_id` commits via `approve_proposal()`.

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. Run Python unit & integration tests (zero external pip deps)
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. Run deterministic 5-persona audit, invariant verifier & CLI tools
PYTHONPATH=src python3 -m gift_waymark demo
PYTHONPATH=src python3 -m gift_waymark verify
PYTHONPATH=src python3 -m gift_waymark catalog --who partner
PYTHONPATH=src python3 -m gift_waymark custom-matrix --days 5 --max-rmb 300
PYTHONPATH=src python3 -m gift_waymark match --who friend --fit experience

# 3. Run local Read + Proposal-Only MCP stdio server
PYTHONPATH=src python3 -m gift_waymark mcp

# 4. Typecheck strict TypeScript & rebuild standalone zero-CDN docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

## License

MIT © 2026 [Liyuk](https://github.com/Liyuk)
