function renderCatalogTab(state: WorkbenchState): string {
  const { lang, giftCatalog } = state;
  const searchLower = state.catalogSearch.trim().toLowerCase();

  const filtered = giftCatalog.filter((item) => {
    if (state.catalogWho !== "all" && !item.who.includes(state.catalogWho)) return false;
    if (state.catalogBudget !== "all" && item.budget_tier !== state.catalogBudget) return false;
    if (state.catalogType !== "all" && item.gift_type !== state.catalogType) return false;
    if (state.catalogSafety !== "all" && item.safety !== state.catalogSafety) return false;
    if (searchLower) {
      const hay = `${item.title_zh} ${item.title_en} ${item.advice_zh} ${item.advice_en} ${item.subcategory} ${item.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(searchLower)) return false;
    }
    return true;
  });

  const whoPills: Array<"all" | RelationshipType> = ["all", "partner", "friend", "parents", "mentor", "colleague"];
  const budgetPills: Array<"all" | BudgetTier> = ["all", "under_200", "200_500", "500_2000", "2000_plus"];
  const typePills: GiftTypeFilter[] = ["all", "everyday", "custom", "experience"];
  const safetyPills: SafetyFilter[] = ["all", "safe_blind", "confirm_first"];

  return `
    <section class="card compact-card" style="margin-bottom:10px;">
      <div class="card-header" style="margin-bottom:6px;">
        <div>
          <h2 class="card-title">${t(lang, "44 个经得起验证的礼物灵感", "44 Grounded Gift Ideas")}</h2>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <input id="catalogSearchInput" class="search-input" type="search" value="${esc(state.catalogSearch)}" placeholder="${t(lang, "搜索礼物（茶、口红、网页、体验…）", "Search (tea, lipstick, travel…)")}" />
          ${badge(t(lang, `${filtered.length} / ${giftCatalog.length}`, `${filtered.length} / ${giftCatalog.length}`), "blue")}
          <button type="button" id="catalogResetBtn" class="action-btn secondary xs">${t(lang, "清空", "Reset")}</button>
        </div>
      </div>

      <div class="filter-rows">
        <div class="filter-row">
          <span class="filter-label">${t(lang, "送谁", "Who")}</span>
          <div class="pill-bar">
            ${whoPills
              .map((w) => {
                const label = w === "all" ? t(lang, "全部", "All") : t(lang, WHO_LABELS[w].zh, WHO_LABELS[w].en);
                return `<button type="button" class="pill-btn xs ${state.catalogWho === w ? "active" : ""}" data-cat-who="${w}">${esc(label)}</button>`;
              })
              .join("")}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${t(lang, "预算", "Budget")}</span>
          <div class="pill-bar">
            ${budgetPills
              .map((b) => {
                const label = b === "all" ? t(lang, "不限", "All") : t(lang, BUDGET_LABELS[b].zh, BUDGET_LABELS[b].en);
                return `<button type="button" class="pill-btn xs ${state.catalogBudget === b ? "active" : ""}" data-cat-budget="${b}">${esc(label)}</button>`;
              })
              .join("")}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${t(lang, "类型", "Type")}</span>
          <div class="pill-bar">
            ${typePills
              .map((tp) => {
                const label = tp === "all" ? t(lang, "全部", "All") : t(lang, TYPE_LABELS[tp].zh, TYPE_LABELS[tp].en);
                return `<button type="button" class="pill-btn xs ${state.catalogType === tp ? "active" : ""}" data-cat-type="${tp}">${esc(label)}</button>`;
              })
              .join("")}
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">${t(lang, "稳妥", "Safety")}</span>
          <div class="pill-bar">
            ${safetyPills
              .map((sf) => {
                const label = sf === "all" ? t(lang, "全部", "All") : t(lang, SAFETY_LABELS[sf].zh, SAFETY_LABELS[sf].en);
                return `<button type="button" class="pill-btn xs ${state.catalogSafety === sf ? "active" : ""}" data-cat-safety="${sf}">${esc(label)}</button>`;
              })
              .join("")}
          </div>
        </div>
      </div>
    </section>

    ${
      filtered.length === 0
        ? `<section class="card"><div class="callout warn">${t(lang, "当前筛选组合下没有匹配的点子，点右上角「清空」试试看全部方向。", "No ideas match that exact filter combination — click Reset to see everything.")}</div></section>`
        : `<section class="grid-3 catalog-grid">
            ${filtered
              .map((item) => {
                const askText = lang === "zh" ? item.ask_script_zh : item.ask_script_en;
                const whoBadges = item.who
                  .slice(0, 3)
                  .map((w) => badge(t(lang, WHO_LABELS[w].zh, WHO_LABELS[w].en), "slate"))
                  .join(" ");
                return `<article class="idea-card ${item.safety === "confirm_first" ? "idea-caution" : "idea-safe"}">
                  <div class="idea-top">
                    <div class="pill-bar">
                      ${typeBadge(lang, item.gift_type)}
                      ${safetyBadge(lang, item.safety)}
                    </div>
                    <span class="budget-tag">${esc(ideaBudget(lang, item))}</span>
                  </div>
                  <h3 class="idea-title">${esc(ideaTitle(lang, item))}</h3>
                  <p class="idea-advice">${esc(ideaAdvice(lang, item))}</p>
                  <div class="idea-ask">
                    <span class="idea-ask-label">${t(lang, "💬 怎么问：", "💬 Ask:")}</span>
                    <span>${esc(askText)}</span>
                  </div>
                  <div class="idea-foot">
                    <div class="pill-bar">${whoBadges}</div>
                    <div class="pill-bar">
                      <button type="button" class="action-btn secondary xs" data-catalog-gift-card="${esc(item.id)}">${t(lang, "🖼️ 出礼卡", "🖼️ Card")}</button>
                      <button type="button" class="action-btn xs" data-catalog-to-matcher="${esc(item.id)}">${t(lang, "去 30 秒细配 →", "Match →")}</button>
                    </div>
                  </div>
                </article>`;
              })
              .join("")}
          </section>`
    }
  `;
}
