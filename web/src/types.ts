type Lang = "zh" | "en";
type TabId = "catalog" | "matcher" | "custom" | "memo";
type ThemeId = "warm-editorial" | "clean-light" | "night-paper";

type RelationshipType = "partner" | "friend" | "parents" | "mentor" | "colleague";
type BudgetTier = "under_200" | "200_500" | "500_2000" | "2000_plus";
type GiftTypeFilter = "all" | "everyday" | "custom" | "experience";
type SafetyFilter = "all" | "safe_blind" | "confirm_first";
type FitNeed = "practical" | "keepsake" | "experience";
type EffortTier = "all" | "low" | "medium" | "high";
type ShareCardStyle = "gift-card" | "profile-card" | "custom-guide" | "quiz-result";

interface GiftIdea {
  id: string;
  gift_type: "everyday" | "custom" | "experience";
  subcategory: string;
  who: RelationshipType[];
  budget_tier: BudgetTier;
  budget_rmb: string;
  budget_usd: string;
  safety: "safe_blind" | "confirm_first";
  lead_days: number;
  title_zh: string;
  title_en: string;
  advice_zh: string;
  advice_en: string;
  ask_script_zh: string;
  ask_script_en: string;
  card_snippet_zh: string;
  card_snippet_en: string;
  tags: string[];
}

interface CustomFormatSpec {
  id: string;
  name_zh: string;
  name_en: string;
  summary_zh: string;
  summary_en: string;
  budget_tier: string;
  min_rmb: number;
  max_rmb: number;
  min_usd: number;
  max_usd: number;
  budget_rmb: string;
  budget_usd: string;
  lead_tier: "same_day" | "3_5_days" | "1_2_weeks" | "3_weeks_plus";
  lead_days_min: number;
  lead_label_zh: string;
  lead_label_en: string;
  effort_tier: "low" | "medium" | "high";
  effort_label_zh: string;
  effort_label_en: string;
  materials_zh: string[];
  materials_en: string[];
  pitfall_zh: string;
  pitfall_en: string;
  fallback_zh: string;
  fallback_en: string;
  requires_shared_memory: boolean;
  display_sensitive: boolean;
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
  daysLeft: number;
  budgetTier: BudgetTier;
  lacksNothing: boolean;
  metalPref: "gold" | "silver" | "pearls" | "none" | "unknown";
  shoeOrSizeNote: string;
  dislikesAndLimits: string;
  sharedMemories: string[];
  preferences: string[];
  hardLimits: string[];
  notes: MemoNote[];
  pastGifts: MemoPastGift[];
}

interface QuickMatchCard {
  track: "everyday" | "custom" | "experience";
  trackLabel: string;
  isPriority: boolean;
  idea: GiftIdea;
  feasibleOnTime: boolean;
  whyFits: string;
  askScript: string;
  cardDraft: string;
}

interface QuickMatchResult {
  priorityTrack: "everyday" | "custom" | "experience";
  reminders: string[];
  cards: QuickMatchCard[];
}

interface SanityWarning {
  tone: "warn" | "danger";
  title: string;
  message: string;
}

interface MatcherInputState {
  personId: string; // "custom" or MemoPerson.id
  customName: string;
  relationship: RelationshipType;
  occasion: string;
  budgetTier: BudgetTier;
  daysLeft: number;
  fitNeed: FitNeed;
  hasSharedMemory: boolean;
  preferences: string[];
  hardLimits: string[];
}

interface SharedProfilePayload {
  v: 1;
  name: string;
  drinkVibe: string;
  metalStyle: string;
  prefs: string[];
  limits: string[];
  note: string;
}

interface SharedQuizInvitePayload {
  v: 1;
  from: string;
  lang: Lang;
}

interface SharedPlanPayload {
  v: 1;
  rel: RelationshipType;
  occ: string;
  budget: BudgetTier;
  days: number;
  fit: FitNeed;
  mem: boolean;
  prefs: string[];
  limits: string[];
  name?: string;
}

interface WorkbenchState {
  lang: Lang;
  theme: ThemeId;
  activeTab: TabId;
  giftCatalog: GiftIdea[];
  customFormats: CustomFormatSpec[];
  // Tab 1: Catalog filters
  catalogWho: "all" | RelationshipType;
  catalogBudget: "all" | BudgetTier;
  catalogType: GiftTypeFilter;
  catalogSafety: SafetyFilter;
  catalogSearch: string;
  // Tab 2: Quick Matcher
  matcher: MatcherInputState;
  // Tab 3: Custom Cost & Effort Matrix filters
  customDaysLeft: number;
  customMaxBudgetRmb: number;
  customEffort: EffortTier;
  customMaterial: "all" | "photos" | "city_stubs" | "zero_prep";
  // Tab 4: Local-first People & Gift Memo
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
  gift_catalog: GiftIdea[];
  custom_formats: CustomFormatSpec[];
}

interface Window {
  __GIFT_WAYMARK_BUNDLE__: DemoBundle;
}
