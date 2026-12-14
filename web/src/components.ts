function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function badge(
  text: string,
  tone: "green" | "blue" | "amber" | "red" | "purple" | "slate",
): string {
  return `<span class="badge ${tone}">${esc(text)}</span>`;
}

function typeBadge(lang: Lang, giftType: "everyday" | "custom" | "experience"): string {
  const tone = giftType === "everyday" ? "blue" : giftType === "custom" ? "purple" : "green";
  return badge(t(lang, TYPE_LABELS[giftType].zh, TYPE_LABELS[giftType].en), tone);
}

function safetyBadge(lang: Lang, safety: "safe_blind" | "confirm_first"): string {
  return safety === "safe_blind"
    ? badge(t(lang, "✅ 闭眼送也稳", "✅ Safe Without Asking"), "green")
    : badge(t(lang, "💬 建议先确认偏好", "💬 Ask Preference First"), "amber");
}

function ideaTitle(lang: Lang, idea: GiftIdea): string {
  return lang === "zh" ? idea.title_zh : idea.title_en;
}

function ideaAdvice(lang: Lang, idea: GiftIdea): string {
  return lang === "zh" ? idea.advice_zh : idea.advice_en;
}

function ideaBudget(lang: Lang, idea: GiftIdea): string {
  return lang === "zh" ? idea.budget_rmb : idea.budget_usd;
}
