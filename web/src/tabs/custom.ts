function renderCustomTab(state: WorkbenchState): string {
  const { lang } = state;
  const rows = evaluateCustomFormats(state);
  const realisticCount = rows.filter((r) => r.realistic).length;
  const sameDayCount = rows.filter((r) => r.lead_tier === "same_day").length;
  const tightTimeCount = rows.filter((r) => !r.timeOk).length;

  const budgetPresets =
    lang === "zh"
      ? [
          { rmb: 100, label: "¥100 以内" },
          { rmb: 250, label: "¥250 以内" },
          { rmb: 500, label: "¥500 以内" },
          { rmb: 1500, label: "¥1,500 以内" },
        ]
      : [
          { rmb: 100, label: "Under $15" },
          { rmb: 250, label: "Under $40" },
          { rmb: 500, label: "Under $80" },
          { rmb: 1500, label: "Under $225" },
        ];

  const effortPills: Array<{ id: EffortTier; zh: string; en: string }> = [
    { id: "all", zh: "不限精力", en: "Any effort" },
    { id: "low", zh: "低：选图下单", en: "Low: quick order" },
    { id: "medium", zh: "中：整理素材写字", en: "Medium: curate & write" },
    { id: "high", zh: "高：填词/设计/写网页", en: "High: craft/code" },
  ];

  const materialPills: Array<{ id: WorkbenchState["customMaterial"]; zh: string; en: string }> = [
    { id: "all", zh: "全部材料", en: "All materials" },
    { id: "photos", zh: "手头有照片", en: "Have photos" },
    { id: "city_stubs", zh: "有共同城市/票根", en: "Have city/stubs" },
    { id: "zero_prep", zh: "无需老素材也能做", en: "Zero old archive needed" },
  ];

  // Sort realistic options first so the user sees doable ideas right away
  const sorted = [...rows].sort((a, b) => Number(b.realistic) - Number(a.realistic) || a.lead_days_min - b.lead_days_min);

  return `
    <section class="card compact-card">
      <div class="card-header" style="margin-bottom:10px;">
        <div>
          <h2 class="card-title">${t(lang, "定制礼物成本与精力图鉴（17 种玩法全景）", "Custom Gift Cost, Lead-Time & Effort Matrix (17 Formats)")}</h2>
          <p class="card-subtitle">${t(lang, "定制不一定贵，关键是你们之间有没有只有彼此懂的线索；提前调好天数和预算，立刻筛出今天还来得及的玩法", "Custom doesn't have to be pricey — dial in days left, budget, and effort to see what is realistic right now")}</p>
        </div>
        ${badge(t(lang, `${realisticCount} / ${rows.length} 种当前可落地`, `${realisticCount} of ${rows.length} realistic now`), realisticCount > 0 ? "green" : "amber")}
      </div>

      <div class="custom-filter-bar">
        <div class="custom-filter-group">
          <label for="customDaysInput">${t(lang, "还剩几天", "Days left")}</label>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <input id="customDaysInput" class="mini-input" type="number" min="0" max="60" value="${state.customDaysLeft}" style="width:68px;" />
            ${[1, 4, 7, 14, 21]
              .map((d) => `<button type="button" class="pill-btn xs ${state.customDaysLeft === d ? "active" : ""}" data-custom-days="${d}">${d}${t(lang, "天", "d")}</button>`)
              .join("")}
          </div>
        </div>

        <div class="custom-filter-group">
          <label for="customBudgetSelect">${t(lang, "预算上限", "Budget cap")}</label>
          <div class="pill-bar">
            ${budgetPresets
              .map(
                (bp) =>
                  `<button type="button" class="pill-btn xs ${state.customMaxBudgetRmb === bp.rmb ? "active" : ""}" data-custom-budget="${bp.rmb}">${esc(bp.label)}</button>`,
              )
              .join("")}
          </div>
        </div>

        <div class="custom-filter-group">
          <label>${t(lang, "我愿花多少精力", "Personal effort")}</label>
          <div class="pill-bar">
            ${effortPills
              .map(
                (ef) =>
                  `<button type="button" class="pill-btn xs ${state.customEffort === ef.id ? "active" : ""}" data-custom-effort="${ef.id}">${esc(t(lang, ef.zh, ef.en))}</button>`,
              )
              .join("")}
          </div>
        </div>

        <div class="custom-filter-group">
          <label>${t(lang, "手头材料", "Materials on hand")}</label>
          <div class="pill-bar">
            ${materialPills
              .map(
                (mp) =>
                  `<button type="button" class="pill-btn xs ${state.customMaterial === mp.id ? "active" : ""}" data-custom-material="${mp.id}">${esc(t(lang, mp.zh, mp.en))}</button>`,
              )
              .join("")}
          </div>
        </div>
      </div>
    </section>

    <section class="kpi-grid kpi-4" style="margin-bottom:10px;">
      <div class="kpi-card">
        <div class="kpi-label">${t(lang, "当前可落地", "Realistic Now")}</div>
        <div class="kpi-value" style="color:var(--green);">${realisticCount}</div>
        <div class="kpi-sub">${t(lang, `在 ${state.customDaysLeft} 天与预算内`, `Within ${state.customDaysLeft}d & budget`)}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${t(lang, "当天可成急救援手", "Same-Day Options")}</div>
        <div class="kpi-value" style="color:var(--primary);">${sameDayCount}</div>
        <div class="kpi-sub">${t(lang, "明信片/手写信/票根/AI歌/网页", "Postcard, letter, stubs, song, page")}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${t(lang, "时间偏紧", "Too Tight on Time")}</div>
        <div class="kpi-value" style="color:${tightTimeCount > 0 ? "var(--amber)" : "var(--muted)"};">${tightTimeCount}</div>
        <div class="kpi-sub">${t(lang, "工期超过剩余天数", "Lead time exceeds days left")}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${t(lang, "定制黄金原则", "Golden Rule")}</div>
        <div class="kpi-value" style="font-size:14px;line-height:1.35;margin-top:4px;">${t(lang, "携带两人独有的信息", "Carry real two-person context")}</div>
        <div class="kpi-sub">${t(lang, "没有共同线索，定制只是普通商品", "Without it, custom degrades into merch")}</div>
      </div>
    </section>

    <section class="grid-3 custom-grid">
      ${sorted
        .map((cf) => {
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
            statusBadgeHtml = badge(t(lang, `⏳ 时间不够（需 ${cf.lead_days_min} 天+）`, `⏳ Too Tight (Needs ${cf.lead_days_min}d+)`), "red");
          } else if (!cf.budgetOk) {
            statusBadgeHtml = badge(t(lang, "💸 超出当前预算", "💸 Over Budget"), "amber");
          } else {
            statusBadgeHtml = badge(t(lang, "不匹配当前筛选", "Filtered Out"), "slate");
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
                <span class="cost-k">${t(lang, "参考花费", "Budget")}</span>
                <span class="cost-v">${esc(costStr)}</span>
              </div>
              <div class="cost-chip">
                <span class="cost-k">${t(lang, "提前时间", "Lead Time")}</span>
                <span class="cost-v">${esc(leadStr)}</span>
              </div>
              <div class="cost-chip">
                <span class="cost-k">${t(lang, "耗费精力", "Effort")}</span>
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
        })
        .join("")}
    </section>
  `;
}
