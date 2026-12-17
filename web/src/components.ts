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

function rowBadge(lang: Lang, row: UniverseRowId, colLabel?: string): string {
  const tone =
    row === "consumables_care"
      ? "amber"
      : row === "durable_gear"
        ? "blue"
        : row === "custom_keepsake"
          ? "purple"
          : "green";
  const rLabel = t(lang, ROW_LABELS[row].zh, ROW_LABELS[row].en);
  const text = colLabel ? `${rLabel} · ${colLabel}` : rLabel;
  return badge(text, tone);
}

function riskBadge(lang: Lang, riskTier: RiskTier): string {
  const meta = RISK_LABELS[riskTier];
  const prefix = riskTier === "safe_blind" ? "✓ " : riskTier === "ask_first" ? "💬 " : "⛔ ";
  return badge(`${prefix}${t(lang, meta.zh, meta.en)}`, meta.tone);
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

function ideaLeadLabel(lang: Lang, idea: GiftIdea): string {
  return lang === "zh" ? idea.lead_label_zh : idea.lead_label_en;
}

function ideaEffortLabel(lang: Lang, idea: GiftIdea): string {
  return t(lang, EFFORT_LABELS[idea.effort_tier].zh, EFFORT_LABELS[idea.effort_tier].en);
}

function colLabelById(cols: UniverseColMeta[], colId: UniverseColId, lang: Lang): string {
  const found = cols.find((c) => c.id === colId);
  return found ? (lang === "zh" ? found.label_zh : found.label_en) : colId;
}
