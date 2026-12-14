"""Domain models, epistemic enums, and validation helpers for gift-waymark."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from enum import StrEnum
from typing import Any


class StereotypeViolationError(ValueError):
    """Raised when a clue relies on gender, zodiac, job-title, or price stereotyping."""


class BoundaryViolationError(ValueError):
    """Raised when an operation violates anti-fabrication, approval, or consent invariants."""


class BudgetValidationError(ValueError):
    """Raised when a monetary amount is negative, uses float, or breaks ceiling invariants."""


class EpistemicTier(StrEnum):
    CONFIRMED_LIKED = "ConfirmedLiked"
    OBSERVED_IN_USE = "ObservedInUse"
    MENTIONED_WISH = "MentionedWish"
    HARD_CONSTRAINT = "HardConstraint"
    UNVERIFIED_GUESS = "UnverifiedGuess"


class CluePolarity(StrEnum):
    LIKES = "likes"
    LACKS = "lacks"
    AVOIDS = "avoids"
    HARD_CONSTRAINT = "hard_constraint"


class DisplayConsent(StrEnum):
    YES = "yes"
    PRIVATE_ONLY = "private_only"
    UNKNOWN = "unknown"


class RiskSensitivityTier(StrEnum):
    LOW = "Low"
    MODERATE = "Moderate"
    HIGH_GATE = "High-Gate"


class RiskDecision(StrEnum):
    SAFE_TO_BUY = "Safe to Buy"
    CONFIRM_FIRST = "Confirm First — Do Not Gamble"
    BLOCKED_BY_CONSTRAINT = "Blocked by Hard Constraint"


class TrackType(StrEnum):
    GENERIC = "generic"
    CUSTOM = "custom"
    EXPERIENCE = "experience"


class TrackStatus(StrEnum):
    RECOMMENDED = "RECOMMENDED"
    NEEDS_CONFIRMATION = "NEEDS_CONFIRMATION"
    DISABLED_INSUFFICIENT_SHARED_MEMORY = "DISABLED_INSUFFICIENT_SHARED_MEMORY"
    DISABLED_DEADLINE_INFEASIBLE = "DISABLED_DEADLINE_INFEASIBLE"
    DISABLED_CONSTRAINT_CONFLICT = "DISABLED_CONSTRAINT_CONFLICT"
    DISABLED_BUDGET_EXCEEDED = "DISABLED_BUDGET_EXCEEDED"


class GiftOutcome(StrEnum):
    LOVED = "loved"
    NEUTRAL = "neutral"
    MISSED = "missed"
    RETURNED_OR_UNUSED = "returned_or_unused"


def ensure_int_cents(amount_cents: Any, field_name: str = "amount_cents") -> int:
    """Strictly require non-negative integer cents (no floats allowed)."""
    if isinstance(amount_cents, bool) or not isinstance(amount_cents, int):
        raise BudgetValidationError(
            f"{field_name} must be integer cents (got {type(amount_cents).__name__})"
        )
    if amount_cents < 0:
        raise BudgetValidationError(f"{field_name} cannot be negative: {amount_cents}")
    return amount_cents


def format_cents(amount_cents: int, currency: str = "USD") -> str:
    """Format integer cents into a readable currency string without float arithmetic."""
    ensure_int_cents(amount_cents, "amount_cents")
    dollars, rem = divmod(amount_cents, 100)
    symbol = "$" if currency.upper() == "USD" else f"{currency.upper()} "
    return f"{symbol}{dollars:,}.{rem:02d}"


@dataclass(frozen=True, slots=True)
class RecipientProfile:
    id: str
    name: str
    relationship: str
    lacks_nothing: bool = False
    delivery_region: str = "US"
    workplace_policy_limit_cents: int | None = None
    workplace_policy_note: str | None = None
    notes: str = ""

    def __post_init__(self) -> None:
        if self.workplace_policy_limit_cents is not None:
            ensure_int_cents(self.workplace_policy_limit_cents, "workplace_policy_limit_cents")

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True, slots=True)
class ClueEntry:
    id: str
    recipient_id: str
    category: str
    statement: str
    polarity: CluePolarity
    epistemic_tier: EpistemicTier
    source_context: str
    observed_at: str
    expires_at: str | None = None
    exact_spec_verified: bool = False
    explicit_personal_motif: bool = False
    lint_flagged: bool = False
    lint_reasons: tuple[str, ...] = field(default_factory=tuple)

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["polarity"] = self.polarity.value
        data["epistemic_tier"] = self.epistemic_tier.value
        data["lint_reasons"] = list(self.lint_reasons)
        return data


@dataclass(frozen=True, slots=True)
class SharedMemoryAnchor:
    id: str
    recipient_id: str
    event_date: str
    place_or_artifact: str
    summary: str
    artifact_type: str
    display_consent: DisplayConsent = DisplayConsent.UNKNOWN

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["display_consent"] = self.display_consent.value
        return data


@dataclass(frozen=True, slots=True)
class OccasionContext:
    id: str
    recipient_id: str
    title: str
    occasion_type: str
    occasion_date: str
    days_until_occasion: int
    budget_cap_cents: int
    currency: str = "USD"
    reference_date: str = "2026-12-14"

    def __post_init__(self) -> None:
        ensure_int_cents(self.budget_cap_cents, "budget_cap_cents")
        if self.days_until_occasion < 0:
            raise ValueError("days_until_occasion cannot be negative")

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["budget_cap_formatted"] = format_cents(self.budget_cap_cents, self.currency)
        return data


@dataclass(frozen=True, slots=True)
class PastGiftRecord:
    id: str
    recipient_id: str
    given_date: str
    occasion: str
    track: TrackType
    category: str
    title: str
    cost_cents: int
    outcome: GiftOutcome
    retro_what_landed: str
    retro_adjust_next_time: str
    how_to_celebrate_next: str

    def __post_init__(self) -> None:
        ensure_int_cents(self.cost_cents, "cost_cents")

    def to_dict(self) -> dict[str, Any]:
        data = asdict(self)
        data["track"] = self.track.value
        data["outcome"] = self.outcome.value
        data["cost_formatted"] = format_cents(self.cost_cents)
        return data


@dataclass(frozen=True, slots=True)
class RiskAssessment:
    category: str
    category_label: str
    sensitivity_tier: RiskSensitivityTier
    decision: RiskDecision
    triggered_gates: tuple[str, ...]
    supporting_clue_ids: tuple[str, ...]
    missing_confirmations: tuple[str, ...]
    confirmation_questions: tuple[str, ...]
    surprise_preserving_fallbacks: tuple[str, ...]
    logistics_notes: tuple[str, ...]
    estimated_lead_days: int

    def to_dict(self) -> dict[str, Any]:
        return {
            "category": self.category,
            "category_label": self.category_label,
            "sensitivity_tier": self.sensitivity_tier.value,
            "decision": self.decision.value,
            "triggered_gates": list(self.triggered_gates),
            "supporting_clue_ids": list(self.supporting_clue_ids),
            "missing_confirmations": list(self.missing_confirmations),
            "confirmation_questions": list(self.confirmation_questions),
            "surprise_preserving_fallbacks": list(self.surprise_preserving_fallbacks),
            "logistics_notes": list(self.logistics_notes),
            "estimated_lead_days": self.estimated_lead_days,
        }


@dataclass(frozen=True, slots=True)
class TrackRecommendation:
    track: TrackType
    title: str
    status: TrackStatus
    category: str
    direction_summary: str
    why_this_fits: str
    selection_criteria: tuple[str, ...]
    cited_clue_ids: tuple[str, ...]
    cited_memory_ids: tuple[str, ...]
    estimated_cost_cents: int
    within_budget_cap: bool
    lead_days_required: int
    deadline_feasible: bool
    blocking_reasons: tuple[str, ...]
    confirmation_questions: tuple[str, ...]
    surprise_preserving_pivots: tuple[str, ...]
    opt_out_clause: str | None = None
    unverified_commerce_omitted: bool = True

    def to_dict(self) -> dict[str, Any]:
        return {
            "track": self.track.value,
            "title": self.title,
            "status": self.status.value,
            "category": self.category,
            "direction_summary": self.direction_summary,
            "why_this_fits": self.why_this_fits,
            "selection_criteria": list(self.selection_criteria),
            "cited_clue_ids": list(self.cited_clue_ids),
            "cited_memory_ids": list(self.cited_memory_ids),
            "estimated_cost_cents": self.estimated_cost_cents,
            "estimated_cost_formatted": format_cents(self.estimated_cost_cents),
            "within_budget_cap": self.within_budget_cap,
            "lead_days_required": self.lead_days_required,
            "deadline_feasible": self.deadline_feasible,
            "blocking_reasons": list(self.blocking_reasons),
            "confirmation_questions": list(self.confirmation_questions),
            "surprise_preserving_pivots": list(self.surprise_preserving_pivots),
            "opt_out_clause": self.opt_out_clause,
            "unverified_commerce_omitted": self.unverified_commerce_omitted,
        }
