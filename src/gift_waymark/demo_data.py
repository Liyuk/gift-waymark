"""Deterministic 5-persona synthetic dataset (Seed = 20261214) for gift-waymark."""

from __future__ import annotations

import json
import random
from pathlib import Path
from typing import Any

from .catalog import (
    CUSTOM_FORMAT_MATRIX,
    GIFT_IDEA_CATALOG,
    SCENARIO_CATALOG,
    UNIVERSE_COLS,
    UNIVERSE_ROWS,
)
from .clues import EPISTEMIC_AUTHORITY, ClueNotebookStore
from .models import (
    ClueEntry,
    CluePolarity,
    DisplayConsent,
    EpistemicTier,
    GiftOutcome,
    OccasionContext,
    PastGiftRecord,
    RecipientProfile,
    SharedMemoryAnchor,
    TrackType,
)
from .planner import evaluate_gift_plan
from .risk import CATEGORY_RISK_CATALOG, check_confirm_before_surprise

DEMO_SEED = 20261214
REFERENCE_DATE = "2026-12-14"


def seed_demo_store(seed: int = DEMO_SEED) -> ClueNotebookStore:
    """Populate a fresh SQLite ClueNotebookStore with 5 realistic synthetic personas."""
    _rng = random.Random(seed)
    # Deterministic confirmation tags ordered by seed (ensures reproducible bundle IDs)
    _ = _rng.randint(1000, 9999)

    store = ClueNotebookStore(":memory:")

    # ------------------------------------------------------------------
    # 1. Partner — Lin Wei
    # ------------------------------------------------------------------
    store.upsert_recipient(
        RecipientProfile(
            id="p_partner",
            name="Lin Wei (Partner)",
            relationship="partner",
            lacks_nothing=False,
            delivery_region="US",
            notes="Long-term partner; prefers quiet thoughtful gifts over flashy packaging.",
        )
    )
    partner_clues = [
        ClueEntry(
            id="C-PTN-01",
            recipient_id="p_partner",
            category="jewelry_metal",
            statement="Wears minimal 14k yellow gold studs and necklaces daily; never wears silver",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Confirmed while organizing travel jewelry pouch together",
            observed_at="2026-10-18",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-PTN-02",
            recipient_id="p_partner",
            category="tea",
            statement="Brews high-mountain floral oolong tea in a ceramic travel tumbler every morning",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.OBSERVED_IN_USE,
            source_context="Observed daily morning routine at home desk",
            observed_at="2026-11-29",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-PTN-03",
            recipient_id="p_partner",
            category="fragrance_scent",
            statement="Paused at an amber-wood perfume tester in a boutique window last month",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.MENTIONED_WISH,
            source_context="Co-browsed storefront; never tested full wear on skin",
            observed_at="2026-11-12",
            exact_spec_verified=False,
        ),
        ClueEntry(
            id="C-PTN-04",
            recipient_id="p_partner",
            category="skincare_foundation",
            statement="Guessed warm-neutral cushion foundation compact refill",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.UNVERIFIED_GUESS,
            source_context="Giver guess without verifying shade number or winter skin barrier dryness",
            observed_at="2026-12-03",
            exact_spec_verified=False,
        ),
        ClueEntry(
            id="C-PTN-05",
            recipient_id="p_partner",
            category="flowers_allergy",
            statement="Sensitive to heavy lily pollen; avoid lily bouquets indoors",
            polarity=CluePolarity.HARD_CONSTRAINT,
            epistemic_tier=EpistemicTier.HARD_CONSTRAINT,
            source_context="Triggered sneezing after 2024 bouquet",
            observed_at="2025-02-14",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-PTN-06",
            recipient_id="p_partner",
            category="music_concerts",
            statement="Enjoys unhurried weekend brunch & botanical garden walks",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Explicitly mentioned wanting a slow Sunday walk next month",
            observed_at="2026-12-01",
            exact_spec_verified=True,
        ),
    ]
    for c in partner_clues:
        store.add_clue(c, strict_lint=True)

    store.add_shared_memory(
        SharedMemoryAnchor(
            id="M-PTN-01",
            recipient_id="p_partner",
            event_date="2024-10-12",
            place_or_artifact="Kyoto Arashiyama morning train stub & rainy matcha café receipt",
            summary="Kept two folded Randen tram tickets from our early morning rain walk.",
            artifact_type="ticket_stub",
            display_consent=DisplayConsent.YES,
        )
    )
    store.add_shared_memory(
        SharedMemoryAnchor(
            id="M-PTN-02",
            recipient_id="p_partner",
            event_date="2025-06-08",
            place_or_artifact="Handwritten napkin sketch of our first apartment floorplan",
            summary="Private inside joke about measuring the tiny kitchen twice.",
            artifact_type="inside_joke",
            display_consent=DisplayConsent.PRIVATE_ONLY,
        )
    )
    store.add_occasion(
        OccasionContext(
            id="OCC-PTN-01",
            recipient_id="p_partner",
            title="Anniversary",
            occasion_type="anniversary",
            occasion_date="2026-12-26",
            days_until_occasion=12,
            budget_cap_cents=18000,
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-PTN-01",
            recipient_id="p_partner",
            given_date="2025-12-26",
            occasion="Anniversary 2025",
            track=TrackType.GENERIC,
            category="everyday_utility_low_risk",
            title="Oatmeal cashmere winter scarf",
            cost_cents=11500,
            outcome=GiftOutcome.LOVED,
            retro_what_landed="Soft neutral color worn every week during winter commute.",
            retro_adjust_next_time="Keep single-item focus; skip decorative wrapping boxes.",
            how_to_celebrate_next="Unhurried morning coffee + handwritten postcard.",
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-PTN-02",
            recipient_id="p_partner",
            given_date="2024-05-10",
            occasion="Spring Surprise",
            track=TrackType.GENERIC,
            category="fragrance_scent",
            title="Rose-scented hand cream gift set",
            cost_cents=4800,
            outcome=GiftOutcome.MISSED,
            retro_what_landed="Card note was appreciated.",
            retro_adjust_next_time="Strong rose fragrance triggered sensitivity; never buy scent blind.",
            how_to_celebrate_next="Confirm exact bottle together at store counter first.",
        )
    )

    # ------------------------------------------------------------------
    # 2. Best Friend — Maya Lin (lacks_nothing = True + clutter constraint)
    # ------------------------------------------------------------------
    store.upsert_recipient(
        RecipientProfile(
            id="p_friend",
            name="Maya Lin (Best Friend)",
            relationship="best_friend",
            lacks_nothing=True,
            delivery_region="US",
            notes="Minimalist 1BR studio; buys her own daily gear immediately when needed.",
        )
    )
    friend_clues = [
        ClueEntry(
            id="C-FRD-01",
            recipient_id="p_friend",
            category="music_concerts",
            statement="Loves small acoustic indie concerts and quiet late-night ramen spots",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Shared favorite venue calendar over dinner in November",
            observed_at="2026-11-22",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-FRD-02",
            recipient_id="p_friend",
            category="camera_lens_digital_gear",
            statement="Shoots street photos on a compact 35mm prime; unsure which focal length she wants next",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.OBSERVED_IN_USE,
            source_context="Observed kit on weekend trip; focal length upgrade not confirmed",
            observed_at="2026-10-05",
            exact_spec_verified=False,
        ),
        ClueEntry(
            id="C-FRD-03",
            recipient_id="p_friend",
            category="home_utility",
            statement="Minimalist 1BR studio — actively dislikes shelf clutter, figurines, or framed decor",
            polarity=CluePolarity.HARD_CONSTRAINT,
            epistemic_tier=EpistemicTier.HARD_CONSTRAINT,
            source_context="Explicitly asked friends for zero knick-knacks during apartment move",
            observed_at="2026-08-14",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-FRD-04",
            recipient_id="p_friend",
            category="experience_hobby",
            statement="Mentioned trying indoor bouldering once with coworkers",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.MENTIONED_WISH,
            source_context="Casual chat; unsure if she actually wants a recurring climbing pass",
            observed_at="2026-11-30",
            exact_spec_verified=False,
        ),
    ]
    for c in friend_clues:
        store.add_clue(c, strict_lint=True)

    store.add_shared_memory(
        SharedMemoryAnchor(
            id="M-FRD-01",
            recipient_id="p_friend",
            event_date="2023-09-18",
            place_or_artifact="Rain-soaked Vancouver ferry ticket stub & shared playlist",
            summary="Waited out a Pacific squall eating lukewarm fries on the upper deck.",
            artifact_type="ticket_stub",
            display_consent=DisplayConsent.YES,
        )
    )
    store.add_shared_memory(
        SharedMemoryAnchor(
            id="M-FRD-02",
            recipient_id="p_friend",
            event_date="2025-03-02",
            place_or_artifact="Adopted cat Miso's first vet-day polaroid",
            summary="Prefers keeping pet photos private rather than displayed on walls.",
            artifact_type="pet_moment",
            display_consent=DisplayConsent.PRIVATE_ONLY,
        )
    )
    store.add_occasion(
        OccasionContext(
            id="OCC-FRD-01",
            recipient_id="p_friend",
            title="30th Birthday",
            occasion_type="birthday",
            occasion_date="2026-12-23",
            days_until_occasion=9,
            budget_cap_cents=15000,
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-FRD-01",
            recipient_id="p_friend",
            given_date="2025-11-04",
            occasion="Birthday 2025",
            track=TrackType.EXPERIENCE,
            category="tea_coffee",
            title="Pour-over coffee tasting flight & bookstore afternoon",
            cost_cents=8400,
            outcome=GiftOutcome.LOVED,
            retro_what_landed="Zero clutter left behind; relaxed catch-up time landed far better than objects.",
            retro_adjust_next_time="Keep flexible 2-weekend options instead of rigid booking.",
            how_to_celebrate_next="Live acoustic set or relaxed ramen dinner.",
        )
    )

    # ------------------------------------------------------------------
    # 3. Tech Mentor — David Chen (ZERO shared memories -> Custom Track GATED!)
    # ------------------------------------------------------------------
    store.upsert_recipient(
        RecipientProfile(
            id="p_mentor",
            name="David Chen (Tech Mentor)",
            relationship="tech_mentor",
            lacks_nothing=True,
            delivery_region="US",
            workplace_policy_limit_cents=5000,
            workplace_policy_note="Workplace compliance caps mentor/vendor gifts at $50.00; keep zero reciprocity obligation.",
            notes="Senior architecture mentor; strict separation between work mentorship and personal life.",
        )
    )
    mentor_clues = [
        ClueEntry(
            id="C-MNT-01",
            recipient_id="p_mentor",
            category="tea_coffee",
            statement="Drinks single-origin Ethiopian light-roast pour-over coffee every morning",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Confirmed during 1:1 coffee chats over 6 months",
            observed_at="2026-11-19",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-MNT-02",
            recipient_id="p_mentor",
            category="books",
            statement="Reads distributed systems monographs on paper with fountain-pen margin notes",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.OBSERVED_IN_USE,
            source_context="Observed annotated hardcover on desk during architecture review",
            observed_at="2026-10-28",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-MNT-03",
            recipient_id="p_mentor",
            category="workplace_rule",
            statement="Company gift compliance strictly caps mentor gifts at $50 and prohibits cash equivalents",
            polarity=CluePolarity.HARD_CONSTRAINT,
            epistemic_tier=EpistemicTier.HARD_CONSTRAINT,
            source_context="Employee handbook ethics guideline",
            observed_at="2026-09-01",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-MNT-04",
            recipient_id="p_mentor",
            category="camera_lens_digital_gear",
            statement="Staff engineer so buy tactile mechanical keyboard switches",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.UNVERIFIED_GUESS,
            source_context="Assumed from job title without checking his ergonomic split setup",
            observed_at="2026-12-08",
            exact_spec_verified=False,
        ),
    ]
    for idx, c in enumerate(mentor_clues):
        # Allow the synthetic demo to preserve C-MNT-04 as an explicit flagged audit example!
        store.add_clue(c, strict_lint=(idx != 3))

    # Zero SharedMemoryAnchor records for p_mentor intentionally!
    store.add_occasion(
        OccasionContext(
            id="OCC-MNT-01",
            recipient_id="p_mentor",
            title="Year-End Mentorship Thank-You",
            occasion_type="mentorship_thanks",
            occasion_date="2026-12-19",
            days_until_occasion=5,
            budget_cap_cents=5000,
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-MNT-01",
            recipient_id="p_mentor",
            given_date="2025-12-18",
            occasion="Year-End 2025",
            track=TrackType.GENERIC,
            category="tea_coffee",
            title="Single-origin Ethiopian whole-bean bag + thank-you card",
            cost_cents=2800,
            outcome=GiftOutcome.LOVED,
            retro_what_landed="Appreciated specific note mentioning his code-review insight; easy to share.",
            retro_adjust_next_time="Stay well under $50 compliance cap; never send desk electronics.",
            how_to_celebrate_next="Short handwritten thank-you card + light-roast beans or 20-min coffee chat.",
        )
    )

    # ------------------------------------------------------------------
    # 4. Mom — Mei-Ling
    # ------------------------------------------------------------------
    store.upsert_recipient(
        RecipientProfile(
            id="p_mom",
            name="Mei-Ling (Mom)",
            relationship="parent_mom",
            lacks_nothing=False,
            delivery_region="US",
            notes="Values practical comfort and calm family walks; sensitive to sugar & unsolicited supplements.",
        )
    )
    mom_clues = [
        ClueEntry(
            id="C-MOM-01",
            recipient_id="p_mom",
            category="health_relaxation",
            statement="Mentioned wanting a lightweight heated neck-and-shoulder wrap for evening TV",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.CONFIRMED_LIKED,
            source_context="Confirmed by phone when asking what feels helpful this winter",
            observed_at="2026-12-02",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-MOM-02",
            recipient_id="p_mom",
            category="tea",
            statement="Drinks aged white tea after dinner and collects family postcards in a tin box",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.OBSERVED_IN_USE,
            source_context="Observed every visit in living room tea tray",
            observed_at="2026-11-15",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-MOM-03",
            recipient_id="p_mom",
            category="dietary_and_supplements",
            statement="Low-sugar dietary restriction; avoid sweet cakes and unprescribed vitamins/fish oil",
            polarity=CluePolarity.HARD_CONSTRAINT,
            epistemic_tier=EpistemicTier.HARD_CONSTRAINT,
            source_context="Doctor nutrition plan shared with family",
            observed_at="2026-06-20",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-MOM-04",
            recipient_id="p_mom",
            category="fitted_apparel_shoes",
            statement="Guessed cushioned walking shoes in EU 38",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.UNVERIFIED_GUESS,
            source_context="Uncertain whether wide-fit or arch insert is required",
            observed_at="2026-12-05",
            exact_spec_verified=False,
        ),
    ]
    for c in mom_clues:
        store.add_clue(c, strict_lint=True)

    store.add_shared_memory(
        SharedMemoryAnchor(
            id="M-MOM-01",
            recipient_id="p_mom",
            event_date="2024-04-21",
            place_or_artifact="Hangzhou West Lake spring walk & lakeside tea house photo",
            summary="Unhurried morning stroll under willow trees before rain started.",
            artifact_type="trip_log",
            display_consent=DisplayConsent.YES,
        )
    )
    store.add_occasion(
        OccasionContext(
            id="OCC-MOM-01",
            recipient_id="p_mom",
            title="Mom's Birthday",
            occasion_type="birthday",
            occasion_date="2027-01-01",
            days_until_occasion=18,
            budget_cap_cents=14000,
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-MOM-01",
            recipient_id="p_mom",
            given_date="2024-05-12",
            occasion="Mother's Day 2024",
            track=TrackType.GENERIC,
            category="health_supplements",
            title="Imported multivitamin & fish-oil gift box",
            cost_cents=9200,
            outcome=GiftOutcome.MISSED,
            retro_what_landed="Appreciated care intent, but bottle stayed sealed.",
            retro_adjust_next_time="Never buy vitamins/supplements without doctor/recipient exact request.",
            how_to_celebrate_next="Unhurried tea outing + practical heated comfort item.",
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-MOM-02",
            recipient_id="p_mom",
            given_date="2025-05-11",
            occasion="Mother's Day 2025",
            track=TrackType.EXPERIENCE,
            category="tea",
            title="Quiet botanical tea lunch + handwritten postcard",
            cost_cents=7600,
            outcome=GiftOutcome.LOVED,
            retro_what_landed="Slow pace and low-sugar dim sum menu worked seamlessly.",
            retro_adjust_next_time="Keep afternoon free so she does not feel rushed.",
            how_to_celebrate_next="Quiet family meal + printed trip photo.",
        )
    )

    # ------------------------------------------------------------------
    # 5. Colleague — Alex Rivera (Sparse clues + ZERO shared memories + Anti-Stereotype flag)
    # ------------------------------------------------------------------
    store.upsert_recipient(
        RecipientProfile(
            id="p_colleague",
            name="Alex Rivera (Colleague)",
            relationship="colleague",
            lacks_nothing=False,
            delivery_region="US",
            workplace_policy_limit_cents=3500,
            workplace_policy_note="Peer team milestone norm ~$25–$35; easy subway carry.",
            notes="Cross-functional teammate relocating teams; light personal overlap.",
        )
    )
    colleague_clues = [
        ClueEntry(
            id="C-COL-01",
            recipient_id="p_colleague",
            category="snacks_drinks",
            statement="Brings sparkling yuzu water and dark-roast cold brew to afternoon standups",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.OBSERVED_IN_USE,
            source_context="Observed at weekly team syncs for 4 months",
            observed_at="2026-12-04",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-COL-02",
            recipient_id="p_colleague",
            category="non_drinker_and_policy",
            statement="Strictly non-drinker (no wine/alcohol) & prefers compact items for subway commute",
            polarity=CluePolarity.HARD_CONSTRAINT,
            epistemic_tier=EpistemicTier.HARD_CONSTRAINT,
            source_context="Mentioned at summer team offsite and last year's plant carry",
            observed_at="2026-07-15",
            exact_spec_verified=True,
        ),
        ClueEntry(
            id="C-COL-03",
            recipient_id="p_colleague",
            category="fragrance_scent",
            statement="Scorpio zodiac candle suggested by teammate",
            polarity=CluePolarity.LIKES,
            epistemic_tier=EpistemicTier.UNVERIFIED_GUESS,
            source_context="Zodiac horoscope guess without checking scent sensitivity",
            observed_at="2026-12-10",
            exact_spec_verified=False,
        ),
    ]
    for idx, c in enumerate(colleague_clues):
        # Preserve C-COL-03 as explicit stereotype + fragrance double-blocked demo case
        store.add_clue(c, strict_lint=(idx != 2))

    store.add_occasion(
        OccasionContext(
            id="OCC-COL-01",
            recipient_id="p_colleague",
            title="Team Farewell Milestone",
            occasion_type="work_milestone",
            occasion_date="2026-12-18",
            days_until_occasion=4,
            budget_cap_cents=3500,
        )
    )
    store.add_past_gift(
        PastGiftRecord(
            id="PG-COL-01",
            recipient_id="p_colleague",
            given_date="2025-12-18",
            occasion="Holiday Team Exchange",
            track=TrackType.GENERIC,
            category="books_decor",
            title="Potted ceramic desk succulent",
            cost_cents=2400,
            outcome=GiftOutcome.NEUTRAL,
            retro_what_landed="Polite gesture, though awkward to carry home on crowded train.",
            retro_adjust_next_time="Prefer lightweight consumable drinks/snacks over fragile pots.",
            how_to_celebrate_next="Short team card + sparkling yuzu pack.",
        )
    )

    return store


def build_demo_bundle(seed: int = DEMO_SEED) -> dict[str, Any]:
    """Export deterministic 5-persona plans, epistemic clues, risk matrix, and retro records."""
    store = seed_demo_store(seed=seed)
    try:
        recipients = store.list_recipients()
        plans: dict[str, Any] = {}
        dossiers: dict[str, Any] = {}
        for rec in recipients:
            plans[rec.id] = evaluate_gift_plan(store, rec.id)
            dossiers[rec.id] = store.export_recipient_dossier(rec.id)

        risk_matrix_catalog = [
            {
                "category": spec.category,
                "label": spec.label,
                "sensitivity_tier": spec.sensitivity_tier.value,
                "requires_exact_spec": spec.requires_exact_spec,
                "estimated_lead_days": spec.estimated_lead_days,
                "returnability": spec.returnability,
                "burden_note": spec.burden_note,
                "risk_rationale": spec.risk_rationale,
                "confirmation_question": spec.confirmation_question,
                "surprise_fallbacks": list(spec.surprise_fallbacks),
                "constraint_keywords": list(spec.constraint_keywords),
            }
            for spec in CATEGORY_RISK_CATALOG.values()
        ]

        # Matrix evaluation per recipient across every catalog category
        risk_matrix_by_recipient: dict[str, list[dict[str, Any]]] = {}
        for rec in recipients:
            clues = store.list_clues(rec.id)
            mems = store.list_shared_memories(rec.id)
            occs = store.list_occasions(rec.id)
            past = store.list_past_gifts(rec.id)
            occ = occs[0] if occs else None
            risk_matrix_by_recipient[rec.id] = [
                check_confirm_before_surprise(
                    spec.category,
                    clues,
                    recipient=rec,
                    shared_memories=mems,
                    occasion=occ,
                    past_gifts=past,
                    reference_date=REFERENCE_DATE,
                ).to_dict()
                for spec in CATEGORY_RISK_CATALOG.values()
            ]

        all_clues = store.list_clues()
        all_memories = store.list_shared_memories()
        all_occasions = store.list_occasions()
        all_past_gifts = store.list_past_gifts()

        return {
            "meta": {
                "project": "gift-waymark",
                "version": "2.2.0",
                "seed": seed,
                "reference_date": REFERENCE_DATE,
                "recipient_count": len(recipients),
                "clue_count": len(all_clues),
                "shared_memory_count": len(all_memories),
                "occasion_count": len(all_occasions),
                "past_gift_count": len(all_past_gifts),
                "catalog_count": len(GIFT_IDEA_CATALOG),
                "custom_format_count": len(CUSTOM_FORMAT_MATRIX),
                "stereotype_flags_caught": sum(1 for c in all_clues if c.lint_flagged),
                "offline_anti_fabrication": True,
            },
            "epistemic_tiers": {
                tier.value: meta for tier, meta in EPISTEMIC_AUTHORITY.items()
            },
            "universe_taxonomy": {
                "rows": list(UNIVERSE_ROWS),
                "cols": list(UNIVERSE_COLS),
            },
            "scenarios": list(SCENARIO_CATALOG),
            "gift_catalog": [item.to_dict() for item in GIFT_IDEA_CATALOG],
            "custom_formats": [item.to_dict() for item in CUSTOM_FORMAT_MATRIX],
            "recipients": [r.to_dict() for r in recipients],
            "dossiers": dossiers,
            "plans": plans,
            "risk_catalog": risk_matrix_catalog,
            "risk_matrix_by_recipient": risk_matrix_by_recipient,
            "occasions_queue": [o.to_dict() for o in all_occasions],
            "past_gifts": [g.to_dict() for g in all_past_gifts],
        }
    finally:
        store.close()


def write_demo_bundle(output_path: str | Path, seed: int = DEMO_SEED) -> dict[str, Any]:
    bundle = build_demo_bundle(seed=seed)
    path = Path(output_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(bundle, indent=2, ensure_ascii=False), encoding="utf-8")
    return bundle
