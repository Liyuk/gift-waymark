---
name: gift-waymark
description: Person-first gifting decision workbench — grade clues epistemically, catch gender/zodiac/job-title stereotypes, enforce Confirm-Before-Surprise gates, plan across Generic / Custom / Experience tracks, and stage proposal-only clues for human confirmation.
---

# Gift Waymark Skill

Read [`AGENTS.md`](./AGENTS.md) before modifying Python domain logic or the TypeScript workbench.

## Safe Read / Analyze Tools (`risk_level: safe`)

Run via local CLI or `WaymarkMCPServer` (`PYTHONPATH=src python3 -m gift_waymark mcp`):

1. `get_recipient_dossier(recipient_id)` — Inspect graded clues (`ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, `UnverifiedGuess`), `SharedMemoryAnchor` records (`display_consent`), and past gift retrospectives.
   - CLI: `PYTHONPATH=src python3 -m gift_waymark clues --recipient p_partner`
2. `evaluate_gift_plan(recipient_id, occasion_id?, budget_cap_cents?, days_until_occasion?)` — Run the evidence-gated 3-track planner (`Generic`, `Custom` gated on `>= 1` shared memory, `Experience` with mandatory `opt_out_clause`), workplace cap enforcement, and grounded card-note composer.
   - CLI: `PYTHONPATH=src python3 -m gift_waymark plan p_mentor`
3. `check_confirm_before_surprise(category, recipient_id)` — Evaluate High-Gate categories (`skincare_foundation`, `fragrance_scent`, `fitted_apparel_shoes`, `ring`, `camera_lens_digital_gear`, `health_supplements`) for `Confirm First — Do Not Gamble` prompts and surprise-preserving fallbacks.
   - CLI: `PYTHONPATH=src python3 -m gift_waymark risk skincare_foundation --recipient p_partner`
4. `draft_clarifying_questions(recipient_id)` — Generate only targeted questions that change a branch decision (never an invasive dossier questionnaire).
5. `lint_clue_text(statement, epistemic_tier, source_context?, explicit_personal_motif?)` — Reject gender, zodiac, job-title, or price-equals-thoughtfulness heuristics.
   - CLI: `PYTHONPATH=src python3 -m gift_waymark lint "Scorpio female"`

## Proposal-Only Write Tools (`risk_level: proposal_only`)

Agents **must never** directly promote speculative clues to `ConfirmedLiked` or `HardConstraint`, and must never fabricate live prices/SKUs/URLs offline:

1. `propose_clue_from_chat(...)` — Stages `PENDING_HUMAN_CONFIRMATION` clue clamped to `UnverifiedGuess` or `MentionedWish` after passing Anti-Stereotype Lint.
2. `propose_retrospective_entry(...)` — Stages post-gift `"what landed / what missed / how to celebrate next"` note pending human approval.
3. Human confirmation via `ProposalSurface.approve_proposal(..., approver_id="human:...")`.

## No-Browse Anti-Fabrication Invariant

When live web verification is unavailable, stop cleanly at **Category + Verified Criteria + Open Verification Checklist**. Never invent SKUs, retail prices, stock availability, or store URLs, and never auto-order, reserve tickets, or message recipients.

## Mandatory Verification Gate

```bash
PYTHONPATH=src python3 -m unittest discover -s tests -v
npm run typecheck && npm run build:demo
```
