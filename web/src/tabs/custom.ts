function renderCustomTab(state: WorkbenchState): string {
  const { lang } = state;
  const rows = evaluateCustomFormats(state);
  const realisticCount = rows.filter((r) => r.realistic).length;

  const budgetPresets =
    lang === "zh"
      ? [
          { rmb: 100, label: "¥100内" },
          { rmb: 250, label: "¥250内" },
          { rmb: 500, label: "¥500内" },
          { rmb: 1500, label: "¥1500内" },
        ]
      : [
          { rmb: 100, label: "<$15" },
          { rmb: 250, label: "<$40" },
          { rmb: 500, label: "<$80" },
          { rmb: 1500, label: "<$225" },
        ];

  const effortPills: Array<{ id: EffortTier; zh: string; en: string }> = [
    { id: "all", zh: "全部精力", en: "Any effort" },
    { id: "low", zh: "低·省心", en: "Low" },
    { id: "medium", zh: "中·整理", en: "Medium" },
    { id: "high", zh: "高·亲手做", en: "High" },
  ];

  const materialPills: Array<{ id: WorkbenchState["customMaterial"]; zh: string; en: string }> = [
    { id: "all", zh: "全部材料", en: "All" },
    { id: "photos", zh: "有照片", en: "Photos" },
    { id: "city_stubs", zh: "有票根/城市", en: "Stubs/City" },
    { id: "zero_prep", zh: "无需老素材", en: "Zero archive" },
  ];

  const renderCard = (cf: ReturnType<typeof evaluateCustomFormats>[number]): string => {
    const name = lang === "zh" ? cf.name_zh : cf.name_en;
    const summary = lang === "zh" ? cf.summary_zh : cf.summary_en;
    const costStr = lang === "zh" ? cf.budget_rmb : cf.budget_usd;
    const leadStr = lang === "zh" ? cf.lead_label_zh : cf.lead_label_en;
    const effortStr = lang === "zh" ? cf.effort_label_zh : cf.effort_label_en;
    const mats = lang === "zh" ? cf.materials_zh : cf.materials_en;
    const pitfall = lang === "zh" ? cf.pitfall_zh : cf.pitfall_en;
    const fallback = lang === "zh" ? cf.fallback_zh : cf.fallback_en;

    let statusBadgeHtml: string;
    if (cf.realistic) {
      statusBadgeHtml = badge(t(lang, "✅ 现在来得及", "✅ Realistic Now"), "green");
    } else if (!cf.timeOk) {
      statusBadgeHtml = badge(t(lang, `⏳ 时间不够（需 ${cf.lead_days_min} 天+）`, `⏳ Tight timeline (Needs ${cf.lead_days_min}d+)`), "red");
    } else if (!cf.budgetOk) {
      statusBadgeHtml = badge(t(lang, "💸 超出预算", "💸 Over Budget"), "amber");
    } else {
      statusBadgeHtml = badge(t(lang, "不匹配筛选", "Filtered Out"), "slate");
    }

    return `<article class="custom-card ${cf.realistic ? "custom-ok" : "custom-muted"}">
      <div class="idea-top">
        ${statusBadgeHtml}
        <span class="budget-tag">${esc(costStr)}</span>
      </div>
      <h3 class="idea-title">${esc(name)}</h3>
      <p class="idea-advice">${esc(summary)}</p>

      <div class="cost-triple">
        <div class="cost-chip">
          <span class="cost-k">${t(lang, "花费", "Budget")}</span>
          <span class="cost-v">${esc(costStr)}</span>
        </div>
        <div class="cost-chip">
          <span class="cost-k">${t(lang, "工期", "Lead Time")}</span>
          <span class="cost-v">${esc(leadStr)}</span>
        </div>
        <div class="cost-chip">
          <span class="cost-k">${t(lang, "精力", "Effort")}</span>
          <span class="cost-v">${esc(effortStr)}</span>
        </div>
      </div>

      <div class="custom-materials">
        <span class="match-label">${t(lang, "需要准备：", "Materials:")}</span>
        <div class="pill-bar">
          ${mats.map((m) => badge(m, "slate")).join(" ")}
        </div>
      </div>

      <div class="callout warn" style="margin-top:auto;font-size:12px;">
        <strong>${t(lang, "常见坑：", "Watch out: ")}</strong>${esc(pitfall)}
      </div>
      ${
        !cf.timeOk
          ? `<div class="callout" style="margin-top:6px;font-size:12px;"><strong>${t(lang, "来不及时改选：", "Quick fallback: ")}</strong>${esc(fallback)}</div>`
          : ""
      }
    </article>`;
  };

  const tier1 = rows.filter((r) => r.lead_tier === "same_day");
  const tier2 = rows.filter((r) => r.lead_tier === "3_5_days");
  const tier3 = rows.filter((r) => r.lead_tier === "1_2_weeks" || r.lead_tier === "3_weeks_plus");

  const sortTier = (list: typeof rows) =>
    [...list].sort((a, b) => Number(b.realistic) - Number(a.realistic) || a.lead_days_min - b.lead_days_min);

  const tiers = [
    {
      title: t(lang, "🟢 今天就能搞定（0–1天）", "🟢 Same-Day Rescue (0–1 Day)"),
      tone: "green",
      items: sortTier(tier1),
    },
    {
      title: t(lang, "🟡 提前 3–5 天稳妥", "🟡 Safe with 3–5 Days"),
      tone: "amber",
      items: sortTier(tier2),
    },
    {
      title: t(lang, "🔴 需提前 1–3 周（附来不及备选）", "🔴 Needs 1–3 Weeks (With Fallbacks)"),
      tone: "red",
      items: sortTier(tier3),
    },
  ];

  return `
    <section class="card compact-card" style="margin-bottom:10px;">
      <div class="card-header" style="margin-bottom:8px;">
        <div>
          <h2 class="card-title">${t(lang, "定制礼物工期与花费图鉴（17 种玩法）", "Custom Gift Lead-Time & Cost Guide (17 Formats)")}</h2>
          <p class="card-subtitle">${t(lang, "先看还剩几天，再挑不翻车的定制方式", "Check days left first, then pick a format that finishes on time")}</p>
        </div>
        <div class="pill-bar">
          ${badge(t(lang, `${realisticCount} / ${rows.length} 种可落地`, `${realisticCount} / ${rows.length} realistic`), realisticCount > 0 ? "green" : "amber")}
          <button type="button" id="exportCustomMatrixCardBtn" class="action-btn">${t(lang, "🖼️ 导出定制工期图鉴 PNG", "🖼️ Export Guide PNG")}</button>
        </div>
      </div>

      <div class="custom-filter-bar-inline">
        <div class="custom-inline-group">
          <span class="filter-label">${t(lang, "天数", "Days")}</span>
          <input id="customDaysInput" class="mini-input" type="number" min="0" max="60" value="${state.customDaysLeft}" style="width:54px;padding:4px 6px;" />
          ${[1, 4, 7, 14, 21]
            .map((d) => `<button type="button" class="pill-btn xs ${state.customDaysLeft === d ? "active" : ""}" data-custom-days="${d}">${d}${t(lang, "天", "d")}</button>`)
            .join("")}
        </div>
        <div class="custom-inline-group">
          <span class="filter-label">${t(lang, "预算", "Cap")}</span>
          ${budgetPresets
            .map((bp) => `<button type="button" class="pill-btn xs ${state.customMaxBudgetRmb === bp.rmb ? "active" : ""}" data-custom-budget="${bp.rmb}">${esc(bp.label)}</button>`)
            .join("")}
        </div>
        <div class="custom-inline-group">
          <span class="filter-label">${t(lang, "精力", "Effort")}</span>
          ${effortPills
            .map((ef) => `<button type="button" class="pill-btn xs ${state.customEffort === ef.id ? "active" : ""}" data-custom-effort="${ef.id}">${esc(t(lang, ef.zh, ef.en))}</button>`)
            .join("")}
        </div>
        <div class="custom-inline-group">
          <span class="filter-label">${t(lang, "素材", "Material")}</span>
          ${materialPills
            .map((mp) => `<button type="button" class="pill-btn xs ${state.customMaterial === mp.id ? "active" : ""}" data-custom-material="${mp.id}">${esc(t(lang, mp.zh, mp.en))}</button>`)
            .join("")}
        </div>
      </div>
    </section>

    ${tiers
      .map(
        (tier) => `<section class="timeline-tier">
          <div class="timeline-tier-head tier-${tier.tone}">
            <h3>${esc(tier.title)}</h3>
            <span class="tier-count">${tier.items.length} ${t(lang, "种", "formats")}</span>
          </div>
          <div class="grid-3 custom-grid">
            ${tier.items.map(renderCard).join("")}
          </div>
        </section>`,
      )
      .join("")}
  `;
}
