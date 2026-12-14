function t(lang: Lang, zh: string, en: string): string {
  return lang === "zh" ? zh : en;
}

const THEME_LABELS: Record<ThemeId, { zh: string; en: string }> = {
  "warm-editorial": { zh: "暖纸手账", en: "Warm Paper" },
  "clean-light": { zh: "纯净白", en: "Clean Light" },
  "night-paper": { zh: "深夜护眼", en: "Late Night" },
};

const WHO_LABELS: Record<RelationshipType, { zh: string; en: string }> = {
  partner: { zh: "伴侣", en: "Partner" },
  friend: { zh: "好友", en: "Friend" },
  parents: { zh: "父母", en: "Parents" },
  mentor: { zh: "导师", en: "Mentor" },
  colleague: { zh: "同事", en: "Colleague" },
};

const BUDGET_LABELS: Record<BudgetTier, { zh: string; en: string }> = {
  under_200: { zh: "200以内", en: "Under $30" },
  "200_500": { zh: "200–500", en: "$30–$75" },
  "500_2000": { zh: "500–2000", en: "$75–$300" },
  "2000_plus": { zh: "2000+", en: "$300+" },
};

const TYPE_LABELS: Record<"everyday" | "custom" | "experience", { zh: string; en: string }> = {
  everyday: { zh: "通用好物", en: "Everyday Goods" },
  custom: { zh: "定制纪念", en: "Custom Keepsakes" },
  experience: { zh: "共同体验", en: "Shared Experience" },
};

const SAFETY_LABELS: Record<"safe_blind" | "confirm_first", { zh: string; en: string }> = {
  safe_blind: { zh: "闭眼送也稳", en: "Safe Without Asking" },
  confirm_first: { zh: "建议先确认偏好", en: "Ask Preference First" },
};

const PREFERENCE_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "wears_gold", zh: "平时戴金", en: "Wears gold" },
  { id: "wears_silver", zh: "平时戴银", en: "Wears silver" },
  { id: "tea_coffee", zh: "喝茶或手冲咖啡", en: "Drinks tea or pour-over" },
  { id: "likes_shows_exhibits", zh: "喜欢演出/看展", en: "Enjoys shows or exhibits" },
  { id: "likes_travel_photos", zh: "爱旅行拍照", en: "Loves travel & photos" },
  { id: "likes_music_creative", zh: "喜欢音乐/手写心意", en: "Enjoys music & personal notes" },
  { id: "has_pet", zh: "养宠物且爱晒", en: "Proud pet owner" },
  { id: "needs_rest", zh: "最近很累需要放松", en: "Needs rest & relaxation" },
  { id: "likes_plush_cute", zh: "喜欢毛绒/可爱小物", en: "Likes soft plushies" },
  { id: "likes_makeup", zh: "平时化妆", en: "Wears makeup" },
  { id: "likes_wine", zh: "会小酌红酒/起泡酒", en: "Enjoys wine or bubbly" },
];

const HARD_LIMIT_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "fragrance_sensitive", zh: "怕香精/花粉敏感", en: "Fragrance or pollen sensitive" },
  { id: "no_clutter", zh: "反感占地方的小摆件", en: "Minimalist (no shelf clutter)" },
  { id: "low_sugar", zh: "控糖/不吃甜或保健品", en: "Low sugar / no supplements" },
  { id: "non_drinker", zh: "不喝酒", en: "Non-drinker" },
  { id: "workplace_cap", zh: "职场送礼有金额限制", en: "Workplace budget cap" },
];

const MEMO_KIND_LABELS: Record<MemoNote["kind"], { zh: string; en: string; tone: "green" | "blue" | "purple" | "red" | "amber" }> = {
  liked: { zh: "明确说过喜欢", en: "Confirmed liked", tone: "green" },
  using: { zh: "平时一直在用", en: "Uses regularly", tone: "blue" },
  mentioned: { zh: "随口提过想要", en: "Mentioned casually", tone: "purple" },
  avoid: { zh: "忌口 / 绝对避开", en: "Avoid / hard limit", tone: "red" },
  guess: { zh: "只是猜的（待确认）", en: "Just a guess (ask first)", tone: "amber" },
};

const MEMO_CATEGORY_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "tea_coffee", zh: "茶叶 / 咖啡 / 零食", en: "Tea, coffee & snacks" },
  { id: "jewelry", zh: "首饰（金银 / 珍珠 / 戒指）", en: "Jewelry & accessories" },
  { id: "skincare_makeup", zh: "粉底 / 彩妆 / 护肤", en: "Foundation & makeup" },
  { id: "fragrance", zh: "香水 / 香薰 / 鲜花", en: "Perfume, scents & flowers" },
  { id: "apparel", zh: "鞋码 / 包包 / 衣服穿搭", en: "Shoes, bags & clothing" },
  { id: "digital", zh: "耳机 / 键盘 / 相机镜头", en: "Earbuds, gear & lenses" },
  { id: "health", zh: "按摩仪 / 保健品", en: "Massagers & supplements" },
  { id: "experience", zh: "演出 / 温泉 / 美食体验", en: "Shows, spa & dining" },
  { id: "other", zh: "其他日常习惯", en: "Other daily habits" },
];
