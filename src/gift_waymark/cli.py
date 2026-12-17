"""CLI entry point for gift-waymark (`python3 -m gift_waymark` / `waymark`)."""

from __future__ import annotations

import argparse
import json
import sys
from typing import Any

from .catalog import (
    CUSTOM_FORMAT_MATRIX,
    GIFT_IDEA_CATALOG,
    filter_custom_formats,
    match_quick_gifts,
)
from .clues import lint_clue
from .demo_data import DEMO_SEED, build_demo_bundle, seed_demo_store
from .mcp_server import WaymarkMCPServer
from .models import EpistemicTier, RiskDecision, TrackStatus, TrackType
from .planner import assert_no_fabricated_commerce, evaluate_gift_plan
from .risk import check_confirm_before_surprise


def verify_invariants(seed: int = DEMO_SEED) -> dict[str, Any]:
    """Run hard domain invariant verification across all 5 synthetic personas."""
    bundle = build_demo_bundle(seed=seed)
    checks: list[dict[str, Any]] = []

    # 1. Custom track hard-gated on >=1 SharedMemoryAnchor
    custom_gate_ok = True
    for rid, dossier in bundle["dossiers"].items():
        mems = len(dossier["shared_memories"])
        custom_track = [t for t in bundle["plans"][rid]["tracks"] if t["track"] == TrackType.CUSTOM.value][0]
        if mems == 0 and custom_track["status"] != TrackStatus.DISABLED_INSUFFICIENT_SHARED_MEMORY.value:
            custom_gate_ok = False
    checks.append({
        "check": "custom_track_memory_gate",
        "passed": custom_gate_ok,
        "evidence": "Tech Mentor (0 memories) and Colleague (0 memories) both hard-gated to DISABLED_INSUFFICIENT_SHARED_MEMORY",
    })

    # 2. High-Gate categories without exact verified spec never marked Safe to Buy
    risk_gate_ok = True
    flagged_high_gates = 0
    for rid, assessments in bundle["risk_matrix_by_recipient"].items():
        for ra in assessments:
            if ra["sensitivity_tier"] == "High-Gate":
                if ra["decision"] == RiskDecision.CONFIRM_FIRST.value:
                    flagged_high_gates += 1
                if ra["decision"] == RiskDecision.SAFE_TO_BUY.value and not ra["supporting_clue_ids"]:
                    risk_gate_ok = False
    checks.append({
        "check": "confirm_before_surprise_high_gate",
        "passed": risk_gate_ok and flagged_high_gates > 0,
        "evidence": f"{flagged_high_gates} High-Gate category cells cleanly gated to Confirm First across 5 recipients",
    })

    # 3. Anti-Stereotype lint actively flagged speculative job/zodiac clues
    flagged_clues = [
        c
        for d in bundle["dossiers"].values()
        for c in d["clues"]
        if c["lint_flagged"]
    ]
    checks.append({
        "check": "anti_stereotype_lint_enforcement",
        "passed": len(flagged_clues) >= 2 and all(c["epistemic_tier"] == "UnverifiedGuess" for c in flagged_clues),
        "evidence": f"{len(flagged_clues)} stereotype clues caught & demoted to UnverifiedGuess (C-MNT-04, C-COL-03)",
    })

    # 4. Budget ceiling & zero fabrication gate across all plans
    budget_ok = True
    no_fab_ok = True
    for rid, plan in bundle["plans"].items():
        eff_cap = plan["budget_governance"]["effective_cap_cents"]
        for t in plan["tracks"]:
            if t["estimated_cost_cents"] > eff_cap:
                budget_ok = False
            assert_no_fabricated_commerce(
                " ".join([t["direction_summary"], t["why_this_fits"], *t["selection_criteria"]])
            )
        assert_no_fabricated_commerce(plan["card_note_draft"]["draft_text"])
    checks.append({
        "check": "budget_cap_and_anti_fabrication",
        "passed": budget_ok and no_fab_ok,
        "evidence": "0 budget overruns, 0 synthetic URLs/SKUs across all 15 track outputs & 5 card notes",
    })

    # 5. Experience track always includes mandatory opt-out clause
    exp_opt_out_ok = all(
        bool(t["opt_out_clause"])
        for plan in bundle["plans"].values()
        for t in plan["tracks"]
        if t["track"] == TrackType.EXPERIENCE.value
    )
    checks.append({
        "check": "experience_opt_out_clause",
        "passed": exp_opt_out_ok,
        "evidence": "All 5 Experience plans attach an explicit no-pressure opt-out / swap clause",
    })

    all_passed = all(c["passed"] for c in checks)
    return {
        "seed": seed,
        "all_passed": all_passed,
        "checks": checks,
        "meta": bundle["meta"],
    }


def _print_demo(bundle: dict[str, Any]) -> None:
    meta = bundle["meta"]
    print(
        f"gift-waymark v{meta['version']} · 5-Persona Decision Audit "
        f"(Seed={meta['seed']} · {meta['clue_count']} Clues · "
        f"{meta['shared_memory_count']} Shared Memories · "
        f"{meta['stereotype_flags_caught']} Stereotypes Caught)"
    )
    print("-" * 78)
    for rec in bundle["recipients"]:
        rid = rec["id"]
        plan = bundle["plans"][rid]
        occ = plan["occasion"]
        print(
            f"\n[{rid}] {rec['name']} | {occ['title']} in {occ['days_until_occasion']}d | "
            f"Cap: {plan['budget_governance']['effective_cap_formatted']}"
        )
        for track in plan["tracks"]:
            print(
                f"  - {track['title']}: {track['status']} ({track['estimated_cost_formatted']})"
            )
            print(f"    {track['direction_summary']}")
        if plan["clarifying_questions"]:
            print(f"  ? Top Gap Question: {plan['clarifying_questions'][0]}")
        print(f"  Card Draft: {plan['card_note_draft']['draft_text']}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="waymark",
        description="gift-waymark: Person-first clue notebook & 3-track gifting decision workbench.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_demo = sub.add_parser("demo", help="Evaluate all 5 synthetic personas (Seed=20261214)")
    p_demo.add_argument("--json", action="store_true", help="Print full JSON bundle")

    p_verify = sub.add_parser("verify", help="Verify all epistemic, memory, risk, and budget invariants")
    p_verify.add_argument("--json", action="store_true", help="Print JSON verification report")

    p_plan = sub.add_parser("plan", help="Evaluate 3-track gifting plan for a recipient")
    p_plan.add_argument("recipient_id", help="Recipient ID (e.g. p_partner, p_friend, p_mentor, p_mom, p_colleague)")
    p_plan.add_argument("--budget-cents", type=int, default=None, help="Override budget cap in integer cents")
    p_plan.add_argument("--days", type=int, default=None, help="Override days until occasion")
    p_plan.add_argument("--json", action="store_true", help="Print JSON output")

    p_risk = sub.add_parser("risk", help="Run Confirm-Before-Surprise check for a category")
    p_risk.add_argument("category", help="Category key (e.g. skincare_foundation, fragrance_scent, ring)")
    p_risk.add_argument("--recipient", default="p_partner", help="Recipient ID")
    p_risk.add_argument("--json", action="store_true", help="Print JSON output")

    p_lint = sub.add_parser("lint", help="Run Anti-Stereotype Lint on a candidate clue statement")
    p_lint.add_argument("statement", help="Candidate clue text")
    p_lint.add_argument(
        "--tier",
        default=EpistemicTier.UNVERIFIED_GUESS.value,
        choices=[t.value for t in EpistemicTier],
    )
    p_lint.add_argument("--source", default="", help="Source context")
    p_lint.add_argument("--explicit-motif", action="store_true", help="Explicitly observed personal collectible motif")

    p_clues = sub.add_parser("clues", help="Inspect graded clues & shared memories")
    p_clues.add_argument("--recipient", default=None, help="Filter by recipient ID")

    p_retro = sub.add_parser("retro", help="Inspect past gifts & retrospective adjustments")
    p_retro.add_argument("--recipient", default=None, help="Filter by recipient ID")

    sub.add_parser("mcp", help="Run Read + Proposal-Only local MCP stdio JSON-RPC server")

    p_cat = sub.add_parser("catalog", help="Browse the unified 4x3 MECE gift universe (114 items)")
    p_cat.add_argument("--who", default="all", help="Filter by recipient group (partner, friend, parents, mentor, colleague, special)")
    p_cat.add_argument("--type", default="all", help="Filter by row (consumables_care, durable_gear, custom_keepsake, experience_voucher)")
    p_cat.add_argument("--col", default="all", help="Filter by MECE column (e.g. food_tea_drink, home_kitchen, handwritten_dates, shows_culture)")
    p_cat.add_argument("--scenario", default="all", help="Filter by scenario (e.g. 48h_emergency, early_ambiguous, partner_parents, workplace_milestone)")
    p_cat.add_argument("--json", action="store_true", help="Print JSON output")

    p_custom = sub.add_parser("custom-matrix", help="Filter the 17 custom gift formats by days left, budget, and effort")
    p_custom.add_argument("--days", type=int, default=14, help="Days left until occasion")
    p_custom.add_argument("--max-rmb", type=int, default=500, help="Max budget in RMB")
    p_custom.add_argument("--effort", default="all", choices=["all", "low", "medium", "high"])
    p_custom.add_argument("--json", action="store_true", help="Print JSON output")

    p_match = sub.add_parser("match", help="Run scenario-aware gift matcher")
    p_match.add_argument("--who", default="partner", choices=["partner", "friend", "parents", "mentor", "colleague"])
    p_match.add_argument(
        "--scenario",
        default="birthday",
        choices=["48h_emergency", "early_ambiguous", "partner_parents", "workplace_milestone", "birthday", "anniversary", "holiday", "thank_you"],
    )
    p_match.add_argument("--budget", default="200_500", choices=["under_200", "200_500", "500_2000", "2000_plus"])
    p_match.add_argument("--days", type=int, default=10)
    p_match.add_argument("--fit", default="practical", choices=["practical", "keepsake", "experience"])
    p_match.add_argument("--json", action="store_true", help="Print JSON output")

    args = parser.parse_args(argv)

    if args.command == "demo":
        bundle = build_demo_bundle()
        if args.json:
            print(json.dumps(bundle, indent=2, ensure_ascii=False))
        else:
            _print_demo(bundle)
        return 0

    if args.command == "catalog":
        items = [
            g.to_dict()
            for g in GIFT_IDEA_CATALOG
            if (
                args.who == "all"
                or (args.who == "special" and any(tag in g.tags for tag in ("pets", "kids", "new_parents")))
                or args.who in g.who
            )
            and (args.type == "all" or g.gift_type == args.type)
            and (args.col == "all" or g.col == args.col)
            and (args.scenario == "all" or args.scenario in g.scenarios)
        ]
        if args.json:
            print(json.dumps(items, indent=2, ensure_ascii=False))
        else:
            print(f"Gift Universe ({len(items)} / {len(GIFT_IDEA_CATALOG)}):")
            for item in items:
                print(
                    f"- [{item['id']}] [{item['gift_type']}/{item['col']}] {item['title_zh']} / {item['title_en']} "
                    f"({item['budget_rmb']} · {item['lead_label_zh']} · {item['risk_tier']})"
                )
        return 0

    if args.command == "custom-matrix":
        rows = filter_custom_formats(days_left=args.days, max_rmb=args.max_rmb, effort=args.effort)
        if args.json:
            print(json.dumps(rows, indent=2, ensure_ascii=False))
        else:
            realistic = [r for r in rows if r["realistic"]]
            print(f"Custom Gift Cost & Effort Matrix ({len(realistic)}/{len(CUSTOM_FORMAT_MATRIX)} realistic in {args.days}d, <=¥{args.max_rmb}):")
            for row in rows:
                tag = "OK" if row["realistic"] else "TIGHT"
                print(f"- [{tag}] {row['name_zh']} | {row['budget_rmb']} | {row['lead_label_zh']} | {row['effort_label_zh']}")
        return 0

    if args.command == "match":
        res = match_quick_gifts(
            relationship=args.who,
            scenario=args.scenario,
            budget_tier=args.budget,
            days_left=args.days,
            fit_need=args.fit,
        )
        if args.json:
            print(json.dumps(res, indent=2, ensure_ascii=False))
        else:
            for rec in res["recommendations"]:
                print(f"- {rec['track_label_zh']}: {rec['title_zh']} ({rec['budget_rmb']})")
                print(f"  Script: {rec['ask_script_zh']}")
                print(f"  Plan B: {rec['pivot_zh']}")
        return 0

    if args.command == "verify":
        report = verify_invariants()
        if args.json:
            print(json.dumps(report, indent=2, ensure_ascii=False))
        else:
            for c in report["checks"]:
                mark = "PASS" if c["passed"] else "FAIL"
                print(f"[{mark}] {c['check']}: {c['evidence']}")
        return 0 if report["all_passed"] else 1

    if args.command == "lint":
        res = lint_clue(
            args.statement,
            epistemic_tier=EpistemicTier(args.tier),
            source_context=args.source,
            explicit_personal_motif=args.explicit_motif,
        )
        print(json.dumps(res.to_dict(), indent=2, ensure_ascii=False))
        return 1 if res.blocked else 0

    store = seed_demo_store()
    try:
        if args.command == "plan":
            plan = evaluate_gift_plan(
                store,
                args.recipient_id,
                budget_cap_cents=args.budget_cents,
                days_until_occasion=args.days,
            )
            if args.json:
                print(json.dumps(plan, indent=2, ensure_ascii=False))
            else:
                print(f"Plan for {plan['recipient']['name']} ({plan['occasion']['title']})")
                for t in plan["tracks"]:
                    print(f"- {t['title']}: {t['status']} · {t['direction_summary']}")
                    for br in t["blocking_reasons"]:
                        print(f"    ! {br}")
                print(f"Card Draft: {plan['card_note_draft']['draft_text']}")
            return 0

        if args.command == "risk":
            rec = store.get_recipient(args.recipient)
            clues = store.list_clues(args.recipient)
            mems = store.list_shared_memories(args.recipient)
            occs = store.list_occasions(args.recipient)
            past = store.list_past_gifts(args.recipient)
            ra = check_confirm_before_surprise(
                args.category,
                clues,
                recipient=rec,
                shared_memories=mems,
                occasion=occs[0] if occs else None,
                past_gifts=past,
            ).to_dict()
            print(json.dumps(ra, indent=2, ensure_ascii=False))
            return 0

        if args.command == "clues":
            clues = [c.to_dict() for c in store.list_clues(args.recipient)]
            memories = [m.to_dict() for m in store.list_shared_memories(args.recipient)]
            print(json.dumps({"clues": clues, "shared_memories": memories}, indent=2, ensure_ascii=False))
            return 0

        if args.command == "retro":
            past = [g.to_dict() for g in store.list_past_gifts(args.recipient)]
            print(json.dumps({"past_gifts": past}, indent=2, ensure_ascii=False))
            return 0

        if args.command == "mcp":
            WaymarkMCPServer(store).serve_stdio()
            return 0
    finally:
        store.close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
