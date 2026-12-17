function t(lang: Lang, zh: string, en: string): string {
  return lang === "zh" ? zh : en;
}

const WHO_LABELS: Record<RelationshipType, { zh: string; en: string }> = {
  partner: { zh: "伴侣", en: "Partner" },
  friend: { zh: "好友", en: "Friend" },
  parents: { zh: "父母长辈", en: "Parents" },
  mentor: { zh: "导师前辈", en: "Mentor" },
  colleague: { zh: "同事", en: "Colleague" },
};

const BUDGET_LABELS: Record<BudgetTier, { zh: string; en: string; capRmb: number }> = {
  under_200: { zh: "¥200 以内", en: "Under $30", capRmb: 200 },
  "200_500": { zh: "¥200–¥500", en: "$30–$75", capRmb: 500 },
  "500_2000": { zh: "¥500–¥2,000", en: "$75–$300", capRmb: 2000 },
  "2000_plus": { zh: "¥2,000+", en: "$300+", capRmb: 5000 },
};

const ROW_LABELS: Record<UniverseRowId, { zh: string; en: string }> = {
  consumables_care: { zh: "消耗享乐与个护", en: "Consumables & Care" },
  durable_gear: { zh: "长期器物与装备", en: "Durable & Gear" },
  custom_keepsake: { zh: "专属定制与共创", en: "Custom & Co-Create" },
  experience_voucher: { zh: "体验与生活服务", en: "Experiences & Cards" },
};

const RISK_LABELS: Record<RiskTier, { zh: string; en: string; tone: "green" | "amber" | "red" }> = {
  safe_blind: { zh: "闭眼买", en: "Safe Blind", tone: "green" },
  ask_first: { zh: "先确认", en: "Ask First", tone: "amber" },
  never_guess: { zh: "禁盲猜", en: "Never Guess", tone: "red" },
};

const EFFORT_LABELS: Record<EffortTier, { zh: string; en: string }> = {
  low: { zh: "低", en: "Low" },
  medium: { zh: "中", en: "Medium" },
  high: { zh: "高", en: "High" },
};

const METAL_PREF_OPTIONS: Array<{ id: MetalPref; zh: string; en: string }> = [
  { id: "unknown", zh: "暂不确定", en: "Not sure yet" },
  { id: "gold", zh: "只戴金饰", en: "Gold tone" },
  { id: "silver", zh: "偏爱银饰", en: "Silver tone" },
  { id: "pearls", zh: "喜欢珍珠", en: "Pearls" },
  { id: "none", zh: "平时不戴首饰", en: "No jewelry" },
];

const PREFERENCE_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "wears_gold", zh: "平时戴金", en: "Wears gold" },
  { id: "wears_silver", zh: "平时戴银", en: "Wears silver" },
  { id: "tea_coffee", zh: "喝茶或手冲咖啡", en: "Drinks tea / pour-over" },
  { id: "likes_shows_exhibits", zh: "喜欢演出/看展", en: "Enjoys shows / museums" },
  { id: "likes_travel_photos", zh: "爱旅行拍照", en: "Loves travel & photos" },
  { id: "likes_music_creative", zh: "喜欢音乐/手写心意", en: "Music & handwritten notes" },
  { id: "has_pet", zh: "养宠物且爱晒", en: "Proud pet owner" },
  { id: "needs_rest", zh: "最近很累需要放松", en: "Needs rest & spa" },
  { id: "likes_plush_cute", zh: "喜欢毛绒/可爱小物", en: "Likes soft plushies" },
  { id: "likes_makeup", zh: "平时化妆", en: "Wears makeup" },
  { id: "likes_wine", zh: "会小酌红酒/起泡酒", en: "Enjoys wine / bubbly" },
];

const HARD_LIMIT_OPTIONS: Array<{ id: string; zh: string; en: string }> = [
  { id: "fragrance_sensitive", zh: "怕香精 / 花粉过敏", en: "No scent / pollen allergy" },
  { id: "no_clutter", zh: "反感占地方的小摆件", en: "No bulky shelf clutter" },
  { id: "low_sugar", zh: "控糖 / 不吃甜或保健品", en: "Low sugar / no supplements" },
  { id: "non_drinker", zh: "不喝酒", en: "Non-drinker" },
  { id: "workplace_cap", zh: "职场限额（≤¥350 / $50）", en: "Workplace cap (≤$50)" },
];

const MEMO_KIND_LABELS: Record<MemoNote["kind"], { zh: string; en: string; tone: "green" | "blue" | "purple" | "red" | "amber" }> = {
  liked: { zh: "明确说过喜欢", en: "Confirmed liked", tone: "green" },
  using: { zh: "平时一直在用", en: "Uses regularly", tone: "blue" },
  mentioned: { zh: "随口提过想要", en: "Mentioned casually", tone: "purple" },
  avoid: { zh: "忌口 / 绝对避开", en: "Avoid / redline", tone: "red" },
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

const DELIVERY_CHECKLIST_ITEMS: Array<{ id: string; zh: string; en: string; hintZh: string; hintEn: string }> = [
  {
    id: "chk_tags",
    zh: "撕掉价格标签与条形码（礼物小票或电子凭证单独收好）",
    en: "Remove price tags & barcodes (keep exchange receipt separately)",
    hintZh: "让对方拆开时轻松自然，万一尺码或款式重复也能凭无价小票换货。",
    hintEn: "Keeps unwrapping gracious while leaving an easy exchange path if needed.",
  },
  {
    id: "chk_optout",
    zh: "若送体验或预约类礼物，留足改期与说“不”的出口",
    en: "Leave explicit reschedule / opt-out flexibility for experiences",
    hintZh: "不锁死不可退场次；口头或卡片上明说「累了随时改期，完全不用勉强」。",
    hintEn: "Avoid rigid non-refundable dates; explicitly invite rescheduling if tired.",
  },
  {
    id: "chk_transit",
    zh: "检查包装体积、携带重量与当天天气保质期",
    en: "Verify carry weight, transit comfort, weather & perishability",
    hintZh: "地铁通勤选轻巧袋装；夏季巧克力加冰袋，鲜花注意防花粉沾衣。",
    hintEn: "Keep subway commutes light; pack cold packs for summer chocolate or protect stems.",
  },
  {
    id: "chk_card",
    zh: "附上一张 1–3 句白话手写卡片（只写具体细节，不抄套话）",
    en: "Attach a brief 1–3 sentence honest note (specific, zero clichés)",
    hintZh: "提一句你们最近聊过的小事或选这件礼物的原因，比长篇抒情更有记忆点。",
    hintEn: "Mention one concrete detail or why it fits their routine.",
  },
  {
    id: "chk_reciprocity",
    zh: "职场或长辈往来时，表达清楚「不用放在心上也不用回礼」",
    en: "Signal zero reciprocity pressure for workplace or elder gifts",
    hintZh: "把「轻巧无负担」说在前面，避免对方算人情债。",
    hintEn: "Keep the tone light so the recipient never feels obligated to repay.",
  },
  {
    id: "chk_archive",
    zh: "送完后顺手在下方人情档案记录一次，明年不再送重",
    en: "Log the final gift in People Archive below to avoid next-year repeats",
    hintZh: "连同对方拆完后的真实反馈记一句，明年翻开直接变聪明。",
    hintEn: "Jot one line on how it landed so next year's choice is effortless.",
  },
];
