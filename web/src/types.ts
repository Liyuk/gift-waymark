type Lang = "zh" | "en";
type TabId = "context" | "universe" | "shortlist" | "archive";

type RelationshipType = "partner" | "friend" | "parents" | "mentor" | "colleague";
type ScenarioId =
  | "48h_emergency"
  | "early_ambiguous"
  | "partner_parents"
  | "workplace_milestone"
  | "birthday"
  | "anniversary"
  | "holiday"
  | "thank_you";

type UniverseRowId =
  | "consumables_care"
  | "durable_gear"
  | "custom_keepsake"
  | "experience_voucher";
type UniverseColId =
  | "food_tea_drink"
  | "flowers_scent"
  | "beauty_wellness"
  | "home_kitchen"
  | "wear_jewelry"
  | "tech_hobby_special"
  | "handwritten_dates"
  | "photo_place_object"
  | "cocreate_ritual"
  | "shows_culture"
  | "wellness_workshops"
  | "dining_service_cards";
type UniverseWhoFilter = "all" | RelationshipType | "special";

type BudgetTier = "under_200" | "200_500" | "500_2000" | "2000_plus";
type RiskTier = "safe_blind" | "ask_first" | "never_guess";
type LeadTier = "same_day" | "2_days" | "5_days" | "2_weeks_plus";
type EffortTier = "low" | "medium" | "high";
type FitNeed = "practical" | "keepsake" | "experience";
type MetalPref = "unknown" | "gold" | "silver" | "pearls" | "none";

interface UniverseRowMeta {
  id: UniverseRowId;
  label_zh: string;
  label_en: string;
  desc_zh: string;
  desc_en: string;
}

interface UniverseColMeta {
  id: UniverseColId;
  row: UniverseRowId;
  label_zh: string;
  label_en: string;
  desc_zh: string;
  desc_en: string;
}

interface ScenarioMeta {
  id: ScenarioId;
  label_zh: string;
  label_en: string;
  badge_zh: string;
  badge_en: string;
  default_days: number;
  guidance_zh: string;
  guidance_en: string;
}

interface GiftIdea {
  id: string;
  gift_type: UniverseRowId;
  subcategory: string;
  col: UniverseColId;
  who: RelationshipType[];
  scenarios: ScenarioId[];
  budget_tier: BudgetTier;
  min_rmb: number;
  max_rmb: number;
  min_usd: number;
  max_usd: number;
  budget_rmb: string;
  budget_usd: string;
  safety: "safe_blind" | "confirm_first";
  risk_tier: RiskTier;
  lead_days: number;
  lead_tier: LeadTier;
  lead_label_zh: string;
  lead_label_en: string;
  effort_tier: EffortTier;
  effort_label_zh: string;
  effort_label_en: string;
  title_zh: string;
  title_en: string;
  advice_zh: string;
  advice_en: string;
  ask_script_zh: string;
  ask_script_en: string;
  card_snippet_zh: string;
  card_snippet_en: string;
  missing_info_zh: string;
  missing_info_en: string;
  pivot_zh: string;
  pivot_en: string;
  materials_zh: string[];
  materials_en: string[];
  tags: string[];
}

interface MemoNote {
  id: string;
  kind: "liked" | "using" | "mentioned" | "avoid" | "guess";
  category: string;
  text: string;
  exactConfirmed: boolean;
  date: string;
}

interface MemoPastGift {
  id: string;
  date: string;
  occasion: string;
  title: string;
  category: string;
  costLabel: string;
  outcome: "loved" | "neutral" | "missed";
  reaction: string;
}

interface MemoPerson {
  id: string;
  name: string;
  relationship: RelationshipType;
  occasionTitle: string;
  scenario: ScenarioId;
  daysLeft: number;
  budgetTier: BudgetTier;
  budgetCapRmb: number;
  lacksNothing: boolean;
  metalPref: MetalPref;
  shoeOrSizeNote: string;
  dislikesAndLimits: string;
  sharedMemories: string[];
  preferences: string[];
  hardLimits: string[];
  notes: MemoNote[];
  pastGifts: MemoPastGift[];
}

interface SanityWarning {
  tone: "warn" | "danger";
  title: string;
  message: string;
}

interface ContextState {
  personId: string; // "custom" or MemoPerson.id
  customName: string;
  relationship: RelationshipType;
  scenario: ScenarioId;
  occasion: string;
  budgetTier: BudgetTier;
  budgetCapRmb: number;
  daysLeft: number;
  fitNeed: FitNeed;
  hasSharedMemory: boolean;
  metalPref: MetalPref;
  preferences: string[];
  hardLimits: string[];
}

interface ShortlistEvaluation {
  idea: GiftIdea;
  budgetStatus: "fit" | "tight" | "over";
  budgetNote: string;
  deadlineOk: boolean;
  deadlineNote: string;
  conflicts: string[];
  missingInfo: string;
  askScript: string;
  pivotText: string;
  cardDraft: string;
  isRecommendedFit: boolean;
}

interface WorkbenchState {
  lang: Lang;
  activeTab: TabId;
  universeRows: UniverseRowMeta[];
  universeCols: UniverseColMeta[];
  scenarios: ScenarioMeta[];
  giftCatalog: GiftIdea[];
  // Step 1: Set Context
  context: ContextState;
  // Step 2: Unified 4x3 Gift Universe filters
  universeRow: "all" | UniverseRowId;
  universeCol: "all" | UniverseColId;
  universeWho: UniverseWhoFilter;
  universeBudget: "all" | "within_context" | BudgetTier;
  universeTimelineOnly: boolean;
  universeScenarioOnly: boolean;
  universeRisk: "all" | RiskTier;
  universeSearch: string;
  // Step 3: Shortlist & De-Risk Desk
  shortlistIds: string[];
  shortlistCustomized: boolean;
  selectedFinalId: string | null;
  // Step 4: Delivery Checklist & People Archive
  checklistDone: Record<string, boolean>;
  memoPeople: MemoPerson[];
  selectedMemoId: string;
  memoNoteKind: MemoNote["kind"];
  memoNoteCategory: string;
  memoNoteText: string;
  memoNoteExact: boolean;
  memoStatusMsg: string | null;
  memoShowAddPerson: boolean;
}

interface DemoBundle {
  meta: {
    project: string;
    version: string;
    seed: number;
    reference_date: string;
    catalog_count: number;
    custom_format_count: number;
  };
  universe_taxonomy: {
    rows: UniverseRowMeta[];
    cols: UniverseColMeta[];
  };
  scenarios: ScenarioMeta[];
  gift_catalog: GiftIdea[];
}

interface Window {
  __GIFT_WAYMARK_BUNDLE__: DemoBundle;
}
