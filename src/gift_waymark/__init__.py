"""gift-waymark: Local-first, AI-harness-native relationship clue notebook & 3-track gifting workbench."""

from .clues import (
    ClueNotebookStore,
    StereotypeLintResult,
    lint_clue,
)
from .demo_data import DEMO_SEED, build_demo_bundle, seed_demo_store
from .mcp_server import ProposalSurface, WaymarkMCPServer
from .models import (
    BoundaryViolationError,
    BudgetValidationError,
    ClueEntry,
    CluePolarity,
    DisplayConsent,
    EpistemicTier,
    OccasionContext,
    PastGiftRecord,
    RecipientProfile,
    RiskAssessment,
    RiskDecision,
    RiskSensitivityTier,
    SharedMemoryAnchor,
    StereotypeViolationError,
    TrackRecommendation,
    TrackStatus,
    TrackType,
)
from .planner import (
    evaluate_gift_plan,
    generate_card_note_draft,
    generate_clarifying_questions,
    record_retrospective,
)
from .risk import CATEGORY_RISK_CATALOG, check_confirm_before_surprise

__all__ = [
    "BoundaryViolationError",
    "BudgetValidationError",
    "CATEGORY_RISK_CATALOG",
    "ClueEntry",
    "ClueNotebookStore",
    "CluePolarity",
    "DEMO_SEED",
    "DisplayConsent",
    "EpistemicTier",
    "OccasionContext",
    "PastGiftRecord",
    "ProposalSurface",
    "RecipientProfile",
    "RiskAssessment",
    "RiskDecision",
    "RiskSensitivityTier",
    "SharedMemoryAnchor",
    "StereotypeLintResult",
    "StereotypeViolationError",
    "TrackRecommendation",
    "TrackStatus",
    "TrackType",
    "WaymarkMCPServer",
    "build_demo_bundle",
    "check_confirm_before_surprise",
    "evaluate_gift_plan",
    "generate_card_note_draft",
    "generate_clarifying_questions",
    "lint_clue",
    "record_retrospective",
    "seed_demo_store",
]

__version__ = "2.2.0"
