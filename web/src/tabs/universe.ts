function renderUniverseTab(state: WorkbenchState): string {
  const { lang, giftCatalog, universeRows, universeCols, context } = state;
  const filtered = filterUniverseIdeas(state);
  const activeScenario = getContextScenarioMeta(state);
  const shortlistSet = new Set(state.shortlistIds);

  const whoPills: Array<{ id: UniverseWhoFilter; zh: string; en: string }> = [
    { id: "all", zh: "全部对象", en: "All" },
    { id: "partner", zh: "伴侣", en: "Partner" },
    { id: "friend", zh: "朋友", en: "Friend" },
    { id: "parents", zh: "父母长辈", en: "Parents & Elders" },
    { id: "colleague", zh: "职场同事", en: "Colleagues & Mentors" },
    { id: "special", zh: "新手爸妈与宠物主", en: "Parents, Kids & Pets" },
  ];

  const budgetPills: Array<{ id: WorkbenchState["universeBudget"]; zh: string; en: string }> = [
    { id: "all", zh: "全部预算", en: "All Budgets" },
    { id: "within_context", zh: `符合当前上限 (≤¥${context.budgetCapRmb})`, en: `Within Cap (≤¥${context.budgetCapRmb})` },
    { id: "under_200", zh: "¥200以内", en: "Under $30" },
    { id: "200_500", zh: "¥200–500", en: "$30–$75" },
    { id: "500_2000", zh: "¥500–2000", en: "$75–$300" },
    { id: "2000_plus", zh: "¥2000+", en: "$300+" },
  ];

  const riskPills: Array<{ id: "all" | RiskTier; zh: string; en: string }> = [
    { id: "all", zh: "全部风险", en: "All Risk" },
    { id: "safe_blind", zh: "✓ 闭眼买", en: "✓ Safe Blind" },
    { id: "ask_first", zh: "💬 先确认", en: "💬 Ask First" },
    { id: "never_guess", zh: "⛔ 禁盲猜", en: "⛔ Never Guess" },
  ];

  return `
    <section class="card compact-card">
      <div class="card-header" style="margin-bottom:8px;">
        <div>
          <h2 class="card-title">${t(lang, `统一 4×3 礼物宇宙（${giftCatalog.length} 个去重实操方向）`, `Unified 4×3 Gift Universe (${giftCatalog.length} Deduplicated Ideas)`)}</h2>
          <p class="card-subtitle">${t(lang, "消耗享乐、长期器物、专属定制、体验服务 4×3 十二宫格互斥穷尽——统一标明「预算 · 最晚提前 · 耗费精力 · 盲买风险」，点一下加入对比台", "MECE 4×3 (12-cell) taxonomy across consumables, durable gear, custom keepsakes, and experiences — uniform 4-metric cards")}</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input id="universeSearchInput" class="search-input" type="search" value="${esc(state.universeSearch)}" placeholder="${t(lang, "搜索礼物或场景（如：茶、家政）", "Search ideas (tea, 48h, pets…)")}" />
          ${badge(t(lang, `显示 ${filtered.length} / ${giftCatalog.length}`, `${filtered.length} of ${giftCatalog.length} ideas`), "blue")}
          <button type="button" id="universeResetBtn" class="action-btn secondary">${t(lang, "重置十二宫格", "Reset Grid")}</button>
          <button type="button" class="action-btn" data-go-tab="shortlist">${t(lang, `前往对比台 (${state.shortlistIds.length}) →`, `Open Shortlist (${state.shortlistIds.length}) →`)}</button>
        </div>
      </div>

      <!-- Interactive 4x3 (12-Cell) MECE Matrix Navigator -->
      <div class="mece-matrix" role="region" aria-label="${t(lang, "4×3 礼物分类十二宫格", "4x3 MECE Gift Taxonomy")}">
        ${universeRows
          .map((row) => {
            const colsForRow = universeCols.filter((c) => c.row === row.id);
            const rowCount = giftCatalog.filter((g) => g.gift_type === row.id).length;
            const rowActive = state.universeRow === row.id && state.universeCol === "all";
            return `
              <div class="mece-row">
                <button type="button" class="mece-row-head ${rowActive ? "active" : ""}" data-uni-row="${row.id}">
                  <span class="mece-row-title">${esc(lang === "zh" ? row.label_zh : row.label_en)} <span class="mono">(${rowCount})</span></span>
                  <span class="mece-row-desc">${esc(lang === "zh" ? row.desc_zh : row.desc_en)}</span>
                </button>
                <div class="mece-cells">
                  ${colsForRow
                    .map((col) => {
                      const colCount = giftCatalog.filter((g) => g.col === col.id).length;
                      const colActive = state.universeCol === col.id;
                      return `<button type="button" class="mece-cell ${colActive ? "active" : ""}" data-uni-col="${col.id}">
                        <div class="mece-cell-top">
                          <strong>${esc(lang === "zh" ? col.label_zh : col.label_en)}</strong>
                          <span class="mece-count">${colCount}</span>
                        </div>
                        <span class="mece-cell-desc">${esc(lang === "zh" ? col.desc_zh : col.desc_en)}</span>
                      </button>`;
                    })
                    .join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>

      <div class="filter-rows" style="margin-top:9px;">
        <div class="filter-row">
          <span class="filter-label">${t(lang, "对象", "For")}</span>
          <div class="pill-bar">
            ${whoPills
              .map(
                (wp) =>
                  `<button type="button" class="pill-btn xs ${state.universeWho === wp.id ? "active" : ""}" data-uni-who="${wp.id}">${esc(t(lang, wp.zh, wp.en))}</button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${t(lang, "预算", "Budget")}</span>
          <div class="pill-bar">
            ${budgetPills
              .map(
                (bp) =>
                  `<button type="button" class="pill-btn xs ${state.universeBudget === bp.id ? "active" : ""}" data-uni-budget="${bp.id}">${esc(t(lang, bp.zh, bp.en))}</button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${t(lang, "风险", "Risk")}</span>
          <div class="pill-bar">
            ${riskPills
              .map(
                (rp) =>
                  `<button type="button" class="pill-btn xs ${state.universeRisk === rp.id ? "active" : ""}" data-uni-risk="${rp.id}">${esc(t(lang, rp.zh, rp.en))}</button>`,
              )
              .join("")}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${t(lang, "边界", "Scope")}</span>
          <div class="pill-bar">
            <button type="button" id="uniTimelineToggle" class="pill-btn xs ${state.universeTimelineOnly ? "active" : ""}">
              ${t(lang, `⏳ 仅看 ${context.daysLeft} 天内来得及`, `⏳ Fits ${context.daysLeft}d deadline`)}
            </button>
            <button type="button" id="uniScenarioToggle" class="pill-btn xs ${state.universeScenarioOnly ? "active" : ""}">
              ${t(lang, `🎯 仅看「${activeScenario.badge_zh}」推荐`, `🎯 Fits "${activeScenario.badge_en}"`)}
            </button>
            <button type="button" class="pill-btn xs ${state.universeRow === "all" && state.universeCol === "all" ? "active" : ""}" data-uni-row="all">
              ${t(lang, "全部 12 格", "All 12 Cells")}
            </button>
          </div>
        </div>
      </div>
    </section>

    ${
      filtered.length === 0
        ? `<section class="card"><div class="callout warn">${t(lang, "当前筛选条件下没有匹配方向，点右上角「重置十二宫格」或放宽天数/预算试试。", "No ideas match that exact filter combination — click Reset Grid or loosen filters.")}</div></section>`
        : `<section class="grid-3 universe-grid">
            ${filtered
              .map((item) => {
                const inShortlist = shortlistSet.has(item.id);
                const deadlineTight = item.lead_days > context.daysLeft;
                const conflicts = ideaConflictsWithContext(lang, item, context);
                const askText = lang === "zh" ? item.ask_script_zh : item.ask_script_en;
                const cLabel = colLabelById(universeCols, item.col, lang);
                const cardClass =
                  item.risk_tier === "never_guess"
                    ? "idea-danger"
                    : item.risk_tier === "ask_first"
                      ? "idea-caution"
                      : "idea-safe";

                return `<article class="idea-card ${cardClass} ${inShortlist ? "idea-shortlisted" : ""}">
                  <div class="idea-top">
                    <div class="pill-bar">
                      ${rowBadge(lang, item.gift_type, cLabel)}
                      ${riskBadge(lang, item.risk_tier)}
                    </div>
                  </div>
                  ${
                    deadlineTight || conflicts.length > 0
                      ? `<div class="pill-bar">
                          ${deadlineTight ? badge(t(lang, `⏳ 需 ${item.lead_label_zh}（超当前 ${context.daysLeft} 天）`, `⏳ Needs ${item.lead_label_en} (> ${context.daysLeft}d)`), "red") : ""}
                          ${conflicts.length > 0 ? badge(t(lang, "⚠ 与当前红线冲突", "⚠ Conflicts with redline"), "amber") : ""}
                        </div>`
                      : ""
                  }
                  <h3 class="idea-title">${esc(ideaTitle(lang, item))}</h3>
                  <p class="idea-advice">${esc(ideaAdvice(lang, item))}</p>

                  <div class="metric-quad">
                    <div class="metric-cell">
                      <span class="metric-k">${t(lang, "预算范围", "Budget")}</span>
                      <span class="metric-v mono">${esc(ideaBudget(lang, item))}</span>
                    </div>
                    <div class="metric-cell">
                      <span class="metric-k">${t(lang, "最晚提前", "Lead Time")}</span>
                      <span class="metric-v ${deadlineTight ? "text-red" : ""}">${esc(ideaLeadLabel(lang, item))}</span>
                    </div>
                    <div class="metric-cell">
                      <span class="metric-k">${t(lang, "耗费精力", "Effort")}</span>
                      <span class="metric-v">${esc(ideaEffortLabel(lang, item))}</span>
                    </div>
                    <div class="metric-cell">
                      <span class="metric-k">${t(lang, "盲买风险", "Risk")}</span>
                      <span class="metric-v">${esc(t(lang, RISK_LABELS[item.risk_tier].zh, RISK_LABELS[item.risk_tier].en))}</span>
                    </div>
                  </div>

                  <div class="idea-ask">
                    <span class="idea-ask-label">${t(lang, "💬 怎么自然确认：", "💬 Casual check:")}</span>
                    <span>${esc(askText)}</span>
                  </div>

                  <div class="idea-foot">
                    <div class="pill-bar">
                      ${item.who.slice(0, 3).map((w) => badge(t(lang, WHO_LABELS[w].zh, WHO_LABELS[w].en), "slate")).join("")}
                      ${item.tags.includes("pets") ? badge(t(lang, "宠物主", "Pets"), "slate") : ""}
                      ${item.tags.includes("kids") ? badge(t(lang, "儿童", "Kids"), "slate") : ""}
                      ${item.tags.includes("new_parents") ? badge(t(lang, "新手爸妈", "New Parents"), "slate") : ""}
                    </div>
                    <button type="button" class="shortlist-toggle-btn ${inShortlist ? "active" : ""}" data-toggle-shortlist="${esc(item.id)}">
                      ${inShortlist ? t(lang, "✓ 已在对比台", "✓ In Shortlist") : t(lang, "＋ 加入对比台", "+ Add to Shortlist")}
                    </button>
                  </div>
                </article>`;
              })
              .join("")}
          </section>`
    }
  `;
}
