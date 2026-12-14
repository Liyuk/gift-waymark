"""Evidence-gated 3-track planner, grounded card-note composer, anti-fabrication checks, and retro loop."""

from __future__ import annotations

import re
from typing import Any

from .clues import ClueNotebookStore, check_display_consent, is_clue_expired
from .models import (
    BoundaryViolationError,
    ClueEntry,
    CluePolarity,
    DisplayConsent,
    EpistemicTier,
    GiftOutcome,
    OccasionContext,
    PastGiftRecord,
    RecipientProfile,
    RiskDecision,
    SharedMemoryAnchor,
    TrackRecommendation,
    TrackStatus,
    TrackType,
    ensure_int_cents,
    format_cents,
)
from .risk import CATEGORY_RISK_CATALOG, check_confirm_before_surprise, resolve_risk_category

_URL_PATTERN = re.compile(r"https?://", re.IGNORECASE)
_SKU_PATTERN = re.compile(r"\b(?:SKU|ASIN|B0[A-Z0-9]{8})\b")

_EXPERIENCE_KEYWORDS = (
    "concert",
    "music",
    "ramen",
    "meal",
    "dinner",
    "walk",
    "tea house",
    "museum",
    "exhibition",
    "theater",
    "hot spring",
    "massage",
    "bouldering",
    "coffee",
    "trip",
)


def assert_no_fabricated_commerce(text: str) -> None:
    """Enforce offline anti-fabrication invariant: no synthetic retail URLs or SKU codes."""
    if _URL_PATTERN.search(text) or _SKU_PATTERN.search(text):
        raise BoundaryViolationError(
            "Anti-fabrication gate rejected unverified URL or SKU in offline plan output."
        )


def _effective_budget_cap(
    occasion: OccasionContext,
    recipient: RecipientProfile,
    override_budget_cents: int | None,
) -> tuple[int, int, str | None]:
    requested_cap = (
        ensure_int_cents(override_budget_cents, "budget_cap_cents")
        if override_budget_cents is not None
        else occasion.budget_cap_cents
    )
    if recipient.workplace_policy_limit_cents is not None:
        if requested_cap > recipient.workplace_policy_limit_cents:
            return (
                requested_cap,
                recipient.workplace_policy_limit_cents,
                (
                    f"Requested budget ({format_cents(requested_cap)}) exceeds workplace compliance limit "
                    f"({format_cents(recipient.workplace_policy_limit_cents)}: "
                    f"{recipient.workplace_policy_note or 'verify team policy'})."
                ),
            )
    return requested_cap, requested_cap, None


def _is_experience_clue(clue: ClueEntry) -> bool:
    text = f"{clue.category} {clue.statement}".lower()
    return any(kw in text for kw in _EXPERIENCE_KEYWORDS)


def _plan_generic_track(
    *,
    recipient: RecipientProfile,
    clues: list[ClueEntry],
    occasion: OccasionContext,
    past_gifts: list[PastGiftRecord],
    effective_cap_cents: int,
    requested_cap_cents: int,
    policy_warning: str | None,
) -> tuple[TrackRecommendation, list[dict[str, Any]]]:
    active_clues = [c for c in clues if not is_clue_expired(c, occasion.reference_date)]

    # Evaluate every positive clue category through the Confirm-Before-Surprise Risk Matrix
    positive_clues = [
        c
        for c in active_clues
        if c.polarity in (CluePolarity.LIKES, CluePolarity.LACKS)
    ]

    risk_reports: list[dict[str, Any]] = []
    seen_categories: set[str] = set()
    safe_candidates: list[tuple[ClueEntry, Any]] = []
    gated_candidates: list[tuple[ClueEntry, Any]] = []

    for clue in positive_clues:
        canonical = resolve_risk_category(clue.category)
        if canonical in seen_categories and not clue.exact_spec_verified:
            continue
        seen_categories.add(canonical)
        assessment = check_confirm_before_surprise(
            clue.category,
            active_clues,
            recipient=recipient,
            occasion=occasion,
            past_gifts=past_gifts,
            estimated_cost_cents=min(effective_cap_cents, max(2000, effective_cap_cents // 2)),
            reference_date=occasion.reference_date,
        )
        ra_dict = assessment.to_dict()
        ra_dict["lint_blocked"] = clue.lint_flagged
        risk_reports.append(ra_dict)
        if clue.lint_flagged:
            gated_candidates.append((clue, assessment))
        elif assessment.decision == RiskDecision.SAFE_TO_BUY and not clue.lint_flagged:
            safe_candidates.append((clue, assessment))
        else:
            gated_candidates.append((clue, assessment))

    # Avoid recommending experience-only clues inside Generic track if everyday items exist
    generic_safe = [pair for pair in safe_candidates if not _is_experience_clue(pair[0])]
    if not generic_safe and safe_candidates:
        generic_safe = safe_candidates

    blocking_reasons: list[str] = []
    if policy_warning:
        blocking_reasons.append(policy_warning)

    # Check clutter / minimalist constraint
    clutter_constraints = [
        c
        for c in active_clues
        if c.epistemic_tier == EpistemicTier.HARD_CONSTRAINT
        and any(w in c.statement.lower() for w in ("clutter", "minimalist", "figurine", "transit", "subway"))
    ]

    # Collect high-gate warnings from unverified guesses / mentions to surface transparently
    confirmation_qs: list[str] = []
    pivots: list[str] = []
    for clue, assessment in gated_candidates:
        if clue.lint_flagged:
            blocking_reasons.append(
                f"Anti-stereotype lint blocked clue [{clue.id}]: {' '.join(clue.lint_reasons)}"
            )
            continue
        blocking_reasons.append(
            f"[{clue.id}] ({clue.category}) -> {assessment.decision.value}: "
            + (assessment.missing_confirmations[0] if assessment.missing_confirmations else "Needs confirmation")
        )
        for q in assessment.confirmation_questions:
            if q not in confirmation_qs:
                confirmation_qs.append(q)
        for p in assessment.surprise_preserving_fallbacks:
            if p not in pivots:
                pivots.append(p)

    if generic_safe and not (recipient.lacks_nothing and clutter_constraints):
        best_clue, best_risk = generic_safe[0]
        canonical = resolve_risk_category(best_clue.category)
        cat_spec = CATEGORY_RISK_CATALOG[canonical]

        if effective_cap_cents < 1500:
            est_cost = effective_cap_cents
        else:
            # Sensible single-item allocation strictly <= effective_cap_cents (no padded bundles)
            est_cost = min(effective_cap_cents, max(2200, int(effective_cap_cents * 0.65 // 100 * 100)))

        # Tailor direction cleanly without inventing SKUs/URLs
        direction = (
            f"Single focused {cat_spec.label.lower()} pick grounded in [{best_clue.id}]: "
            f"{best_clue.statement}"
        )
        criteria = [
            f"Anchor strictly to verified clue [{best_clue.id}] ({best_clue.epistemic_tier.value}).",
            "Keep to one intentional item — avoid padded multi-item gift packs.",
            f"Stay within total cap ({format_cents(effective_cap_cents)} incl. shipping/tax).",
            "Offline anti-fabrication check: verify local stock, seller return window, and exact delivery date before purchase.",
        ]
        if clutter_constraints:
            criteria.append(
                f"Respect space/transit limit [{clutter_constraints[0].id}]: choose lightweight consumable or compact utility only."
            )

        status = TrackStatus.RECOMMENDED
        if best_risk.estimated_lead_days > occasion.days_until_occasion:
            status = TrackStatus.DISABLED_DEADLINE_INFEASIBLE
            blocking_reasons.append(
                f"Required lead days ({best_risk.estimated_lead_days}d) exceed days left ({occasion.days_until_occasion}d)."
            )

        rec = TrackRecommendation(
            track=TrackType.GENERIC,
            title="Track 1 · Generic (Everyday Fit)",
            status=status,
            category=canonical,
            direction_summary=direction,
            why_this_fits=(
                f"Backed by verified evidence [{best_clue.id}] ({best_clue.source_context}). "
                f"Low return friction and zero blind guessing."
            ),
            selection_criteria=tuple(criteria),
            cited_clue_ids=(best_clue.id,),
            cited_memory_ids=(),
            estimated_cost_cents=est_cost,
            within_budget_cap=est_cost <= requested_cap_cents,
            lead_days_required=best_risk.estimated_lead_days,
            deadline_feasible=best_risk.estimated_lead_days <= occasion.days_until_occasion,
            blocking_reasons=tuple(blocking_reasons),
            confirmation_questions=tuple(confirmation_qs[:2]),
            surprise_preserving_pivots=tuple(pivots[:2]),
        )
        return rec, risk_reports

    # Either recipient lacks nothing + clutter constraint, or only unverified/high-gate clues exist
    if recipient.lacks_nothing and clutter_constraints:
        reason = (
            f"Recipient has lacks_nothing=True plus space constraint [{clutter_constraints[0].id}] "
            "— physical generic items are intentionally deprioritized in favor of Track 3 (Experience)."
        )
        blocking_reasons.insert(0, reason)
        status = TrackStatus.DISABLED_CONSTRAINT_CONFLICT
        summary = "Physical generic items deprioritized (recipient lacks nothing & dislikes clutter)."
        why = "Avoid adding unwanted objects when a recipient already owns what they need and guards home space."
        est_cost = 0
    else:
        status = TrackStatus.NEEDS_CONFIRMATION
        summary = (
            "No High-Gate-safe everyday item is verified yet — confirm preference before buying."
        )
        why = (
            "All candidate physical categories either lack exact verified specs or carry hard constraints / stereotype flags."
        )
        est_cost = min(effective_cap_cents, 3500)

    rec = TrackRecommendation(
        track=TrackType.GENERIC,
        title="Track 1 · Generic (Everyday Fit)",
        status=status,
        category="everyday_utility_low_risk",
        direction_summary=summary,
        why_this_fits=why,
        selection_criteria=(
            "Do not buy blind into High-Gate categories (shade, scent, sizing, lenses, supplements).",
            "Either ask one targeted confirmation question or pair a simple handwritten card with a lightweight consumable.",
            "Offline anti-fabrication check: confirm region availability & zero-burden exchange policy.",
        ),
        cited_clue_ids=tuple(c.id for c, _ in gated_candidates[:2]),
        cited_memory_ids=(),
        estimated_cost_cents=est_cost,
        within_budget_cap=est_cost <= requested_cap_cents,
        lead_days_required=2,
        deadline_feasible=2 <= occasion.days_until_occasion,
        blocking_reasons=tuple(blocking_reasons),
        confirmation_questions=tuple(confirmation_qs[:2]),
        surprise_preserving_pivots=tuple(pivots[:2]),
    )
    return rec, risk_reports


def _plan_custom_track(
    *,
    recipient: RecipientProfile,
    clues: list[ClueEntry],
    shared_memories: list[SharedMemoryAnchor],
    occasion: OccasionContext,
    effective_cap_cents: int,
    requested_cap_cents: int,
    policy_warning: str | None,
) -> TrackRecommendation:
    # HARD GATE: >= 1 SharedMemoryAnchor required!
    if len(shared_memories) == 0:
        reasons = [
            "INSUFFICIENT_SHARED_MEMORY: Zero SharedMemoryAnchor records exist for this recipient.",
            "Custom track is hard-gated so the planner never invents sentimental stories or hollow engraved trinkets.",
        ]
        if policy_warning:
            reasons.append(policy_warning)
        return TrackRecommendation(
            track=TrackType.CUSTOM,
            title="Track 2 · Custom ('Why This Specific One')",
            status=TrackStatus.DISABLED_INSUFFICIENT_SHARED_MEMORY,
            category="custom_display_keepsake",
            direction_summary="Disabled — zero shared two-person memory anchors recorded.",
            why_this_fits=(
                "Without genuine shared history between giver and recipient, customization degrades into generic merchandise."
            ),
            selection_criteria=(
                "Add at least one verified SharedMemoryAnchor (trip stub, shared photo, postcard, inside joke) before unlocking custom items.",
                "Use Track 1 (Generic) or a brief sincere thank-you card instead.",
            ),
            cited_clue_ids=(),
            cited_memory_ids=(),
            estimated_cost_cents=0,
            within_budget_cap=True,
            lead_days_required=0,
            deadline_feasible=True,
            blocking_reasons=tuple(reasons),
            confirmation_questions=(),
            surprise_preserving_pivots=(
                "Stick to a grounded handwritten card thanking them specifically without fabricated nostalgia.",
            ),
        )

    active_clues = [c for c in clues if not is_clue_expired(c, occasion.reference_date)]
    clutter_constraints = [
        c
        for c in active_clues
        if c.epistemic_tier == EpistemicTier.HARD_CONSTRAINT
        and any(w in c.statement.lower() for w in ("clutter", "minimalist", "figurine", "display"))
    ]

    public_anchors = [m for m in shared_memories if m.display_consent == DisplayConsent.YES]
    private_anchors = [m for m in shared_memories if m.display_consent == DisplayConsent.PRIVATE_ONLY]
    chosen = public_anchors[0] if public_anchors else shared_memories[0]

    # Decide between physical fabricated custom piece (7d lead time + display consent + no clutter conflict)
    # vs. zero-clutter private handwritten/ticket-stub keepsake (1d lead time).
    can_physical_display = (
        len(public_anchors) > 0
        and len(clutter_constraints) == 0
        and occasion.days_until_occasion >= 7
        and effective_cap_cents >= 2500
    )

    blocking_reasons: list[str] = []
    if policy_warning:
        blocking_reasons.append(policy_warning)

    for anchor in private_anchors:
        ok, msg = check_display_consent(anchor, requires_public_display=True)
        if not ok:
            blocking_reasons.append(msg)

    if clutter_constraints:
        blocking_reasons.append(
            f"Clutter constraint [{clutter_constraints[0].id}] forbids bulky framed/desk displays — restrict custom keepsake to flat paper/digital artifact."
        )

    if len(public_anchors) > 0 and occasion.days_until_occasion < 7:
        blocking_reasons.append(
            f"Physical custom fabrication typically needs 7+ days (only {occasion.days_until_occasion}d remaining) — shifted to flat/card format."
        )

    if can_physical_display:
        est_cost = min(effective_cap_cents, max(2800, int(effective_cap_cents * 0.45 // 100 * 100)))
        lead_days = 7
        direction = (
            f"Custom memory piece anchored to [{chosen.id}] ({chosen.event_date} · {chosen.place_or_artifact}): "
            f"curated city map print, mini trip booklet, or pressed ticket-stub keepsake."
        )
        criteria = [
            f"Build directly from real memory [{chosen.id}] ({chosen.summary}) — do not invent extra backstory.",
            "Respect display_consent='yes' and keep scale restrained (a few meaningful details beat a crowded collage).",
            "Verify print/custom shop turnaround & shipping cutoff before placing non-returnable order.",
            f"Keep custom item + shipping <= {format_cents(effective_cap_cents)}.",
        ]
        pivots = (
            "If print lead time slips, deliver an annotated ticket-stub card on the day and assemble the print together afterward.",
        )
    else:
        # Private, flat, zero-clutter, rapid-turnaround custom artifact
        est_cost = min(effective_cap_cents, 1800)
        lead_days = 1
        direction = (
            f"Low-footprint private keepsake built from [{chosen.id}] ({chosen.place_or_artifact}): "
            f"handwritten letter + curated printed ticket/photo page or private song-lyric page."
        )
        criteria = [
            f"Use authentic anchor [{chosen.id}] ({chosen.summary}) inside a flat keepsake that respects private_only / no-clutter bounds.",
            "Do not order wall frames or pet figurines without explicit display consent.",
            "Zero shipping delay risk: printable locally or handwritten before the occasion.",
        ]
        pivots = (
            "Pair the flat keepsake with a Track 1 consumable or Track 3 experience without forcing shelf storage.",
        )

    custom_questions: tuple[str, ...] = ()
    if can_physical_display:
        custom_questions = (
            "Confirm custom turnaround window before committing to non-returnable production.",
        )
    elif not clutter_constraints:
        custom_questions = (
            "Would you rather keep this memory tucked into a private album/letter or out on a shelf?",
        )

    return TrackRecommendation(
        track=TrackType.CUSTOM,
        title="Track 2 · Custom ('Why This Specific One')",
        status=TrackStatus.RECOMMENDED,
        category="custom_display_keepsake",
        direction_summary=direction,
        why_this_fits=(
            f"Unlocked by {len(shared_memories)} verified SharedMemoryAnchor(s) — carries real two-person context "
            f"rather than generic personalization."
        ),
        selection_criteria=tuple(criteria),
        cited_clue_ids=tuple(c.id for c in clutter_constraints[:1]),
        cited_memory_ids=(chosen.id,),
        estimated_cost_cents=est_cost,
        within_budget_cap=est_cost <= requested_cap_cents,
        lead_days_required=lead_days,
        deadline_feasible=lead_days <= occasion.days_until_occasion,
        blocking_reasons=tuple(blocking_reasons),
        confirmation_questions=custom_questions,
        surprise_preserving_pivots=pivots,
    )


def _plan_experience_track(
    *,
    recipient: RecipientProfile,
    clues: list[ClueEntry],
    occasion: OccasionContext,
    effective_cap_cents: int,
    requested_cap_cents: int,
    policy_warning: str | None,
) -> TrackRecommendation:
    active_clues = [c for c in clues if not is_clue_expired(c, occasion.reference_date)]

    verified_exp = [
        c
        for c in active_clues
        if not c.lint_flagged
        and c.polarity == CluePolarity.LIKES
        and c.epistemic_tier in (EpistemicTier.CONFIRMED_LIKED, EpistemicTier.OBSERVED_IN_USE)
        and _is_experience_clue(c)
    ]
    mentioned_exp = [
        c
        for c in active_clues
        if not c.lint_flagged
        and c.polarity == CluePolarity.LIKES
        and c.epistemic_tier in (EpistemicTier.MENTIONED_WISH, EpistemicTier.UNVERIFIED_GUESS)
        and _is_experience_clue(c)
    ]
    dietary_constraints = [
        c
        for c in active_clues
        if c.epistemic_tier == EpistemicTier.HARD_CONSTRAINT
        and any(w in c.statement.lower() for w in ("sugar", "alcohol", "non-drinker", "dietary", "stamina"))
    ]

    opt_out_clause = (
        "Mandatory Opt-Out & Swap Room: Keep reservations refundable/flexible and include an explicit note — "
        "'No fixed tickets locked yet; pick whichever day feels restorative, or swap freely for a quiet coffee/walk.'"
    )

    blocking_reasons: list[str] = []
    if policy_warning:
        blocking_reasons.append(policy_warning)

    if verified_exp:
        anchor_clue = verified_exp[0]
        est_cost = min(effective_cap_cents, max(2500, int(effective_cap_cents * 0.75 // 100 * 100)))
        # Ensure team/mentor boundaries stay unpressured
        if recipient.relationship in ("colleague", "tech_mentor") and effective_cap_cents <= 5000:
            est_cost = min(effective_cap_cents, 3000)

        criteria = [
            f"Confirmed recipient interest via [{anchor_clue.id}] — never disguise a giver-only hobby as their gift.",
            f"Total outing cost (tickets + meal + transit) capped strictly <= {format_cents(effective_cap_cents)}.",
            "Keep itinerary unhurried; avoid packing multiple stops back-to-back.",
            "Do not buy non-refundable fixed-date tickets until schedule is mutually confirmed.",
        ]
        if dietary_constraints:
            criteria.append(
                f"Enforce dietary/health constraint [{dietary_constraints[0].id}]: {dietary_constraints[0].statement}"
            )
        if mentioned_exp:
            blocking_reasons.append(
                f"Do not swap in casually mentioned activity [{mentioned_exp[0].id}] ({mentioned_exp[0].statement}) without confirming sustained interest."
            )

        return TrackRecommendation(
            track=TrackType.EXPERIENCE,
            title="Track 3 · Experience ('When They Lack Nothing')",
            status=TrackStatus.RECOMMENDED,
            category="non_refundable_experience",
            direction_summary=(
                f"Flexible shared-time invitation anchored to [{anchor_clue.id}]: {anchor_clue.statement}"
            ),
            why_this_fits=(
                "Gifts shared, unhurried time instead of adding objects — ideal when the recipient lacks nothing or guards home space."
                if recipient.lacks_nothing
                else "Balances object gifts with a verified shared activity and full calendar flexibility."
            ),
            selection_criteria=tuple(criteria),
            cited_clue_ids=tuple([anchor_clue.id] + [dc.id for dc in dietary_constraints[:1]]),
            cited_memory_ids=(),
            estimated_cost_cents=est_cost,
            within_budget_cap=est_cost <= requested_cap_cents,
            lead_days_required=1,
            deadline_feasible=1 <= occasion.days_until_occasion,
            blocking_reasons=tuple(blocking_reasons),
            confirmation_questions=(
                "Offer two low-key weekend windows first rather than locking a non-refundable booking.",
            ),
            surprise_preserving_pivots=(
                "Wrap a simple invitation card listing 2 flexible options + an explicit swap/decline escape hatch.",
            ),
            opt_out_clause=opt_out_clause,
        )

    # No confirmed experience clue yet -> Needs confirmation (prevents giver hobby disguise!)
    blocking_reasons.append(
        "No ConfirmedLiked/ObservedInUse experience clue exists — confirm recipient genuinely wants this activity before planning (never disguise a giver hobby)."
    )
    if mentioned_exp:
        blocking_reasons.append(
            f"Only casual mention [{mentioned_exp[0].id}] exists: '{mentioned_exp[0].statement}'."
        )
    est_cost = min(effective_cap_cents, 3000)
    return TrackRecommendation(
        track=TrackType.EXPERIENCE,
        title="Track 3 · Experience ('When They Lack Nothing')",
        status=TrackStatus.NEEDS_CONFIRMATION,
        category="non_refundable_experience",
        direction_summary=(
            "Low-key coffee/tea or casual meal invitation pending explicit interest & schedule confirmation."
        ),
        why_this_fits=(
            "Prevents booking an unwanted outing or obligating a colleague/acquaintance to spend extra personal time."
        ),
        selection_criteria=(
            "Verify recipient actually enjoys an outing vs. preferring a solo/lightweight desk treat.",
            f"Keep all costs <= {format_cents(effective_cap_cents)} with zero reciprocity obligation.",
        ),
        cited_clue_ids=tuple(c.id for c in mentioned_exp[:1]),
        cited_memory_ids=(),
        estimated_cost_cents=est_cost,
        within_budget_cap=est_cost <= requested_cap_cents,
        lead_days_required=1,
        deadline_feasible=1 <= occasion.days_until_occasion,
        blocking_reasons=tuple(blocking_reasons),
        confirmation_questions=(
            "Would you enjoy grabbing a relaxed coffee/tea next week, or is a small desk treat easier during this busy stretch?",
        ),
        surprise_preserving_pivots=(
            "If relationship is light/workplace, skip personal outings and offer a small verified consumable + card instead.",
        ),
        opt_out_clause=opt_out_clause,
    )


def generate_clarifying_questions(
    *,
    tracks: list[TrackRecommendation],
    risk_assessments: list[dict[str, Any]],
    limit: int = 3,
) -> list[str]:
    """Return ONLY targeted follow-up questions that change a branch decision (max 3)."""
    questions: list[str] = []
    for ra in risk_assessments:
        if ra.get("lint_blocked"):
            continue
        if ra["decision"] == RiskDecision.CONFIRM_FIRST.value:
            for q in ra["confirmation_questions"]:
                if q not in questions:
                    questions.append(q)
    for t in tracks:
        if t.status in (TrackStatus.RECOMMENDED, TrackStatus.NEEDS_CONFIRMATION):
            for q in t.confirmation_questions:
                if q not in questions:
                    questions.append(q)
    return questions[:limit]


def generate_card_note_draft(
    *,
    recipient: RecipientProfile,
    occasion: OccasionContext,
    clues: list[ClueEntry],
    shared_memories: list[SharedMemoryAnchor],
) -> dict[str, Any]:
    """Compose a brief, honest gift card note citing ONLY verified clues and real shared memories."""
    active = [c for c in clues if not is_clue_expired(c, occasion.reference_date)]
    verified_clues = [
        c
        for c in active
        if not c.lint_flagged
        and c.polarity == CluePolarity.LIKES
        and c.epistemic_tier in (EpistemicTier.CONFIRMED_LIKED, EpistemicTier.OBSERVED_IN_USE)
    ]

    cited_clue_ids: list[str] = []
    cited_memory_ids: list[str] = []

    if shared_memories:
        mem = shared_memories[0]
        cited_memory_ids.append(mem.id)
        if verified_clues:
            vc = verified_clues[0]
            cited_clue_ids.append(vc.id)
            draft = (
                f"Happy {occasion.title}, {recipient.name}! Still thinking fondly of {mem.place_or_artifact} "
                f"({mem.event_date}). Kept this focused on something you genuinely enjoy ({vc.statement.lower()})"
                f" — zero pressure to keep or schedule anything on a fixed clock; wishing you an easy, bright week ahead."
            )
        else:
            draft = (
                f"Happy {occasion.title}, {recipient.name}! Wanted to mark the day with a small note "
                f"from {mem.place_or_artifact} ({mem.event_date}). No obligations — just glad we've shared that time."
            )
    elif verified_clues:
        vc = verified_clues[0]
        cited_clue_ids.append(vc.id)
        if recipient.relationship in ("tech_mentor", "colleague"):
            draft = (
                f"Thank you for all your thoughtful guidance this year, {recipient.name}. "
                f"Picked up a small token aligned with your routine ({vc.statement.lower()}) — strictly a small thank-you with zero expectations."
            )
        else:
            draft = (
                f"Wishing you a relaxed {occasion.title}, {recipient.name}! "
                f"Kept this simple around what you actually reach for ({vc.statement.lower()}), with zero rush."
            )
    else:
        draft = (
            f"Wishing you a restful {occasion.title}, {recipient.name}. "
            f"No pressure at all — just wanted to pass along warm wishes and let you pick what feels most useful."
        )

    assert_no_fabricated_commerce(draft)
    return {
        "draft_text": draft,
        "cited_clue_ids": cited_clue_ids,
        "cited_memory_ids": cited_memory_ids,
        "zero_reciprocity_pressure": True,
        "grounded_only": True,
    }


def evaluate_gift_plan(
    store: ClueNotebookStore,
    recipient_id: str,
    *,
    occasion_id: str | None = None,
    budget_cap_cents: int | None = None,
    days_until_occasion: int | None = None,
) -> dict[str, Any]:
    """Evaluate 3-track gifting plan for a recipient under epistemic, risk, memory, and budget gates."""
    recipient = store.get_recipient(recipient_id)
    clues = store.list_clues(recipient_id)
    memories = store.list_shared_memories(recipient_id)
    past_gifts = store.list_past_gifts(recipient_id)
    occasions = store.list_occasions(recipient_id)

    if occasion_id is not None:
        matched = [o for o in occasions if o.id == occasion_id]
        if not matched:
            raise KeyError(f"Unknown occasion_id {occasion_id} for recipient {recipient_id}")
        base_occasion = matched[0]
    elif occasions:
        base_occasion = occasions[0]
    else:
        base_occasion = OccasionContext(
            id=f"occ_{recipient_id}_adhoc",
            recipient_id=recipient_id,
            title="Thoughtful Occasion",
            occasion_type="general",
            occasion_date="2026-12-28",
            days_until_occasion=14,
            budget_cap_cents=5000,
        )

    occasion = OccasionContext(
        id=base_occasion.id,
        recipient_id=base_occasion.recipient_id,
        title=base_occasion.title,
        occasion_type=base_occasion.occasion_type,
        occasion_date=base_occasion.occasion_date,
        days_until_occasion=(
            days_until_occasion if days_until_occasion is not None else base_occasion.days_until_occasion
        ),
        budget_cap_cents=(
            ensure_int_cents(budget_cap_cents, "budget_cap_cents")
            if budget_cap_cents is not None
            else base_occasion.budget_cap_cents
        ),
        currency=base_occasion.currency,
        reference_date=base_occasion.reference_date,
    )

    requested_cap, effective_cap, policy_warning = _effective_budget_cap(
        occasion, recipient, budget_cap_cents
    )

    generic_track, risk_reports = _plan_generic_track(
        recipient=recipient,
        clues=clues,
        occasion=occasion,
        past_gifts=past_gifts,
        effective_cap_cents=effective_cap,
        requested_cap_cents=requested_cap,
        policy_warning=policy_warning,
    )
    custom_track = _plan_custom_track(
        recipient=recipient,
        clues=clues,
        shared_memories=memories,
        occasion=occasion,
        effective_cap_cents=effective_cap,
        requested_cap_cents=requested_cap,
        policy_warning=policy_warning,
    )
    experience_track = _plan_experience_track(
        recipient=recipient,
        clues=clues,
        occasion=occasion,
        effective_cap_cents=effective_cap,
        requested_cap_cents=requested_cap,
        policy_warning=policy_warning,
    )

    tracks = [generic_track, custom_track, experience_track]
    clarifying_qs = generate_clarifying_questions(tracks=tracks, risk_assessments=risk_reports)
    card_note = generate_card_note_draft(
        recipient=recipient,
        occasion=occasion,
        clues=clues,
        shared_memories=memories,
    )

    # Anti-fabrication audit over all serialized track text
    for t in tracks:
        assert_no_fabricated_commerce(
            " ".join([t.direction_summary, t.why_this_fits, *t.selection_criteria])
        )

    return {
        "recipient": recipient.to_dict(),
        "occasion": occasion.to_dict(),
        "budget_governance": {
            "requested_cap_cents": requested_cap,
            "effective_cap_cents": effective_cap,
            "requested_cap_formatted": format_cents(requested_cap, occasion.currency),
            "effective_cap_formatted": format_cents(effective_cap, occasion.currency),
            "workplace_policy_warning": policy_warning,
            "zero_reciprocity_pressure": True,
        },
        "tracks": [t.to_dict() for t in tracks],
        "risk_assessments": risk_reports,
        "clarifying_questions": clarifying_qs,
        "card_note_draft": card_note,
        "past_gifts": [g.to_dict() for g in past_gifts],
        "anti_fabrication_gate": {
            "offline_no_browse": True,
            "fabricated_urls_or_skus": 0,
            "checklist": [
                "Verify live regional availability and stock before purchasing.",
                "Verify final price (including shipping, wrapping, and companion costs) <= budget cap.",
                "Confirm exchange/return policy or opt-out window before committing.",
            ],
        },
        "stereotype_flags": [
            c.to_dict() for c in clues if c.lint_flagged
        ],
    }


def record_retrospective(
    store: ClueNotebookStore,
    *,
    record_id: str,
    recipient_id: str,
    given_date: str,
    occasion: str,
    track: TrackType,
    category: str,
    title: str,
    cost_cents: int,
    outcome: GiftOutcome,
    what_landed: str,
    adjust_next_time: str,
    how_to_celebrate_next: str,
    follow_up_clue: ClueEntry | None = None,
) -> dict[str, Any]:
    """Log post-gift retrospective and optionally store a refined follow-up clue."""
    gift = PastGiftRecord(
        id=record_id,
        recipient_id=recipient_id,
        given_date=given_date,
        occasion=occasion,
        track=track,
        category=category,
        title=title,
        cost_cents=cost_cents,
        outcome=outcome,
        retro_what_landed=what_landed,
        retro_adjust_next_time=adjust_next_time,
        how_to_celebrate_next=how_to_celebrate_next,
    )
    store.add_past_gift(gift)
    saved_clue = None
    if follow_up_clue is not None:
        saved_clue = store.add_clue(follow_up_clue, strict_lint=True).to_dict()
    return {
        "past_gift": gift.to_dict(),
        "follow_up_clue": saved_clue,
    }
