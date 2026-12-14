# `gift-waymark`

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20Zero--Dep-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict%20Zero--CDN-3178c6.svg)](./tsconfig.json)

**Person-first relationship clue notebook & 3-track gifting decision workbench:** epistemic clue grading (`ConfirmedLiked` / `ObservedInUse` / `MentionedWish` / `HardConstraint` / `UnverifiedGuess`), deterministic **Anti-Stereotype Lint**, **Confirm-Before-Surprise Risk Matrix**, evidence-gated **`Generic` / `Custom` / `Experience`** planning, and a **zero-CDN strict TypeScript** interactive workbench + scoped Read/Proposal-Only MCP server.

**[Live Interactive Workbench (GitHub Pages)](https://liyuk.github.io/gift-waymark/)** · **[中文文档](./README.zh-CN.md)** · **[Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md)** · **[Project Story](./docs/PROJECT_STORY.md)** · **[v1.0.0 Release](https://github.com/Liyuk/gift-waymark/releases/tag/v1.0.0)**

---

## Interactive Workbench Tour

### 1. Three-Track Decision Planner (`?tab=planner`)
*Select a recipient, adjust budget cap and days left, and inspect `Generic`, memory-gated `Custom`, and opt-out-protected `Experience` directions with cited clue/memory IDs, Confirm-First warnings, and a grounded card-note draft.*

![Gift Waymark Three-Track Decision Planner](docs/screenshots/hero.png)

### 2. Person Clue Ledger & Live Anti-Stereotype Validator (`?tab=clues`)
*Grade clues epigenetically, inspect `display_consent` on `SharedMemoryAnchor` records, or test adversarial inputs like `"Scorpio female"` and `"Guessed foundation"` to see Anti-Stereotype Lint and Risk Gates trigger live.*

![Person Clue Ledger and Live Anti-Stereotype Validator](docs/screenshots/clue-ledger.png)

### 3. Confirm-Before-Surprise Risk Matrix (`?tab=risk`)
*Deterministic category sensitivity matrix (`High-Gate`, `Moderate`, `Low`) surfacing exact low-awkwardness confirmation prompts and surprise-preserving fallback pivots (such as assisted shopping or makeup sessions instead of guessing foundation shade).*

![Confirm-Before-Surprise Risk Matrix](docs/screenshots/risk-matrix.png)

---

## Why This Exists

Most gifting tools treat gifting as either a **recipient-authored wishlist** (`Wishlist`, `GiftList`, `Giftster`, `Wishes`) or an **affiliate-driven AI product finder** (`DreamGift`, `Elfster`, `GiftList Genie`). Both paradigms break down when you actually care about getting a gift right for someone who has not sent you a shopping link:

- **Flat CRM notes** (`Monica`, `Giftmanager`, `Dex`) lump *"she explicitly asked for gold studs"* together with *"I'm guessing her perfume scent"* or *"Scorpio zodiac candle"*.
- **AI shopping chatbots** treat unverified guesses as solid inputs, rely on gender/zodiac/job-title heuristics, and jump straight to clickable affiliate SKUs.

`gift-waymark` operationalizes Liyuk's [`gifting-question-framework`](https://liyuk.com/writing/2025/02/gifting-question-framework/) and [`gift-planning`](https://github.com/Liyuk/skills/blob/main/skills/gift-planning/SKILL.md) skill into deterministic Python rules so humans and AI coding harnesses share the same epistemic guardrails.

```mermaid
flowchart LR
    Clues["Person Clues & Constraints\n(Confirmed / Observed / Mentioned / HardConstraint / Guess)"] --> Lint["Anti-Stereotype Lint\n(Reject Gender, Zodiac, Job-Title & Price Proxies)"]
    Lint --> Risk["Confirm-Before-Surprise Matrix\n(High-Gate Spec Checks & Fallback Pivots)"]
    Risk --> Tracks["Evidence-Gated 3-Track Planner"]
    Tracks --> G["Generic Track\n(Single Everyday Fit)"]
    Tracks --> C["Custom Track\n(Hard-Gated on >=1 Shared Memory)"]
    Tracks --> E["Experience Track\n(Interest + Schedule + Opt-Out Room)"]
    Tracks --> Card["Grounded Card Note & Offline Checklist\n(0 Fabricated SKUs or URLs)"]
    Tracks --> MCP["Scoped Read + Proposal-Only MCP\n(Clamps AI Clues to UnverifiedGuess)"]
```

---

## Five Core Differentiators

1. **Typed Person-First Clue & Shared-Memory Notebook (`src/gift_waymark/clues.py`)**
   - Zero-dependency SQLite store separating `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, and `UnverifiedGuess`.
   - Tracks `SharedMemoryAnchor` records (`ticket_stub`, `trip_log`, `inside_joke`, `pet_moment`) with explicit `display_consent` (`yes` | `private_only` | `unknown`).
   - **Anti-Stereotype Lint**: Blocks heuristics inferred from gender, zodiac/birth animal, job title, or price-equals-thoughtfulness (while preserving explicitly confirmed personal collectible motifs).
2. **Deterministic Confirm-Before-Surprise Risk Matrix (`src/gift_waymark/risk.py`)**
   - Flags `High-Gate` personal categories (`skincare_foundation`, `fragrance_scent`, `fitted_apparel_shoes`, `ring`, `camera_lens_digital_gear`, `health_supplements`, `non_refundable_experience`) with **`Confirm First — Do Not Gamble`** unless an exact verified spec (`exact_spec_verified=True`) exists.
   - Emits **low-awkwardness confirmation questions** and **surprise-preserving fallback pivots** (keeping surprise in timing, card, wrapping, or co-selection rather than blind guessing).
3. **Evidence-Gated Three-Track Planner (`src/gift_waymark/planner.py`)**
   - **Generic Track**: Matches verified everyday habits within integer-cent budget caps (and workplace compliance limits), avoiding bloated gift packs.
   - **Custom Track**: **Hard-gated on having `>= 1` `SharedMemoryAnchor`** (`DISABLED_INSUFFICIENT_SHARED_MEMORY` when `0` memories exist — refusing hollow engraved trinkets or fabricated nostalgia).
   - **Experience Track**: Elevated when `lacks_nothing=True`, verifying recipient interest (`!= giver hobby only`) and attaching a mandatory **`opt_out_clause`**.
   - **Anti-Fabrication Gate**: Refuses to invent SKUs, ASINs, or live retail URLs offline; composes brief card notes citing only real clue and memory IDs.
4. **Deterministic 5-Persona Synthetic Dataset (`Seed = 20261214`), CLI & Scoped MCP (`demo_data.py`, `cli.py`, `mcp_server.py`)**
   - Five contrasting personas (`Partner`, `Best Friend`, `Tech Mentor`, `Mom`, `Colleague`) demonstrating real constraints (lily pollen allergy, minimalist anti-clutter, `$50` workplace compliance limit + `0` shared memories, low-sugar + no-supplement rule, non-drinker + Scorpio zodiac rejection).
   - Local JSON-RPC 2.0 `stdio` MCP server exposing 5 read-only diagnostic tools plus 2 proposal-only tools (`propose_clue_from_chat` clamps AI inferences to `UnverifiedGuess` until human approval).
5. **Minimalist 4-Tab Zero-CDN TypeScript Workbench (`web/`, `scripts/build_demo.py`, `docs/index.html`)**
   - Compiled with strict TypeScript (`strict`, `noImplicitAny`, `noUnusedLocals`, `noUnusedParameters`) into a standalone `docs/index.html` with 4 switchable themes (`Waymark Paper Light`, `Linear Dark`, `Warm Print Ledger`, `E-Ink Monochrome`).

---

## Quickstart

Zero Python `pip` dependencies (Python `>=3.12` stdlib only); Node `24` + single `typescript` devDependency for rebuilding `docs/index.html`.

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. Run Python unit & integration tests (15 tests)
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. Run 5-persona audit & domain invariant verification
PYTHONPATH=src python3 -m gift_waymark demo
PYTHONPATH=src python3 -m gift_waymark verify

# 3. Inspect individual plans, risk gates, and anti-stereotype lint
PYTHONPATH=src python3 -m gift_waymark plan p_mentor
PYTHONPATH=src python3 -m gift_waymark risk skincare_foundation --recipient p_partner
PYTHONPATH=src python3 -m gift_waymark lint "Scorpio female"

# 4. Run local Read + Proposal-Only MCP stdio server
PYTHONPATH=src python3 -m gift_waymark mcp

# 5. Typecheck strict TypeScript & rebuild standalone zero-CDN docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

---

## Competitor Snapshot & Scope Boundaries

Full verified 2026-12 comparison matrix lives in [`docs/COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md).

| System | Paradigm | Epistemic Clue Grading | Anti-Stereotype & Risk Matrix | Memory-Gated Custom & Opt-Out Experience | Local-First / AI Harness |
| --- | --- | --- | --- | --- | --- |
| **Monica** (`AGPL-3.0`, `26,030`★) | Self-hosted Personal CRM | Flat text `gift_ideas` | None | None | OSS + `236`-tool OAuth MCP |
| **Wishlist** (`MIT`, `721`★) | Self-hosted Recipient Wishlist | Recipient wishlists only | None | None | Self-hosted Docker, no MCP |
| **Giftmanager** (`MIT`, `252`★) | Self-hosted Family Ideas Tracker | Flat text + link + price | None | None | Self-hosted Python, no MCP |
| **Elfster / GiftList / Wishes / DreamGift** | Ad / Affiliate Consumer SaaS | None (SKU & affiliate funnels) | Uses zodiac / gender / age buckets | None | Hosted cloud / remote wishlist MCP |
| **Dex** (`$12–$40/mo`) | Professional Networking CRM | Auto-synced chat snippets | None | None | Cloud SaaS + MCP + Skill |
| **`gift-waymark` (MIT)** | **Giver-Side Decision Workbench** | **5-Tier Graded Clues + Anchors** | **Anti-Stereotype Lint + Confirm-First Gate** | **`>=1` Memory Gate + Mandatory Opt-Out** | **Local SQLite + Read/Propose MCP + `SKILL.md`** |

### Who Should NOT Use This

- **Groups coordinating Secret Santa / White Elephant draws or anonymous multi-person gift claims**: Use **Elfster**, **GiftList**, **Giftster**, **Wishes**, or self-hosted **Wishlist (`cmintey/wishlist`)**.
- **Recipients creating wedding/baby registries or cash pools**: Use **GiftList**, **MyRegistry**, or **Giftful**.
- **Shoppers wanting instant 1-click Amazon links by gender & age**: Use **DreamGift** or **Cisco Outshift Gift Search**.
- **Professionals needing LinkedIn/Gmail/WhatsApp contact sync across thousands of contacts**: Use **Dex**, **Mesh**, or **Monica**.

---

## License

MIT © 2026 [Liyuk](https://github.com/Liyuk)
