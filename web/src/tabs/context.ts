function renderContextTab(state: WorkbenchState): string {
  const { lang, context, memoPeople, scenarios } = state;
  const activeScenario = getContextScenarioMeta(state);

  const relOptions: RelationshipType[] = ["partner", "friend", "parents", "mentor", "colleague"];
  const budgetOptions: BudgetTier[] = ["under_200", "200_500", "500_2000", "2000_plus"];
  const occasionPresets =
    lang === "zh"
      ? ["生日", "纪念日", "见家长", "乔迁/婚礼", "致谢", "告别"]
      : ["Birthday", "Anniversary", "Meet Parents", "Housewarming", "Thank-You", "Farewell"];

  const highPainIds: ScenarioId[] = [
    "48h_emergency",
    "early_ambiguous",
    "partner_parents",
    "workplace_milestone",
  ];
  const highPainScenarios = scenarios.filter((s) => highPainIds.includes(s.id));
  const classicScenarios = scenarios.filter((s) => !highPainIds.includes(s.id));

  // Count how many ideas fit current deadline & budget cap
  const effectiveCap =
    context.hardLimits.includes("workplace_cap") || context.relationship === "mentor" || context.relationship === "colleague"
      ? Math.min(context.budgetCapRmb, 350)
      : context.budgetCapRmb;
  const feasibleCount = state.giftCatalog.filter(
    (g) => g.lead_days <= context.daysLeft && g.min_rmb <= effectiveCap && ideaConflictsWithContext(lang, g, context).length === 0,
  ).length;

  return `
    <section class="card compact-card">
      <div class="card-header" style="margin-bottom:4px;">
        <div>
          <h2 class="card-title">${t(lang, "Step 1 · 先划清边界，再看具体礼物", "Step 1 · Set Context & Boundaries First")}</h2>
          <p class="card-subtitle">${t(lang, "把时间底线、预算上限、已知偏好和不能踩的雷一次定好，后面的 3×3 礼物宇宙与对比排雷台会实时同步", "Lock in deadline, budget cap, preferences, and redlines here — Step 2 & Step 3 adapt automatically")}</p>
        </div>
        ${badge(t(lang, `当前有 ${feasibleCount} 个方向完全契合`, `${feasibleCount} ideas fit cleanly right now`), "green")}
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="step-block">
          <div class="step-title"><span class="step-num">1</span> ${t(lang, "送给谁 & 关系阶段", "Recipient & Relationship")}</div>
          <div class="field" style="margin-bottom:8px;">
            <label for="ctxPersonSelect">${t(lang, "从人情档案载入，或新建临时对象", "Load from People Archive or start fresh")}</label>
            <select id="ctxPersonSelect">
              ${memoPeople
                .map((p) => `<option value="${esc(p.id)}" ${context.personId === p.id ? "selected" : ""}>${esc(p.name)}</option>`)
                .join("")}
              <option value="custom" ${context.personId === "custom" ? "selected" : ""}>${t(lang, "＋ 新对象 / 临时自定义", "+ New / Custom Recipient")}</option>
            </select>
          </div>
          ${
            context.personId === "custom"
              ? `<div class="field" style="margin-bottom:8px;">
                  <label for="ctxCustomName">${t(lang, "称呼（用于生成卡片赠言）", "Name (used for card note draft)")}</label>
                  <input id="ctxCustomName" type="text" value="${esc(context.customName)}" placeholder="${t(lang, "比如：小雨、未来岳父、部门实习生", "e.g. Sam, Alex's parents")}" />
                </div>`
              : ""
          }
          <div class="pill-bar" style="margin-bottom:8px;">
            ${relOptions
              .map(
                (r) =>
                  `<button type="button" class="pill-btn sm ${context.relationship === r ? "active" : ""}" data-ctx-rel="${r}">${esc(t(lang, WHO_LABELS[r].zh, WHO_LABELS[r].en))}</button>`,
              )
              .join("")}
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <input id="ctxOccasionInput" class="mini-input" type="text" value="${esc(context.occasion)}" placeholder="${t(lang, "场合名称", "Occasion")}" style="width:120px;" />
            <div class="pill-bar">
              ${occasionPresets
                .map((occ) => `<button type="button" class="pill-btn xs ${context.occasion === occ ? "active" : ""}" data-ctx-occ="${esc(occ)}">${esc(occ)}</button>`)
                .join("")}
            </div>
          </div>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">2</span> ${t(lang, "高频高痛点场景（点选自动带入边界提示）", "Real High-Pain Scenarios")}</div>
          <div class="scenario-grid" style="margin-bottom:8px;">
            ${highPainScenarios
              .map(
                (sc) => `<button type="button" class="scenario-btn ${context.scenario === sc.id ? "active" : ""}" data-ctx-scenario="${sc.id}">
                  <strong>${esc(lang === "zh" ? sc.label_zh : sc.label_en)}</strong>
                  <span>${esc(lang === "zh" ? sc.badge_zh : sc.badge_en)}</span>
                </button>`,
              )
              .join("")}
          </div>
          <div class="pill-bar" style="margin-bottom:8px;">
            ${classicScenarios
              .map(
                (sc) => `<button type="button" class="pill-btn xs ${context.scenario === sc.id ? "active" : ""}" data-ctx-scenario="${sc.id}">${esc(lang === "zh" ? sc.label_zh : sc.label_en)}</button>`,
              )
              .join("")}
          </div>
          <div class="callout ok" style="font-size:12px;">
            <strong>${t(lang, "场景提醒：", "Scenario Tip:")}</strong>
            ${esc(lang === "zh" ? activeScenario.guidance_zh : activeScenario.guidance_en)}
          </div>
        </div>

        <div class="step-block" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">
          <div class="step-title"><span class="step-num">3</span> ${t(lang, "预算上限 & 距离送礼还剩几天", "Budget Cap & Days Left")}</div>
          <div class="pill-bar" style="margin-bottom:8px;">
            ${budgetOptions
              .map(
                (b) =>
                  `<button type="button" class="pill-btn sm ${context.budgetTier === b ? "active" : ""}" data-ctx-budget="${b}">${esc(t(lang, BUDGET_LABELS[b].zh, BUDGET_LABELS[b].en))}</button>`,
              )
              .join("")}
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
            <label for="ctxCapInput" style="font-size:12px;font-weight:600;color:var(--muted);">${t(lang, "自定义上限 (¥)", "Budget ceiling (¥)")}</label>
            <input id="ctxCapInput" class="mini-input" type="number" min="20" max="20000" step="50" value="${context.budgetCapRmb}" style="width:86px;" />
            <div class="pill-bar">
              ${[150, 350, 500, 1500]
                .map((cap) => `<button type="button" class="pill-btn xs ${context.budgetCapRmb === cap ? "active" : ""}" data-ctx-cap="${cap}">¥${cap}</button>`)
                .join("")}
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label for="ctxDaysInput" style="font-size:12px;font-weight:600;color:var(--muted);">${t(lang, "还剩几天（硬过滤长工期定制）", "Days left (filters slow custom items)")}</label>
            <input id="ctxDaysInput" class="mini-input" type="number" min="0" max="90" value="${context.daysLeft}" style="width:68px;" />
            <div class="pill-bar">
              ${[1, 2, 5, 7, 14, 21]
                .map((d) => `<button type="button" class="pill-btn xs ${context.daysLeft === d ? "active" : ""}" data-ctx-days="${d}">${d}${t(lang, "天", "d")}</button>`)
                .join("")}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="step-block">
          <div class="step-title"><span class="step-num">4</span> ${t(lang, "日常材质偏好 & 共同经历基础", "Metal Preference & Shared History")}</div>
          <div style="font-size:11.5px;color:var(--muted);margin-bottom:5px;">${t(lang, "平时戴什么材质首饰：", "Daily jewelry metal:")}</div>
          <div class="pill-bar" style="margin-bottom:10px;">
            ${METAL_PREF_OPTIONS.map(
              (m) =>
                `<button type="button" class="pill-btn xs ${context.metalPref === m.id ? "active" : ""}" data-ctx-metal="${m.id}">${esc(t(lang, m.zh, m.en))}</button>`,
            ).join("")}
          </div>
          <label class="checkbox-inline">
            <input id="ctxSharedMemCheck" type="checkbox" ${context.hasSharedMemory ? "checked" : ""} />
            <span>${t(lang, "我们之间有真实的共同经历（旅行票根 / 合照 / 共同暗号，可解锁深度定制）", "We have real shared memories (trips, stubs, photos, inside jokes)")}</span>
          </label>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">5</span> ${t(lang, "已知偏好线索（可多选）", "Known Preferences (Tap any)")}</div>
          <div class="pill-bar">
            ${PREFERENCE_OPTIONS.map((p) => {
              const on = context.preferences.includes(p.id);
              return `<button type="button" class="pill-btn xs ${on ? "active" : ""}" data-ctx-pref="${p.id}">${esc(t(lang, p.zh, p.en))}</button>`;
            }).join("")}
          </div>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">6</span> ${t(lang, "红线与避坑项（自动在 3×3 宇宙与排雷台标红）", "Hard Redlines (Flagged automatically in Step 2 & 3)")}</div>
          <div class="pill-bar">
            ${HARD_LIMIT_OPTIONS.map((l) => {
              const on = context.hardLimits.includes(l.id);
              return `<button type="button" class="pill-btn xs limit-chip ${on ? "active" : ""}" data-ctx-limit="${l.id}">${esc(t(lang, l.zh, l.en))}</button>`;
            }).join("")}
          </div>
        </div>

        <div class="callout" style="margin-top:8px;">
          <div style="font-weight:700;margin-bottom:4px;">${t(lang, "当前边界已生效 · 下一步怎么走？", "Boundaries Locked · Ready for Next Step")}</div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:10px;">
            ${t(
              lang,
              `对象：${getContextDisplayName(state)} · 场景：${activeScenario.label_zh} · 有效预算上限 ¥${effectiveCap} · 剩 ${context.daysLeft} 天`,
              `For: ${getContextDisplayName(state)} · Scenario: ${activeScenario.label_en} · Cap ¥${effectiveCap} · ${context.daysLeft}d left`,
            )}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="action-btn" data-go-tab="universe">${t(lang, `进入 Step 2 · 3×3 礼物宇宙 (${feasibleCount} 个契合) →`, `Step 2 · Browse 3×3 Universe (${feasibleCount} fit) →`)}</button>
            <button type="button" class="action-btn secondary" data-go-tab="shortlist">${t(lang, `直接看 Step 3 · 对比排雷台 (${state.shortlistIds.length}) →`, `Step 3 · Shortlist Desk (${state.shortlistIds.length}) →`)}</button>
          </div>
        </div>
      </div>
    </section>
  `;
}
