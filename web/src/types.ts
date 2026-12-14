type EpistemicTier =
  | "ConfirmedLiked"
  | "ObservedInUse"
  | "MentionedWish"
  | "HardConstraint"
  | "UnverifiedGuess";

type CluePolarity = "likes" | "lacks" | "avoids" | "hard_constraint";
type DisplayConsent = "yes" | "private_only" | "unknown";
type RiskSensitivityTier = "Low" | "Moderate" | "High-Gate";
type RiskDecision =
  | "Safe to Buy"
  | "Confirm First — Do Not Gamble"
  | "Blocked by Hard Constraint";
type TrackType = "generic" | "custom" | "experience";
type TrackStatus =
  | "RECOMMENDED"
  | "NEEDS_CONFIRMATION"
  | "DISABLED_INSUFFICIENT_SHARED_MEMORY"
  | "DISABLED_DEADLINE_INFEASIBLE"
  | "DISABLED_CONSTRAINT_CONFLICT"
  | "DISABLED_BUDGET_EXCEEDED";

type TabId = "planner" | "clues" | "risk" | "retro";

interface RecipientProfile {
  id: string;
  name: string;
  relationship: string;
  lacks_nothing: boolean;
  delivery_region: string;
  workplace_policy_limit_cents: number | null;
  workplace_policy_note: string | null;
  notes: string;
}

interface ClueEntry {
  id: string;
  recipient_id: string;
  category: string;
  statement: string;
  polarity: CluePolarity;
  epistemic_tier: EpistemicTier;
  source_context: string;
  observed_at: string;
  expires_at: string | null;
  exact_spec_verified: boolean;
  explicit_personal_motif: boolean;
  lint_flagged: boolean;
  lint_reasons: string[];
}

interface SharedMemoryAnchor {
  id: string;
  recipient_id: string;
  event_date: string;
  place_or_artifact: string;
  summary: string;
  artifact_type: string;
  display_consent: DisplayConsent;
}

interface OccasionContext {
  id: string;
  recipient_id: string;
  title: string;
  occasion_type: string;
  occasion_date: string;
  days_until_occasion: number;
  budget_cap_cents: number;
  currency: string;
  reference_date: string;
  budget_cap_formatted: string;
}

interface PastGiftRecord {
  id: string;
  recipient_id: string;
  given_date: string;
  occasion: string;
  track: TrackType;
  category: string;
  title: string;
  cost_cents: number;
  cost_formatted: string;
  outcome: "loved" | "neutral" | "missed" | "returned_or_unused";
  retro_what_landed: string;
  retro_adjust_next_time: string;
  how_to_celebrate_next: string;
}

interface RiskCatalogSpec {
  category: string;
  label: string;
  sensitivity_tier: RiskSensitivityTier;
  requires_exact_spec: boolean;
  estimated_lead_days: number;
  returnability: string;
  burden_note: string;
  risk_rationale: string;
  confirmation_question: string;
  surprise_fallbacks: string[];
  constraint_keywords: string[];
}

interface RiskAssessment {
  category: string;
  category_label: string;
  sensitivity_tier: RiskSensitivityTier;
  decision: RiskDecision;
  triggered_gates: string[];
  supporting_clue_ids: string[];
  missing_confirmations: string[];
  confirmation_questions: string[];
  surprise_preserving_fallbacks: string[];
  logistics_notes: string[];
  estimated_lead_days: number;
  lint_blocked?: boolean;
}

interface TrackRecommendation {
  track: TrackType;
  title: string;
  status: TrackStatus;
  category: string;
  direction_summary: string;
  why_this_fits: string;
  selection_criteria: string[];
  cited_clue_ids: string[];
  cited_memory_ids: string[];
  estimated_cost_cents: number;
  estimated_cost_formatted: string;
  within_budget_cap: boolean;
  lead_days_required: number;
  deadline_feasible: boolean;
  blocking_reasons: string[];
  confirmation_questions: string[];
  surprise_preserving_pivots: string[];
  opt_out_clause: string | null;
  unverified_commerce_omitted: boolean;
}

interface StereotypeLintResult {
  passed: boolean;
  blocked: boolean;
  violation_codes: string[];
  reasons: string[];
  remediation: string;
}

interface GiftPlan {
  recipient: RecipientProfile;
  occasion: OccasionContext;
  budget_governance: {
    requested_cap_cents: number;
    effective_cap_cents: number;
    requested_cap_formatted: string;
    effective_cap_formatted: string;
    workplace_policy_warning: string | null;
    zero_reciprocity_pressure: boolean;
  };
  tracks: TrackRecommendation[];
  risk_assessments: RiskAssessment[];
  clarifying_questions: string[];
  card_note_draft: {
    draft_text: string;
    cited_clue_ids: string[];
    cited_memory_ids: string[];
    zero_reciprocity_pressure: boolean;
    grounded_only: boolean;
  };
  past_gifts: PastGiftRecord[];
  anti_fabrication_gate: {
    offline_no_browse: boolean;
    fabricated_urls_or_skus: number;
    checklist: string[];
  };
  stereotype_flags: ClueEntry[];
}

interface RecipientDossier {
  recipient: RecipientProfile;
  clues: ClueEntry[];
  shared_memories: SharedMemoryAnchor[];
  occasions: OccasionContext[];
  past_gifts: PastGiftRecord[];
  epistemic_summary: Record<string, number>;
  lint_flagged_count: number;
}

interface DemoBundle {
  meta: {
    project: string;
    version: string;
    seed: number;
    reference_date: string;
    recipient_count: number;
    clue_count: number;
    shared_memory_count: number;
    occasion_count: number;
    past_gift_count: number;
    stereotype_flags_caught: number;
    offline_anti_fabrication: boolean;
  };
  recipients: RecipientProfile[];
  dossiers: Record<string, RecipientDossier>;
  plans: Record<string, GiftPlan>;
  risk_catalog: RiskCatalogSpec[];
  risk_matrix_by_recipient: Record<string, RiskAssessment[]>;
  occasions_queue: OccasionContext[];
  past_gifts: PastGiftRecord[];
}

interface WorkbenchState {
  bundle: DemoBundle;
  activeTab: TabId;
  selectedRecipientId: string;
  budgetOverridesCents: Record<string, number>;
  daysOverrides: Record<string, number>;
  riskFilter: "ALL" | RiskSensitivityTier;
  selectedRiskCategory: string;
  cluesByRecipient: Record<string, ClueEntry[]>;
  memoriesByRecipient: Record<string, SharedMemoryAnchor[]>;
  pastGiftsByRecipient: Record<string, PastGiftRecord[]>;
  liveStatusMessage: string | null;
}

interface Window {
  __GIFT_WAYMARK_BUNDLE__: DemoBundle;
}
