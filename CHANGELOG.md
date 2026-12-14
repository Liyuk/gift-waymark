# Changelog

All notable changes to `gift-waymark` will be documented in this file.

## [1.0.0] - 2026-12-14

### Added
- **Typed Epistemic Clue & Shared-Memory Notebook (`src/gift_waymark/clues.py`)**: Zero-dependency SQLite store separating `ConfirmedLiked`, `ObservedInUse`, `MentionedWish`, `HardConstraint`, and `UnverifiedGuess`; `SharedMemoryAnchor` records with `display_consent` (`yes` / `private_only` / `unknown`); and **Anti-Stereotype Lint** catching gender, zodiac/astrology, job-title, and price-proxy heuristics.
- **Deterministic Confirm-Before-Surprise Risk Matrix (`src/gift_waymark/risk.py`)**: Evaluates 14 gift categories across `Low`, `Moderate`, and `High-Gate` tiers (`skincare_foundation`, `fragrance_scent`, `fitted_apparel_shoes`, `ring`, `camera_lens_digital_gear`, `health_supplements`, `non_refundable_experience`), emitting `Confirm First — Do Not Gamble` gates, low-awkwardness confirmation prompts, and surprise-preserving fallback pivots.
- **Evidence-Gated Three-Track Planner (`src/gift_waymark/planner.py`)**: Evaluates `Generic` (anti-padding), `Custom` (hard-gated on `>= 1` `SharedMemoryAnchor`), and `Experience` (mandatory `opt_out_clause` + interest/schedule checks), with integer-cent budget caps, workplace compliance limits, anti-fabrication URL/SKU blocking, grounded card-note drafts, past-gift dedup, and retrospective logging.
- **Deterministic 5-Persona Dataset, CLI & Scoped MCP Server (`demo_data.py`, `cli.py`, `mcp_server.py`)**: `Seed = 20261214` covering Partner, Best Friend, Tech Mentor, Mom, and Colleague; `waymark` CLI (`demo`, `verify`, `plan`, `risk`, `lint`, `clues`, `retro`, `mcp`); and JSON-RPC 2.0 stdio MCP server separating read tools from `PENDING_HUMAN_CONFIRMATION` proposals.
- **Zero-CDN Strict TypeScript 4-Tab Workbench (`web/`, `scripts/build_demo.py`, `docs/index.html`)**: Interactive browser workbench featuring 3-Track Decision Planner, Live Clue & Anti-Stereotype Validator, Confirm-Before-Surprise Risk Matrix, and Occasions / Retro Log.
