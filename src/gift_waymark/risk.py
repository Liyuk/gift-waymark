"""Deterministic Confirm-Before-Surprise Risk Matrix for gift-waymark."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from .clues import is_clue_expired
from .models import (
    ClueEntry,
    CluePolarity,
    DisplayConsent,
    EpistemicTier,
    GiftOutcome,
    OccasionContext,
    PastGiftRecord,
    RecipientProfile,
    RiskAssessment,
    RiskDecision,
    RiskSensitivityTier,
    SharedMemoryAnchor,
)


@dataclass(frozen=True, slots=True)
class CategoryRiskSpec:
    category: str
    label: str
    sensitivity_tier: RiskSensitivityTier
    requires_exact_spec: bool
    estimated_lead_days: int
    returnability: str
    burden_note: str
    risk_rationale: str
    confirmation_question: str
    surprise_fallbacks: tuple[str, ...]
    constraint_keywords: tuple[str, ...] = ()


CATEGORY_RISK_CATALOG: dict[str, CategoryRiskSpec] = {
    "skincare_foundation": CategoryRiskSpec(
        category="skincare_foundation",
        label="Skincare, Foundation & Shade Cosmetics",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=2,
        returnability="Low once opened/swatched",
        burden_note="Wrong shade or skin-barrier reactivity turns into shelf waste.",
        risk_rationale=(
            "Foundation, eyeshadow, contour, and active skincare depend tightly on skin type, undertone, and exact shade."
        ),
        confirmation_question=(
            "I wanted to treat you without guessing your undertone or skin reaction — do you have an exact staple shade/formula on your restock list, or want to make an afternoon of picking one out together?"
        ),
        surprise_fallbacks=(
            "Offer an assisted makeup session or shared boutique trip instead of blind-buying a shade.",
            "Keep the surprise in a handwritten card + gift wrapping around a pre-vetted 2–3 option voucher.",
        ),
        constraint_keywords=("sensitive skin", "fragrance-free", "skin allergy", "foundation"),
    ),
    "fragrance_scent": CategoryRiskSpec(
        category="fragrance_scent",
        label="Perfume, Cologne & Home Scents",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=2,
        returnability="Low once unsealed",
        burden_note="Unwanted scent triggers headaches or sits unused.",
        risk_rationale=(
            "Scent is intensely personal and cannot be inferred from zodiac, gender, or bottle aesthetics."
        ),
        confirmation_question=(
            "Scents can be so hit-or-miss unless it is one you already reach for — is there a bottle you have finished or smelled lately that you actually want on your shelf?"
        ),
        surprise_fallbacks=(
            "Match an exact bottle already observed in daily rotation, or pick a small discovery sampler set together.",
            "Pivot to a confirmed non-scent everyday item + handwritten note.",
        ),
        constraint_keywords=("scent", "perfume", "fragrance", "rose", "migraine", "allergy"),
    ),
    "fitted_apparel_shoes": CategoryRiskSpec(
        category="fitted_apparel_shoes",
        label="Fitted Clothes, Shoes, Bags & Sunglasses",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=3,
        returnability="Exchangeable if tags kept, awkward sizing friction",
        burden_note="Wrong sizing or silhouette creates return errands for the recipient.",
        risk_rationale=(
            "Cut, shoe last, bag ergonomics, and daily outfit fit vary wildly across brands."
        ),
        confirmation_question=(
            "Sizing and fit vary so much by brand — if you're open to it, can we browse together this weekend so you get the exact cut/size you actually enjoy wearing?"
        ),
        surprise_fallbacks=(
            "Make a co-shopping outing + celebratory coffee/meal the surprise instead of guessing a size.",
            "Downgrade to low-fit-risk outerwear like an un-sized scarf or knit hat.",
        ),
        constraint_keywords=("size", "shoe", "fitted", "clutter"),
    ),
    "ring": CategoryRiskSpec(
        category="ring",
        label="Rings (Sizing & Relational Signal)",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=7,
        returnability="Low if resized or engraved",
        burden_note="Carries strong relational signal plus exact millimeter finger-size dependency.",
        risk_rationale=(
            "Rings carry both exact sizing constraints and unmistakable relational meaning — never buy blind without clear relationship + size confirmation."
        ),
        confirmation_question=(
            "Before looking at any ring designs, let's check sizing and the styles/metals you comfortably wear day-to-day."
        ),
        surprise_fallbacks=(
            "Choose confirmed metal/style in a lower-signal piece (simple necklace or bracelet) unless ring meaning & size are mutually clear.",
            "Design together using confirmed material/outfit clues.",
        ),
        constraint_keywords=("silver", "gold", "nickel", "ring"),
    ),
    "camera_lens_digital_gear": CategoryRiskSpec(
        category="camera_lens_digital_gear",
        label="Camera Lenses, Audio & Digital Peripherals",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=3,
        returnability="Moderate; high restocking/compatibility risk",
        burden_note="Wrong mount, focal length, switch feel, or driver support goes untouched.",
        risk_rationale=(
            "Camera lenses ('from wide-angle to telephoto, it is all a minefield'), earbuds, and keyboards require exact mount, spec, and ergonomic confirmation."
        ),
        confirmation_question=(
            "Specs and ergonomics on gear are super personal — do you already have an exact model/mount saved on a shortlist, or would you rather pick the spec yourself?"
        ),
        surprise_fallbacks=(
            "Let the recipient choose the exact spec from a pre-agreed budget cap and surprise them with the timing/card.",
            "Pivot to a confirmed shared concert or experience when they already own their daily kit.",
        ),
        constraint_keywords=("lens", "zoom", "keyboard", "earbuds", "camera", "clutter"),
    ),
    "health_supplements": CategoryRiskSpec(
        category="health_supplements",
        label="Vitamins, Fish Oil & Health Supplements",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=2,
        returnability="Non-returnable once opened",
        burden_note="Unwanted supplements create guilt and medication-interaction risk.",
        risk_rationale=(
            "Supplements are personal medical/dietary choices — never guess unless actively confirmed in current use."
        ),
        confirmation_question=(
            "I never want to guess with vitamins or health routines — is there an exact brand/regimen you already take and want restocked, or should we skip supplements?"
        ),
        surprise_fallbacks=(
            "Pivot to external comfort (warm shoulder wrap/massager) or tea matching confirmed dietary boundaries.",
        ),
        constraint_keywords=("supplement", "vitamin", "fish oil", "sugar", "dietary"),
    ),
    "non_refundable_experience": CategoryRiskSpec(
        category="non_refundable_experience",
        label="Fixed-Date Tickets & Non-Refundable Bookings",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=1,
        returnability="Non-refundable / rigid schedule lock-in",
        burden_note="Hard dates pressure the recipient to rearrange their calendar.",
        risk_rationale=(
            "Booking rigid, non-refundable tickets without confirming schedule & interest turns a gift into an obligation."
        ),
        confirmation_question=(
            "I found an outing I think you'd enjoy, and I haven't booked fixed dates yet — which of these two weekends feels low-key for you, or would you rather swap for another plan?"
        ),
        surprise_fallbacks=(
            "Present two flexible date windows + an explicit opt-out/swap clause inside the card before locking tickets.",
        ),
        constraint_keywords=("schedule", "stamina", "clutter"),
    ),
    "jewelry_metal": CategoryRiskSpec(
        category="jewelry_metal",
        label="Necklaces, Earrings, Bracelets & Pearls",
        sensitivity_tier=RiskSensitivityTier.MODERATE,
        requires_exact_spec=False,
        estimated_lead_days=2,
        returnability="Good if unworn and non-engraved",
        burden_note="Must match confirmed gold vs. silver tone and minimal vs. bold preference.",
        risk_rationale=(
            "Non-ring jewelry works well once metal tone (gold vs. silver) and scale (minimal vs. statement) are observed or confirmed."
        ),
        confirmation_question=(
            "I noticed you wear minimal gold pieces most days — do you prefer tiny everyday studs/pendants or something you save for dinners out?"
        ),
        surprise_fallbacks=(
            "Stick cleanly to observed metal tone and minimal proportions, or add a small jewelry organizer.",
        ),
        constraint_keywords=("silver", "gold", "nickel", "metal"),
    ),
    "custom_display_keepsake": CategoryRiskSpec(
        category="custom_display_keepsake",
        label="Custom Photo / Pet / Shared-Memory Keepsakes",
        sensitivity_tier=RiskSensitivityTier.MODERATE,
        requires_exact_spec=False,
        estimated_lead_days=7,
        returnability="Non-returnable (custom made)",
        burden_note="Requires >=1 real SharedMemoryAnchor, lead-time check, and display_consent.",
        risk_rationale=(
            "Custom keepsakes fail when fabricated without two-person history, ordered too late, or displayed publicly when the recipient prefers privacy."
        ),
        confirmation_question=(
            "If we make something from our trip/photo memories, would you prefer something tucked into a book/album or something framed on a desk?"
        ),
        surprise_fallbacks=(
            "Use a private handwritten card + printed ticket/photo page when display consent is private_only or production time is short.",
        ),
        constraint_keywords=("clutter", "privacy", "display", "figurine"),
    ),
    "flowers_bouquet": CategoryRiskSpec(
        category="flowers_bouquet",
        label="Fresh Flowers & Bouquets",
        sensitivity_tier=RiskSensitivityTier.MODERATE,
        requires_exact_spec=False,
        estimated_lead_days=1,
        returnability="Perishable",
        burden_note="Always check pollen, lily, and household pet toxicity constraints.",
        risk_rationale=(
            "Bouquets work well once flower allergies and pet-safety limits are cleared."
        ),
        confirmation_question=(
            "Are there any flowers or strong blooms (like lilies) you prefer to avoid indoors?"
        ),
        surprise_fallbacks=(
            "Choose low-scent greens/sunflowers if pollen-sensitive, or swap for single-origin tea + card.",
        ),
        constraint_keywords=("lily", "lilies", "pollen", "bouquet", "flower"),
    ),
    "food_and_tea": CategoryRiskSpec(
        category="food_and_tea",
        label="Tea, Coffee & Artisanal Snacks",
        sensitivity_tier=RiskSensitivityTier.LOW,
        requires_exact_spec=False,
        estimated_lead_days=1,
        returnability="Consumable / zero clutter",
        burden_note="Check sugar, caffeine, dietary allergies, and transit weight.",
        risk_rationale=(
            "Small curated tea, coffee, or snack picks matching confirmed habits beat sprawling gift baskets."
        ),
        confirmation_question=(
            "Any flavors or ingredients off-limits right now (caffeine, sugar, dietary notes) before I pick up a small treat?"
        ),
        surprise_fallbacks=(
            "Pick one small high-craft consumable directly matching ObservedInUse/ConfirmedLiked notes instead of a bloated gift pack.",
        ),
        constraint_keywords=("sugar", "caffeine", "nut allergy", "dairy", "gluten"),
    ),
    "wine_alcohol": CategoryRiskSpec(
        category="wine_alcohol",
        label="Wine, Spirits & Sparkling Bottles",
        sensitivity_tier=RiskSensitivityTier.HIGH_GATE,
        requires_exact_spec=True,
        estimated_lead_days=1,
        returnability="Heavy to carry; strictly gated on drinker status",
        burden_note="Never gift alcohol to non-drinkers or in restricted workplace settings.",
        risk_rationale=(
            "Alcohol requires confirming the recipient drinks, enjoys that varietal, and has no workplace/transit barrier."
        ),
        confirmation_question=(
            "Do you enjoy wine or sparkling bottles at home, or do you prefer non-alcoholic drinks?"
        ),
        surprise_fallbacks=(
            "Swap immediately to confirmed sparkling yuzu water, specialty tea, or light-roast coffee beans.",
        ),
        constraint_keywords=("alcohol", "non-drinker", "no wine", "no alcohol"),
    ),
    "books_decor": CategoryRiskSpec(
        category="books_decor",
        label="Books, Monographs & Desk Objects",
        sensitivity_tier=RiskSensitivityTier.MODERATE,
        requires_exact_spec=False,
        estimated_lead_days=2,
        returnability="Good; watch duplicate shelf copies & clutter",
        burden_note="Avoid bulky items if studio space or subway commute is constrained.",
        risk_rationale=(
            "Works well for observed reading tastes when checked against clutter constraints and past gifts."
        ),
        confirmation_question=(
            "Quick check so I don't hand you a duplicate — do you already own a copy of this edition?"
        ),
        surprise_fallbacks=(
            "Pair a handwritten margin note or bookmark with a lightweight tea/coffee pairing if shelf clutter is a hard constraint.",
        ),
        constraint_keywords=("clutter", "succulent", "plant", "figurine"),
    ),
    "health_relaxation_utility": CategoryRiskSpec(
        category="health_relaxation_utility",
        label="Comfort & Relaxation Utility (Neck/Shoulder Wrap)",
        sensitivity_tier=RiskSensitivityTier.LOW,
        requires_exact_spec=False,
        estimated_lead_days=2,
        returnability="High / practical everyday comfort",
        burden_note="Keep lightweight, intuitive to operate, and free of unrequested supplements.",
        risk_rationale=(
            "External comfort tools (shoulder/neck warmers) have low fit risk when confirmed helpful, unlike oral vitamins."
        ),
        confirmation_question=(
            "Do you prefer corded plug-in warmth or a lightweight rechargeable wrap for evening use?"
        ),
        surprise_fallbacks=(
            "Pair with a quiet shared tea afternoon and simple instructions.",
        ),
        constraint_keywords=("clutter",),
    ),
    "everyday_utility_low_risk": CategoryRiskSpec(
        category="everyday_utility_low_risk",
        label="Scarf, Mug, Organizer & Handwritten Card",
        sensitivity_tier=RiskSensitivityTier.LOW,
        requires_exact_spec=False,
        estimated_lead_days=1,
        returnability="High / zero clutter friction when single-item",
        burden_note="Prefer one well-chosen item over padded sets.",
        risk_rationale=(
            "Low-risk everyday items align reliably with observed beverage/commute habits and carry minimal fit failure."
        ),
        confirmation_question=(
            "Do you prefer neutral tones or a warmer accent for everyday winter/desk accessories?"
        ),
        surprise_fallbacks=(
            "Deliver a single verified everyday item paired with a specific handwritten card.",
        ),
        constraint_keywords=("clutter", "figurine"),
    ),
}

# Map common clue categories to canonical risk catalog keys.
CATEGORY_ALIAS_MAP: dict[str, str] = {
    "tea": "food_and_tea",
    "tea_coffee": "food_and_tea",
    "snacks": "food_and_tea",
    "snacks_drinks": "food_and_tea",
    "flowers": "flowers_bouquet",
    "flowers_allergy": "flowers_bouquet",
    "dietary_and_supplements": "health_supplements",
    "non_drinker_and_policy": "wine_alcohol",
    "music_concerts": "non_refundable_experience",
    "experience_hobby": "non_refundable_experience",
    "books": "books_decor",
    "home_utility": "everyday_utility_low_risk",
    "health_relaxation": "health_relaxation_utility",
    "hobby_motif": "everyday_utility_low_risk",
}


def resolve_risk_category(category: str) -> str:
    if category in CATEGORY_RISK_CATALOG:
        return category
    return CATEGORY_ALIAS_MAP.get(category, "everyday_utility_low_risk")


def check_confirm_before_surprise(
    category: str,
    clues: list[ClueEntry],
    *,
    recipient: RecipientProfile | None = None,
    shared_memories: list[SharedMemoryAnchor] | None = None,
    occasion: OccasionContext | None = None,
    past_gifts: list[PastGiftRecord] | None = None,
    estimated_cost_cents: int | None = None,
    reference_date: str = "2026-12-14",
) -> RiskAssessment:
    """Deterministically evaluate Confirm-Before-Surprise risk for a gift category."""
    canonical = resolve_risk_category(category)
    spec = CATEGORY_RISK_CATALOG[canonical]

    active_clues = [c for c in clues if not is_clue_expired(c, reference_date)]
    relevant_clues = [
        c
        for c in active_clues
        if resolve_risk_category(c.category) == canonical or c.category == category
    ]

    supporting_ids: list[str] = []
    gates: list[str] = []
    missing: list[str] = []
    logistics: list[str] = [
        f"Returnability: {spec.returnability}",
        f"Burden note: {spec.burden_note}",
    ]

    # 1. Check hard constraints & avoidance clues specifically targeting this category
    hard_conflicts: list[ClueEntry] = []
    for clue in active_clues:
        text_lower = f"{clue.category} {clue.statement}".lower()
        is_constraint = (
            clue.epistemic_tier == EpistemicTier.HARD_CONSTRAINT
            or clue.polarity in (CluePolarity.AVOIDS, CluePolarity.HARD_CONSTRAINT)
        )
        if not is_constraint:
            continue
        direct_match = resolve_risk_category(clue.category) == canonical or clue.category == category
        keyword_match = any(kw in text_lower for kw in spec.constraint_keywords)
        if direct_match or keyword_match:
            if "workplace" in clue.category and canonical != "wine_alcohol":
                continue
            hard_conflicts.append(clue)

    if hard_conflicts:
        gates.append("HARD_CONSTRAINT_CONFLICT")
        for hc in hard_conflicts:
            supporting_ids.append(hc.id)
            missing.append(f"Blocked by constraint [{hc.id}]: {hc.statement}")

    # 2. Check positive epistemic evidence
    verified_clues = [
        c
        for c in relevant_clues
        if not c.lint_flagged
        and c.polarity in (CluePolarity.LIKES, CluePolarity.LACKS)
        and c.epistemic_tier in (EpistemicTier.CONFIRMED_LIKED, EpistemicTier.OBSERVED_IN_USE)
    ]
    verified_exact = [c for c in verified_clues if c.exact_spec_verified]
    guess_or_mention = [
        c
        for c in relevant_clues
        if c.epistemic_tier in (EpistemicTier.UNVERIFIED_GUESS, EpistemicTier.MENTIONED_WISH)
        or c.lint_flagged
    ]

    for vc in verified_clues:
        supporting_ids.append(vc.id)

    if spec.sensitivity_tier == RiskSensitivityTier.HIGH_GATE:
        if not verified_exact:
            gates.append("MISSING_EXACT_SPEC")
            missing.append(
                f"{spec.label} requires an exact verified spec (ConfirmedLiked or ObservedInUse with exact_spec_verified=True)."
            )
            if any(c.epistemic_tier == EpistemicTier.UNVERIFIED_GUESS for c in guess_or_mention):
                gates.append("UNVERIFIED_GUESS_ONLY")
                missing.append("Current clue is only an UnverifiedGuess — do not gamble.")
            elif any(c.epistemic_tier == EpistemicTier.MENTIONED_WISH for c in guess_or_mention):
                missing.append("Casually mentioned/co-browsed item still requires exact spec confirmation.")
    elif spec.sensitivity_tier == RiskSensitivityTier.MODERATE:
        if not verified_clues:
            gates.append("PREFERENCE_UNCONFIRMED")
            missing.append(
                f"No ConfirmedLiked or ObservedInUse clue exists yet for {spec.label}; confirm taste/restrictions before buying."
            )

    # 3. Custom keepsake shared memory & display consent check
    if canonical == "custom_display_keepsake":
        memories = shared_memories or []
        if len(memories) == 0:
            gates.append("INSUFFICIENT_SHARED_MEMORY")
            missing.append("Zero SharedMemoryAnchor records exist — cannot justify a custom keepsake.")
        elif all(m.display_consent != DisplayConsent.YES for m in memories):
            gates.append("DISPLAY_CONSENT_UNKNOWN")
            missing.append(
                "No memory anchor has display_consent='yes'; keep personalization private (card/album) rather than public wall display."
            )

    # 4. Past-gift duplicate or missed-category warning
    if past_gifts:
        for pg in past_gifts:
            if resolve_risk_category(pg.category) == canonical or pg.category == category:
                if pg.outcome in (GiftOutcome.MISSED, GiftOutcome.RETURNED_OR_UNUSED):
                    gates.append("PAST_GIFT_MISSED_CATEGORY")
                    missing.append(
                        f"Past gift '{pg.title}' ({pg.given_date}) in this category missed: {pg.retro_adjust_next_time}"
                    )
                else:
                    logistics.append(
                        f"Recent past gift ({pg.given_date}): '{pg.title}' — avoid repeating exact same item."
                    )

    # 5. Deadline / Budget / Workplace compliance checks
    if occasion is not None:
        if spec.estimated_lead_days > occasion.days_until_occasion:
            gates.append("DEADLINE_EXCEEDS_LEAD_TIME")
            missing.append(
                f"Estimated lead time ({spec.estimated_lead_days}d) exceeds days remaining ({occasion.days_until_occasion}d)."
            )
        if estimated_cost_cents is not None and estimated_cost_cents > occasion.budget_cap_cents:
            gates.append("BUDGET_EXCEEDED")
            missing.append("Estimated cost exceeds declared occasion budget cap.")

    if recipient and recipient.workplace_policy_limit_cents is not None:
        if (
            estimated_cost_cents is not None
            and estimated_cost_cents > recipient.workplace_policy_limit_cents
        ):
            gates.append("WORKPLACE_POLICY_EXCEEDED")
            missing.append(
                f"Exceeds workplace compliance limit ({recipient.workplace_policy_note or 'verify team cap'})."
            )
        else:
            logistics.append(
                f"Workplace policy reminder: {recipient.workplace_policy_note or 'verify actual team policy; do not assume.'}"
            )

    # Deduplicate while preserving order
    unique_gates = tuple(dict.fromkeys(gates))
    unique_clues = tuple(dict.fromkeys(supporting_ids))
    unique_missing = tuple(dict.fromkeys(missing))

    if "HARD_CONSTRAINT_CONFLICT" in unique_gates:
        decision = RiskDecision.BLOCKED_BY_CONSTRAINT
    elif unique_gates:
        decision = RiskDecision.CONFIRM_FIRST
    else:
        decision = RiskDecision.SAFE_TO_BUY

    return RiskAssessment(
        category=canonical,
        category_label=spec.label,
        sensitivity_tier=spec.sensitivity_tier,
        decision=decision,
        triggered_gates=unique_gates,
        supporting_clue_ids=unique_clues,
        missing_confirmations=unique_missing,
        confirmation_questions=(spec.confirmation_question,),
        surprise_preserving_fallbacks=spec.surprise_fallbacks,
        logistics_notes=tuple(logistics),
        estimated_lead_days=spec.estimated_lead_days,
    )
