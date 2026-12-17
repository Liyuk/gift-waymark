"""Comprehensive unit and integration tests for gift-waymark."""

from __future__ import annotations

import json
import re
import sys
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from gift_waymark.catalog import (
    CUSTOM_FORMAT_MATRIX,
    GIFT_IDEA_CATALOG,
    filter_custom_formats,
    match_quick_gifts,
)
from gift_waymark.cli import main as cli_main, verify_invariants
from gift_waymark.clues import ClueNotebookStore, check_display_consent, lint_clue
from gift_waymark.demo_data import DEMO_SEED, build_demo_bundle, seed_demo_store
from gift_waymark.mcp_server import ProposalSurface, WaymarkMCPServer
from gift_waymark.models import (
    BoundaryViolationError,
    BudgetValidationError,
    ClueEntry,
    CluePolarity,
    DisplayConsent,
    EpistemicTier,
    GiftOutcome,
    OccasionContext,
    RecipientProfile,
    RiskDecision,
    SharedMemoryAnchor,
    StereotypeViolationError,
    TrackStatus,
    TrackType,
    ensure_int_cents,
)
from gift_waymark.planner import (
    assert_no_fabricated_commerce,
    evaluate_gift_plan,
    record_retrospective,
)
from gift_waymark.risk import check_confirm_before_surprise


class EpistemicClueAndLintTests(unittest.TestCase):
    def test_anti_stereotype_lint_blocks_zodiac_gender_job_and_price(self) -> None:
        r1 = lint_clue("Scorpio female", EpistemicTier.UNVERIFIED_GUESS, "Horoscope")
        self.assertTrue(r1.blocked)
        self.assertIn("STEREOTYPE_ZODIAC_PROXY", r1.violation_codes)
        self.assertIn("STEREOTYPE_GENDER_PROXY", r1.violation_codes)

        r2 = lint_clue("天蝎座女生送神秘香水", EpistemicTier.MENTIONED_WISH)
        self.assertTrue(r2.blocked)
        self.assertIn("STEREOTYPE_ZODIAC_PROXY", r2.violation_codes)
        self.assertIn("STEREOTYPE_GENDER_PROXY", r2.violation_codes)

        r3 = lint_clue("Staff engineer -> mechanical keyboard", EpistemicTier.UNVERIFIED_GUESS)
        self.assertTrue(r3.blocked)
        self.assertIn("STEREOTYPE_JOB_TITLE_PROXY", r3.violation_codes)

        r4 = lint_clue("Buy luxury because more expensive means thoughtful", EpistemicTier.UNVERIFIED_GUESS)
        self.assertTrue(r4.blocked)
        self.assertIn("STEREOTYPE_PRICE_PROXY", r4.violation_codes)

    def test_explicit_observed_personal_motif_is_allowed(self) -> None:
        res = lint_clue(
            "Collects ceramic Pisces coffee mugs on studio shelf",
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Confirmed she collects that mug series",
            explicit_personal_motif=True,
        )
        self.assertTrue(res.passed)
        self.assertFalse(res.blocked)

    def test_store_strict_lint_rejects_stereotype_clue(self) -> None:
        store = ClueNotebookStore(":memory:")
        try:
            store.upsert_recipient(RecipientProfile(id="p1", name="Test", relationship="friend"))
            with self.assertRaises(StereotypeViolationError):
                store.add_clue(
                    ClueEntry(
                        id="C-BAD",
                        recipient_id="p1",
                        category="fragrance_scent",
                        statement="Scorpio female",
                        polarity=CluePolarity.LIKES,
                        epistemic_tier=EpistemicTier.UNVERIFIED_GUESS,
                        source_context="Zodiac guess",
                        observed_at="2026-12-14",
                    ),
                    strict_lint=True,
                )
        finally:
            store.close()

    def test_display_consent_rules(self) -> None:
        private_anchor = SharedMemoryAnchor(
            id="M1",
            recipient_id="p1",
            event_date="2025-03-02",
            place_or_artifact="Pet vet polaroid",
            summary="First vet trip",
            artifact_type="pet_moment",
            display_consent=DisplayConsent.PRIVATE_ONLY,
        )
        ok_public, msg_public = check_display_consent(private_anchor, requires_public_display=True)
        self.assertFalse(ok_public)
        self.assertIn("private_only", msg_public)

        ok_private, _ = check_display_consent(private_anchor, requires_public_display=False)
        self.assertTrue(ok_private)


class RiskMatrixTests(unittest.TestCase):
    def test_high_gate_categories_require_exact_verified_spec(self) -> None:
        high_gate_cats = [
            "skincare_foundation",
            "fragrance_scent",
            "fitted_apparel_shoes",
            "ring",
            "camera_lens_digital_gear",
            "health_supplements",
        ]
        guess_clue = ClueEntry(
            id="C-GUESS",
            recipient_id="p1",
            category="skincare_foundation",
            statement="Guessed warm-neutral cushion foundation",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.UNVERIFIED_GUESS,
            source_context="Guess",
            observed_at="2026-12-14",
            exact_spec_verified=False,
        )
        for cat in high_gate_cats:
            ra = check_confirm_before_surprise(cat, [guess_clue])
            self.assertEqual(ra.decision, RiskDecision.CONFIRM_FIRST)
            self.assertTrue(len(ra.confirmation_questions) >= 1)
            self.assertTrue(len(ra.surprise_preserving_fallbacks) >= 1)

    def test_exact_verified_spec_unlocks_safe_to_buy(self) -> None:
        exact_clue = ClueEntry(
            id="C-EXACT",
            recipient_id="p1",
            category="skincare_foundation",
            statement="Confirmed exact Shade 21N cushion foundation refill",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Recipient sent exact shade photo",
            observed_at="2026-12-14",
            exact_spec_verified=True,
        )
        ra = check_confirm_before_surprise("skincare_foundation", [exact_clue])
        self.assertEqual(ra.decision, RiskDecision.SAFE_TO_BUY)

    def test_constraints_do_not_cross_contaminate_unrelated_categories(self) -> None:
        store = seed_demo_store(DEMO_SEED)
        try:
            # Partner has lily pollen constraint C-PTN-05; must block flowers_bouquet, NOT tea or foundation
            partner_clues = store.list_clues("p_partner")
            past = store.list_past_gifts("p_partner")
            ra_flowers = check_confirm_before_surprise("flowers_bouquet", partner_clues, past_gifts=past)
            ra_tea = check_confirm_before_surprise("tea", partner_clues, past_gifts=past)
            ra_found = check_confirm_before_surprise("skincare_foundation", partner_clues, past_gifts=past)

            self.assertEqual(ra_flowers.decision, RiskDecision.BLOCKED_BY_CONSTRAINT)
            self.assertEqual(ra_tea.decision, RiskDecision.SAFE_TO_BUY)
            self.assertEqual(ra_found.decision, RiskDecision.CONFIRM_FIRST)
            self.assertIn("UNVERIFIED_GUESS_ONLY", ra_found.triggered_gates)
        finally:
            store.close()


class PlannerAndBudgetTests(unittest.TestCase):
    def test_integer_cents_forbids_float(self) -> None:
        with self.assertRaises(BudgetValidationError):
            ensure_int_cents(45.50, "budget_cap_cents")  # type: ignore[arg-type]

    def test_custom_track_hard_gated_without_shared_memories(self) -> None:
        store = seed_demo_store(DEMO_SEED)
        try:
            mentor_plan = evaluate_gift_plan(store, "p_mentor")
            custom = [t for t in mentor_plan["tracks"] if t["track"] == TrackType.CUSTOM.value][0]
            self.assertEqual(custom["status"], TrackStatus.DISABLED_INSUFFICIENT_SHARED_MEMORY.value)
            self.assertEqual(custom["cited_memory_ids"], [])

            # Adding a real SharedMemoryAnchor unlocks Custom Track
            store.add_shared_memory(
                SharedMemoryAnchor(
                    id="M-MNT-01",
                    recipient_id="p_mentor",
                    event_date="2026-06-01",
                    place_or_artifact="Architecture postmortem coffee napkin",
                    summary="Sketched incident queue together after launch",
                    artifact_type="inside_joke",
                    display_consent=DisplayConsent.PRIVATE_ONLY,
                )
            )
            unlocked_plan = evaluate_gift_plan(store, "p_mentor")
            unlocked_custom = [t for t in unlocked_plan["tracks"] if t["track"] == TrackType.CUSTOM.value][0]
            self.assertEqual(unlocked_custom["status"], TrackStatus.RECOMMENDED.value)
            self.assertEqual(unlocked_custom["cited_memory_ids"], ["M-MNT-01"])
        finally:
            store.close()

    def test_lacks_nothing_and_workplace_policy_caps(self) -> None:
        store = seed_demo_store(DEMO_SEED)
        try:
            friend_plan = evaluate_gift_plan(store, "p_friend")
            gen = [t for t in friend_plan["tracks"] if t["track"] == TrackType.GENERIC.value][0]
            exp = [t for t in friend_plan["tracks"] if t["track"] == TrackType.EXPERIENCE.value][0]
            self.assertEqual(gen["status"], TrackStatus.DISABLED_CONSTRAINT_CONFLICT.value)
            self.assertEqual(exp["status"], TrackStatus.RECOMMENDED.value)
            self.assertIn("Opt-Out", exp["opt_out_clause"])

            # Stress-test Tech Mentor with $120 budget override -> enforced down to $50 compliance cap
            mentor_over = evaluate_gift_plan(store, "p_mentor", budget_cap_cents=12000)
            self.assertEqual(mentor_over["budget_governance"]["effective_cap_cents"], 5000)
            self.assertIsNotNone(mentor_over["budget_governance"]["workplace_policy_warning"])
            for t in mentor_over["tracks"]:
                self.assertLessEqual(t["estimated_cost_cents"], 5000)
        finally:
            store.close()

    def test_anti_fabrication_and_retrospective_loop(self) -> None:
        with self.assertRaises(BoundaryViolationError):
            assert_no_fabricated_commerce("Buy now at https://example.com/item ASIN B08XYZ1234")

        store = seed_demo_store(DEMO_SEED)
        try:
            res = record_retrospective(
                store,
                record_id="PG-NEW-01",
                recipient_id="p_partner",
                given_date="2026-12-26",
                occasion="Anniversary 2026",
                track=TrackType.CUSTOM,
                category="custom_display_keepsake",
                title="Kyoto Randen Tram Ticket Booklet",
                cost_cents=4200,
                outcome=GiftOutcome.LOVED,
                what_landed="Handwritten captions on tram stubs felt personal",
                adjust_next_time="Keep print compact",
                how_to_celebrate_next="Botanical garden walk",
            )
            self.assertEqual(res["past_gift"]["outcome"], "loved")
            self.assertTrue(any(g.id == "PG-NEW-01" for g in store.list_past_gifts("p_partner")))
        finally:
            store.close()


class MCPAndCLITests(unittest.TestCase):
    def test_mcp_read_and_proposal_only_four_eyes_gate(self) -> None:
        store = seed_demo_store(DEMO_SEED)
        try:
            server = WaymarkMCPServer(store)
            init_resp = server.handle_request({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
            self.assertIsNotNone(init_resp)
            self.assertEqual(init_resp["result"]["serverInfo"]["name"], "gift-waymark-mcp")

            tools_resp = server.handle_request({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
            tool_names = [t["name"] for t in tools_resp["result"]["tools"]]
            self.assertIn("evaluate_gift_plan", tool_names)
            self.assertIn("propose_clue_from_chat", tool_names)

            # Propose clue via MCP: agent requests ConfirmedLiked, surface clamps to UnverifiedGuess!
            prop_resp = server.handle_request({
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {
                    "name": "propose_clue_from_chat",
                    "arguments": {
                        "recipient_id": "p_partner",
                        "category": "tea",
                        "statement": "Likes roasted hojicha tea in winter",
                        "suggested_tier": "ConfirmedLiked",
                        "source_context": "Extracted from casual chat",
                    },
                },
            })
            prop = json.loads(prop_resp["result"]["content"][0]["text"])
            self.assertEqual(prop["status"], "PENDING_HUMAN_CONFIRMATION")
            self.assertEqual(prop["payload"]["clamped_tier"], "UnverifiedGuess")

            # Agent cannot approve its own proposal
            surface = server.surface
            with self.assertRaises(BoundaryViolationError):
                surface.approve_proposal(prop["proposal_id"], approver_id="agent:chat-extractor")

            # Human approves and promotes cleanly
            approved = surface.approve_proposal(
                prop["proposal_id"],
                approver_id="human:li-yuk",
                promote_to_tier=EpistemicTier.CONFIRMED_LIKED,
                exact_spec_verified=True,
            )
            self.assertEqual(approved["proposal"]["status"], "APPROVED")
            self.assertEqual(approved["committed"]["epistemic_tier"], "ConfirmedLiked")
        finally:
            store.close()

    def test_verify_invariants_and_cli_exit_codes(self) -> None:
        report = verify_invariants(DEMO_SEED)
        self.assertTrue(report["all_passed"], f"Failed invariants: {report}")
        self.assertEqual(cli_main(["verify"]), 0)
        self.assertEqual(cli_main(["lint", "Scorpio female"]), 1)
        self.assertEqual(
            cli_main(["lint", "Confirmed single ceramic mug", "--tier", "ConfirmedLiked"]),
            0,
        )

    def test_standalone_html_bundle_has_zero_cdn_and_valid_json(self) -> None:
        index_path = PROJECT_ROOT / "docs" / "index.html"
        bundle_path = PROJECT_ROOT / "docs" / "demo_bundle.json"
        nojekyll = PROJECT_ROOT / "docs" / ".nojekyll"

        self.assertTrue(index_path.exists(), "docs/index.html missing; run npm run build:demo")
        self.assertTrue(bundle_path.exists(), "docs/demo_bundle.json missing")
        self.assertTrue(nojekyll.exists(), "docs/.nojekyll missing")

        html = index_path.read_text(encoding="utf-8")
        self.assertIsNone(re.search(r'<script[^>]+src=["\']https?://', html, re.IGNORECASE))
        self.assertIsNone(re.search(r'<link[^>]+href=["\']https?://', html, re.IGNORECASE))

        bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
        self.assertEqual(bundle["meta"]["seed"], DEMO_SEED)
        self.assertEqual(bundle["meta"]["recipient_count"], 5)

        # Verify inline JS inside docs/index.html parses cleanly via Node
        import subprocess
        import tempfile

        script_match = re.search(r"<script>\n(.*)\n</script>", html, re.DOTALL)
        self.assertIsNotNone(script_match)
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=True) as tmp:
            tmp.write(script_match.group(1))
            tmp.flush()
            res = subprocess.run(["node", "--check", tmp.name], capture_output=True, text=True)
            self.assertEqual(res.returncode, 0, f"Inline JS syntax error: {res.stderr}")

    def test_sqlite_file_persistence_round_trip(self) -> None:
        import tempfile

        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = Path(tmpdir) / "waymark.sqlite"
            store1 = ClueNotebookStore(db_path)
            store1.upsert_recipient(RecipientProfile(id="p_disk", name="Disk User", relationship="friend"))
            store1.add_clue(
                ClueEntry(
                    id="C-DISK-01",
                    recipient_id="p_disk",
                    category="tea",
                    statement="Confirmed oolong drinker",
                    polarity=CluePolarity.LIKES,
                    epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
                    source_context="Chat",
                    observed_at="2026-12-14",
                    exact_spec_verified=True,
                ),
                strict_lint=True,
            )
            store1.close()

            store2 = ClueNotebookStore(db_path)
            try:
                loaded = store2.list_clues("p_disk")
                self.assertEqual(len(loaded), 1)
                self.assertEqual(loaded[0].statement, "Confirmed oolong drinker")
            finally:
                store2.close()


class CatalogMatcherAndDeAITests(unittest.TestCase):
    def test_catalog_has_110_plus_mece_4x3_items_and_zero_fake_urls(self) -> None:
        from collections import Counter
        from gift_waymark.catalog import SCENARIO_CATALOG, UNIVERSE_COLS, UNIVERSE_ROWS

        self.assertGreaterEqual(len(GIFT_IDEA_CATALOG), 110)
        self.assertLessEqual(len(GIFT_IDEA_CATALOG), 118)
        self.assertEqual(len(UNIVERSE_ROWS), 4)
        self.assertEqual(len(UNIVERSE_COLS), 12)
        self.assertEqual(len(SCENARIO_CATALOG), 8)

        expected_rows = {
            "consumables_care",
            "durable_gear",
            "custom_keepsake",
            "experience_voucher",
        }
        gift_types = {item.gift_type for item in GIFT_IDEA_CATALOG}
        self.assertEqual(gift_types, expected_rows)
        self.assertEqual({r["id"] for r in UNIVERSE_ROWS}, expected_rows)

        col_to_row = {c["id"]: c["row"] for c in UNIVERSE_COLS}
        cols = {item.col for item in GIFT_IDEA_CATALOG}
        self.assertEqual(cols, set(col_to_row.keys()))

        whos = {w for item in GIFT_IDEA_CATALOG for w in item.who}
        self.assertEqual(whos, {"partner", "friend", "parents", "mentor", "colleague"})

        seen_ids: set[str] = set()
        seen_titles_zh: set[str] = set()
        seen_titles_en: set[str] = set()
        cell_counts: Counter[str] = Counter()

        for item in GIFT_IDEA_CATALOG:
            self.assertNotIn(item.id, seen_ids, f"Duplicate ID: {item.id}")
            seen_ids.add(item.id)

            self.assertNotIn(item.title_zh, seen_titles_zh, f"Duplicate Chinese title: {item.title_zh}")
            seen_titles_zh.add(item.title_zh)

            self.assertNotIn(item.title_en, seen_titles_en, f"Duplicate English title: {item.title_en}")
            seen_titles_en.add(item.title_en)

            self.assertIn(item.col, col_to_row, f"Unknown column {item.col} on {item.id}")
            self.assertEqual(
                col_to_row[item.col],
                item.gift_type,
                f"MECE row/col mismatch on {item.id}: {item.col} belongs to {col_to_row[item.col]}, got {item.gift_type}",
            )
            cell_counts[item.col] += 1

            self.assertTrue(item.title_zh and item.title_en)
            self.assertTrue(item.advice_zh and item.advice_en)
            self.assertTrue(item.ask_script_zh and item.ask_script_en)
            self.assertTrue(item.card_snippet_zh and item.card_snippet_en)
            self.assertTrue(item.pivot_zh and item.pivot_en)
            self.assertTrue(item.missing_info_zh and item.missing_info_en)
            self.assertIn(item.risk_tier, {"safe_blind", "ask_first", "never_guess"})
            self.assertIn(item.effort_tier, {"low", "medium", "high"})
            self.assertIn(item.lead_tier, {"same_day", "2_days", "5_days", "2_weeks_plus"})
            assert_no_fabricated_commerce(
                f"{item.title_en} {item.advice_en} {item.ask_script_en} {item.card_snippet_en} {item.pivot_en}"
            )

        for col_meta in UNIVERSE_COLS:
            cid = col_meta["id"]
            self.assertGreaterEqual(
                cell_counts[cid],
                6,
                f"MECE cell {cid} has fewer than 6 items ({cell_counts[cid]})",
            )
        self.assertEqual(sum(cell_counts.values()), len(GIFT_IDEA_CATALOG))

    def test_custom_cost_effort_matrix_has_16_plus_formats_and_deadline_filter(self) -> None:
        self.assertGreaterEqual(len(CUSTOM_FORMAT_MATRIX), 16)
        tight = filter_custom_formats(days_left=2, max_rmb=150, effort="all")
        realistic_ids = {r["id"] for r in tight if r["realistic"]}
        self.assertIn("CF-01", realistic_ids)
        self.assertIn("CF-02", realistic_ids)
        self.assertNotIn("CF-15", realistic_ids)

        relaxed = filter_custom_formats(days_left=25, max_rmb=1500, effort="high")
        self.assertTrue(any(r["id"] == "CF-16" and r["realistic"] for r in relaxed))

    def test_quick_gift_matcher_and_high_pain_scenarios(self) -> None:
        res = match_quick_gifts(
            relationship="partner",
            occasion="纪念日",
            scenario="anniversary",
            budget_tier="500_2000",
            days_left=5,
            fit_need="experience",
            preferences=("wears_gold", "likes_shows_exhibits"),
            hard_limits=("fragrance_sensitive",),
            has_shared_memory=True,
            recipient_name="林薇",
        )
        self.assertEqual(res["priority_track"], "experience")
        self.assertEqual(len(res["recommendations"]), 3)
        tracks = [c["track"] for c in res["recommendations"]]
        self.assertEqual(tracks, ["everyday", "custom", "experience"])
        for card in res["recommendations"]:
            self.assertTrue(card["why_zh"] and card["ask_script_zh"] and card["card_note_zh"] and card["pivot_zh"])

        for sc in ("48h_emergency", "early_ambiguous", "partner_parents", "workplace_milestone"):
            sc_res = match_quick_gifts(scenario=sc, days_left=2 if sc == "48h_emergency" else 7)
            self.assertEqual(sc_res["scenario"], sc)
            self.assertEqual(len(sc_res["recommendations"]), 3)

        # Zero shared memory for mentor keeps custom grounded as handwritten card
        mentor_res = match_quick_gifts(
            relationship="mentor",
            budget_tier="under_200",
            days_left=4,
            has_shared_memory=False,
        )
        custom_card = [c for c in mentor_res["recommendations"] if c["track"] == "custom"][0]
        self.assertEqual(custom_card["idea_id"], "GI-28")

    def test_cli_v22_subcommands_and_de_ai_html_contract(self) -> None:
        self.assertEqual(cli_main(["catalog", "--who", "partner", "--col", "food_tea_drink"]), 0)
        self.assertEqual(cli_main(["catalog", "--who", "special"]), 0)
        self.assertEqual(cli_main(["catalog", "--scenario", "48h_emergency"]), 0)
        self.assertEqual(cli_main(["custom-matrix", "--days", "5", "--max-rmb", "300"]), 0)
        self.assertEqual(cli_main(["match", "--who", "friend", "--scenario", "early_ambiguous"]), 0)

        html = (PROJECT_ROOT / "docs" / "index.html").read_text(encoding="utf-8")
        html_ui = re.sub(r"window\.__GIFT_WAYMARK_BUNDLE__ = .*?;\n", "", html, count=1, flags=re.DOTALL)
        banned_jargon = [
            "ANTI-FABRICATION GATE",
            "EPISTEMIC GATES ACTIVE",
            "Epistemic Gates Active",
            "[C-PTN-01]",
            "UnverifiedGuess",
            "SharedMemoryAnchor",
            "Surprise-Preserving Pivot",
            "Seed = 20261214",
            "Python 3.12 stdlib",
        ]
        for term in banned_jargon:
            self.assertNotIn(term, html_ui, f"Robotic/dev-brag jargon leaked into UI: {term}")


if __name__ == "__main__":
    unittest.main()
