# Competitive Landscape & Architecture Positioning: `gift-waymark`

> **Verification Date:** 2026-12-14  
> **Primary Method Sources:**  
> - [`gifting-question-framework`](https://liyuk.com/writing/2025/02/gifting-question-framework/) (*"送礼不是选商品：一套理解关系的提问框架"*)  
> - [`Liyuk/skills` → `gift-planning/SKILL.md`](https://github.com/Liyuk/skills/blob/main/skills/gift-planning/SKILL.md)

---

## 1. Core Thesis & Non-Goals

Thoughtful gifting breaks down when treated as a **catalog shopping problem** (*"买贵的不如买对的"* / *"look at the person first, not the SKU"*). `gift-waymark` formalizes Liyuk's essay and `gift-planning` skill into an **epistemic and relational decision engine** bound by six constraints:

1. **Person-First, Occasion-Second, Category-Third**: Start from the relationship, deadline, delivery region, and real clues — never from price tiers or generic "top gift" roundups. Ask only targeted follow-up questions that change the branch decision.
2. **Epistemic Clue Separation**: Separate `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, and `UnverifiedGuess` rather than storing flat text notes.
3. **Zero Demographic, Gender, or Zodiac Stereotyping**: Explicitly reject gender, job-title, price-equals-thoughtfulness, and zodiac/birth-animal preference inference (zodiac/pet motifs are allowed only as an explicitly observed/confirmed personal motif).
4. **Confirm-Before-Surprise Rule**: High-miss personal categories (**skincare/foundation shade, fragrance/scent, fitted apparel/shoes, rings, camera lenses/digital peripherals, health supplements, non-refundable bookings**) trigger **`Confirm First — Do Not Gamble`** unless exact verified specs exist. Preserve surprise in **handwritten cards, timing, wrapping, or co-selection**, not blind guessing.
5. **Evidence-Gated Three-Track Planner**:
   - **Generic Track**: Single focused everyday item backed by verified preferences, avoiding bloated gift baskets.
   - **Custom Track**: **Hard-gated on having `>= 1` `SharedMemoryAnchor`** — refuses to fabricate sentiment or suggest hollow engraved trinkets when zero two-person memories exist, while enforcing `display_consent` and lead time.
   - **Experience Track**: Prioritized when `lacks_nothing=True`, gated on confirmed recipient interest (`!= giver hobby only`) and **attaching an explicit `opt_out_clause`**.
6. **Budget Ceiling, Zero Reciprocity Pressure & Offline Anti-Fabrication Gate**: Integer-cent caps (`budget_cap_cents` + workplace compliance caps), grounded card drafts citing only verified IDs, and strict prohibition of synthetic retail URLs, prices, or SKUs when offline.

---

## 2. Competitor Comparison Matrix (Verified 2026-12-14)

All GitHub metrics (`stargazers_count`, `license`, `language`, `pushed_at`), pricing pages, privacy policies, and live product pages below were verified on **2026-12-14** via `gh api` and live product inspection.

| Name & URL | License / Pricing (2026-12) | Verified 2026-12 Stars / Traction | Core Positioning | Architecture & Deployment Friction | Privacy / Data Boundary | AI Integration | Real Strengths | Real Limitations |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Monica**<br>https://github.com/monicahq/monica<br>https://www.monicahq.com/en/ | **AGPL-3.0** OSS (`$0` self-hosted); Hosted Cloud **$9/mo**, **$90/yr**, or **$250** lifetime | **26,030** GitHub stars (`PHP`, pushed `2026-12-14`); `monicahq/chandler` archived | Open-source single-user personal CRM & life database | Laravel/PHP monolith + DB + `docker run monica` | Self-hostable (`0` third-party ads/trackers); full export/import | Zero built-in AI; ships Streamable HTTP **MCP server** (`/mcp`, **236** tools) + JSON API | Best OSS privacy & self-hosting posture; contact templates include allergies, dietary prefs, `gift_ideas`, `outing_ideas`; `90-day` MCP audit log | Models `gift_ideas` / `outing_ideas` as flat repeater text + links; **zero** epistemic clue grading, no risk gate, no 3-track curation; OAuth MCP lacks per-vault read/proposal scoping |
| **Wishlist**<br>https://github.com/cmintey/wishlist | **MIT** OSS (`$0`, self-hosted) | **721** GitHub stars (`TypeScript`, pushed `2026-12-14`) | Self-hosted universal family wishlist & registry replacement | Single Docker image + SvelteKit + Prisma + SQLite | 100% self-hosted in local SQLite; zero ads/affiliates | None (no LLM, no MCP) | Clean MIT self-hosted UI; multi-group family isolation; anonymous claim/purchased locks; PWA | **Recipient-authored** paradigm — breaks when recipient won't write a wishlist or lacks nothing; zero giver clue ledger or risk gating |
| **Giftmanager**<br>https://github.com/icbestCA/giftmanager | **MIT** OSS (`$0`, self-hosted) | **252** GitHub stars (`Python` / Flask + Jinja, pushed `2026-12-13`) | Self-hosted family tracker supporting *ideas for others*, past gifts & Secret Santa | Single Docker image + Flask/Gunicorn + local `./data` | Self-hosted, Argon2 password hashing, OIDC login, zero ads | None (no LLM, no MCP, no skill) | **Python-native**; genuinely models *giver-authored ideas for other people*, tracks past gifts, avoids duplicates | Flat CRUD idea list (`description + link + price`) — zero epistemic source/status, zero stereotype/risk checks, no 3-track model |
| **Elfster**<br>https://www.elfster.com | Proprietary SaaS; **100% free** (display ads + retail affiliate links) | Claims **47M+** gift givers across `50+` countries | Mass-market Secret Santa / White Elephant / Yankee Swap generator + guides | Cloud Web + iOS + Android + browser extension | Closed US SaaS; ad operations & merchandising tracking | Algorithmic "Most Wished" & demographic guides; no user MCP | Unmatched group-exchange rules (exclusions, Yankee Swap, anonymous Q&A) | **Opposite of person-first gifting** — pushes ad merchandising & explicit zodiac/gendered stereotypes (*"9 Sagittarius Gifts"*, *"Gifts for Her/Him"*) |
| **GiftList**<br>https://giftlist.com | Proprietary SaaS; **Free forever** (Amazon Associates, `20,000+` store commissions, `Sponsored` placements) | Claims **10M+** gifts saved, **4.9★** (`3K+` ratings) | Universal wishlist & registry + Secret Santa (`≤100`) + cash funds + **Genie AI** + **Claude MCP** | Cloud SaaS + hosted OAuth remote MCP (`mcp.giftlist.com/mcp`) | Closed US SaaS; **Genie** product rankings reflect **affiliate commissions & Sponsored placements** | **Genie** conversational finder + **Remote MCP server** for Claude & ChatGPT | Consumer AI/MCP distribution; zero-fee group cash funds; guest reservations | Commercial incentive misalignment; filters by **Gender & Age**; SKU lists rather than epistemic clues or opt-out experiences |
| **Wishes**<br>https://wishes.app | Proprietary freemium SaaS; Free up to **3 wishlists**, **Plus $9.99/yr** + Amazon/Skimlinks affiliates | Claims **61,000** wishlists made, **4.6★** App Store | Minimalist universal wishlist & Secret Santa with native ChatGPT/Claude MCP | Web + iOS + Android + remote MCP (`api.wishes.app/mcp`) | EU/Danish GDPR company; zero ad cookies; affiliate referrals on clicks | **Remote MCP server** for Claude & ChatGPT + mobile `Snap a wish` | Clean GDPR posture, zero display ads, polished Claude MCP workflow | Purely wishlist-centric; booked state visible to list owner; zero giver-side epistemic tracking or risk matrix |
| **DreamGift**<br>https://dreamgift.ai | Proprietary SaaS; **$0** to user (100% Amazon Associates commissions) | Featured in NYT, Fast Company, Product Hunt (`~7K` est. monthly visits) | Zero-signup conversational AI gift shopper ("Bliss") returning Amazon links | Cloud web app + ChatGPT integration; ephemeral chat | Closed SaaS; zero persistent recipient vault; Amazon affiliate funnel | **Bliss** conversational chatbot (`42+` occasions, `40+` recipient types) | Zero friction; broad cultural occasion coverage | **Amazon-only catalog lock-in**; organizes by `"Gifts for Him / Her"`; **no persistent clue memory**, **no epistemic grading**, blindly forces SKUs |
| **Dex**<br>https://getdex.com | Proprietary SaaS; **no free plan** (`$12/mo`–`$40/user/mo`) | Claims **30,000+** users | Subscription "digital rolodex" & networking CRM synced to LinkedIn/Gmail/WhatsApp | Cloud SaaS + automated message sync + research credits | US cloud; SOC 2 / ISO 27001 providers; no self-hosting | **Dex Copilot**, **Hosted Remote MCP** (`12` tools), **Dex AI Skill** | Automated message/calendar recall + dual **MCP + Skill** pattern | Built for networking (`2,500–9,000` LinkedIn connections), `$144–$240+/yr` paywall; auto-logs snippets without truth-tagging or gifting risk rules |
| **`gift-waymark` (MIT)** | **MIT** OSS (`$0`, local-first SQLite + zero-CDN static HTML) | **New v1.0.0** (`Python 3.12` stdlib + Strict `TypeScript`) | **Person-first clue notebook & 3-track gifting decision workbench** | Zero pip deps; single `index.html`; `stdio` MCP + CLI + `SKILL.md` | **100% local**, zero ads, zero affiliate links, zero cloud telemetry | **Read + Proposal-Only MCP** (`Clamped UnverifiedGuess`) + **`SKILL.md`** | **Epistemic clue grading, Anti-Stereotype Lint, Confirm-Before-Surprise Matrix, Memory-Gated Custom Track, Opt-Out Experience Track, Zero-Fabrication Gate** | Single-giver decision workbench only — intentionally no multi-user Secret Santa draws, no live retail price/stock scraping |

### Extended Field Notes (Verified 2026-12)

- **Giftster (`https://www.giftster.com`)**: `3.75M` members, family groups & parent-managed kids' lists, strictly recipient-authored wishlists + affiliate ads.
- **Giftful (`https://giftful.com`)**: Universal wishlist + creator gift guides + `BestPrice` affiliate tracker.
- **Mesh (`https://me.sh`, formerly Clay)**: Joined Automattic (June 2025), rebranded March 2026; executive network CRM (`$0–$40/seat/mo`).
- **Pønskelisten (`aunefyren/poenskelisten`, `219`★, GPL-3.0, Go)**: Self-hosted wishlist with group chip-in & OAuth MCP (`mcp_enabled`).
- **Wishthis (`wishthis/wishthis`, `310`★, AGPL-3.0, JS)**: Self-hosted wishlist (notably injects a non-disableable `amazon.de` affiliate tag).
- **Kindred (`pike00/Kindred`, `12`★, Python FastAPI)**: Self-hosted CRM logging past gifts without clue confidence or decision rules.
- **Cisco Outshift Gift Search (`outshift.cisco.com`, Apache-2.0, Dec 2026)**: Multi-agent ACP retail SKU/price/stock scout (`/gift-search` skill + Node UI), optimizing retailer search without epistemic clue grading or Confirm-Before-Surprise gates.

---

## 3. Three Structural Voids Addressed by `gift-waymark`

1. **Wishlist / Affiliate Funnel Trap vs. Giver-Side Epistemic Discipline**: Recipient wishlists fail when close friends, partners, mentors, or parents do not send a shopping link or "lack nothing." AI gift finders (`DreamGift`, `GiftList Genie`, `giftcompass.io`) treat unverified guesses as truth and push affiliate SKUs immediately. `gift-waymark` grades every clue from `ConfirmedLiked` down to `UnverifiedGuess`.
2. **Demographic Stereotyping vs. Risk-Gated Three-Track Reasoning**: Platforms like `Elfster`, `DreamGift`, and `GiftList` filter by zodiac, `"For Him/Her"`, or age buckets. `gift-waymark` rejects stereotypes in code and routes high-miss categories through `Confirm First — Do Not Gamble`, separating `Generic`, memory-gated `Custom`, and opt-out-protected `Experience`.
3. **Passive CRM Vaults vs. Enforceable Agent Harness Invariants**: Existing MCP servers (`Monica`, `GiftList`, `Wishes`, `Dex`) are passive CRUD endpoints without domain guardrails. `gift-waymark` pairs a zero-dep Python 3.12 engine with a scoped Read + Proposal-Only MCP server where agent-extracted clues default to `UnverifiedGuess` until human confirmation.

---

## 4. "Who Should NOT Use This" Honesty Mapping

- **Groups coordinating Secret Santa / White Elephant draws or multi-person gift claims**: Use **Elfster**, **GiftList**, **Giftster**, **Wishes**, or self-hosted **Wishlist (`cmintey/wishlist`)** / **Pønskelisten**. `gift-waymark` is a *single-giver decision workbench*, not a multi-user claim registry.
- **Recipients building wedding/baby registries or pooling group cash funds**: Use **GiftList**, **MyRegistry**, or **Giftful**.
- **Shoppers wanting instant "1-click Amazon links by gender & age under $50"**: Use **DreamGift**, **GiftList Genie**, or **Cisco Outshift Gift Search**. `gift-waymark` intentionally slows down blind SKU shopping when specs are unconfirmed and refuses to fabricate live retail links offline.
- **Professionals needing automated LinkedIn/Gmail/WhatsApp contact sync**: Use **Dex**, **Mesh**, or **Monica** as your general CRM.
- **Users unwilling to record 2–3 honest clues or ask one clarifying question**: Person-first gifting cannot rescue zero-context guesswork.

---

## 5. Naming Verification & Collision Audit (2026-12-14)

The exploratory working title `gift-compass` collided directly with two active 2026 commercial affiliate/wishlist web apps (`giftcompass.io` and `gift-compass.com` / `giftcompass.uk`), `thegiftcompass.com`, `13` GitHub repositories (`Acorn2/gift-compass`, `Integral-07/GiftCompass_backend`, etc.), and Hypixel SkyBlock wiki traffic.

Switching to **`gift-waymark`** verified **zero collisions across every surface**:
- **GitHub repository search (`in:name`)**: `0` matches
- **PyPI (`/pypi/gift-waymark/json`)**: `404` (unclaimed)
- **npm (`/gift-waymark`)**: `404` (unclaimed)
- **Web / product search**: `0` competing apps or brand collisions

Semantically, a **waymark** is a verified marker placed along real terrain rather than a spinning guess — matching how `gift-waymark` navigates from verified clues and shared memories toward `Generic`, `Custom`, or `Experience` directions.
