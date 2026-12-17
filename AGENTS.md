# AGENTS.md — Operating Contract for `gift-waymark`

`gift-waymark` is a local-first, AI-harness-native relationship clue notebook and 3-track gifting decision workbench.

## 1. Core Architectural Invariants (Never Violate)

1. **Epistemic Clue Separation**: Every clue in `src/gift_waymark/clues.py` is strictly typed as one of `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, or `UnverifiedGuess`. Never treat a casual `MentionedWish` or `UnverifiedGuess` as sufficient authority for high-risk purchases.
2. **Anti-Stereotype Lint**: `lint_clue()` blocks heuristics inferred from gender, zodiac/astrology/birth animal, job title, or price-equals-thoughtfulness. Zodiac/pet/character motifs are permitted **only** when `explicit_personal_motif=True` and `epistemic_tier` is `ConfirmedLiked` or `ObservedInUse` without speculative attribute inference.
3. **Confirm-Before-Surprise Risk Matrix**: High-Gate categories (`skincare_foundation`, `fragrance_scent`, `fitted_apparel_shoes`, `ring`, `camera_lens_digital_gear`, `health_supplements`, `non_refundable_experience`) MUST trigger `Confirm First — Do Not Gamble` unless an exact verified spec (`exact_spec_verified=True` on `ConfirmedLiked`/`ObservedInUse`) exists with no hard-constraint conflict.
4. **Evidence-Gated Three-Track Planner**:
   - **Generic Track**: Single focused everyday pick grounded in verified clues; avoids padded gift packs.
   - **Custom Track**: **Hard-gated on having `>= 1` `SharedMemoryAnchor`** (`DISABLED_INSUFFICIENT_SHARED_MEMORY` when 0 memories exist). Never invent sentimental stories; always check `display_consent` and lead time (`>= 7` days for physical keepsakes).
   - **Experience Track**: Requires confirmed recipient interest (`!= giver hobby only`) and **must attach an explicit `opt_out_clause`**.
5. **Budget Ceiling, Zero Reciprocity & Anti-Fabrication Gate**:
   - Budgets use integer `cents` (`ensure_int_cents`); passing `float` raises `BudgetValidationError`.
   - Offline output (`assert_no_fabricated_commerce`) strictly prohibits synthetic URLs, ASINs, SKUs, or unverified live prices.
6. **Read + Proposal-Only Agent / MCP Boundary**:
   - Diagnostic tools (`get_recipient_dossier`, `evaluate_gift_plan`, `check_confirm_before_surprise`, `draft_clarifying_questions`, `lint_clue_text`) are read-only.
   - `propose_clue_from_chat` clamps agent-extracted clues to `UnverifiedGuess` or `MentionedWish` (`PENDING_HUMAN_CONFIRMATION`) until a distinct human `approver_id` commits via `approve_proposal()`.

## 2. Verification & Build Commands

```bash
# 1. Run full Python 3.12 test suite (zero external pip deps)
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. Run deterministic 5-persona audit & invariant verifier
PYTHONPATH=src python3 -m gift_waymark demo
PYTHONPATH=src python3 -m gift_waymark verify

# 3. Inspect individual recipients, risk gates, or anti-stereotype lint
PYTHONPATH=src python3 -m gift_waymark plan p_partner
PYTHONPATH=src python3 -m gift_waymark risk skincare_foundation --recipient p_partner
PYTHONPATH=src python3 -m gift_waymark lint "Scorpio female"

# 4. Typecheck strict TypeScript frontend & rebuild standalone zero-CDN docs/index.html
npm run typecheck
npm run build:demo

# 5. Browse v2.2.0 4x3 universe, custom cost matrix & scenario matcher
PYTHONPATH=src python3 -m gift_waymark catalog --who partner --col food_tea_drink
PYTHONPATH=src python3 -m gift_waymark catalog --who special
PYTHONPATH=src python3 -m gift_waymark catalog --scenario 48h_emergency
PYTHONPATH=src python3 -m gift_waymark custom-matrix --days 5 --max-rmb 300
PYTHONPATH=src python3 -m gift_waymark match --who friend --scenario early_ambiguous
```

## 3. Repository Boundaries

- Keep Python runtime dependencies at zero (`pyproject.toml` `dependencies = []`).
- Keep `docs/index.html` zero-CDN (no external `<script src>` or `<link>` fonts/styles).
- Keep user-facing UI warm, bilingual (`?lang=zh|en`), and free of robotic compliance jargon while preserving all domain guardrails underneath.
- When modifying catalog/matcher/scenario rules in `src/gift_waymark/catalog.py`, update the matching TypeScript logic in `web/src/engine.ts`, run `npm run build:demo`, and verify both `unittest` and `scripts/capture_screenshots.py` pass.
