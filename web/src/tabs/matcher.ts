function renderMatcherTab(state: WorkbenchState): string {
  const { lang, matcher, memoPeople } = state;
  const result = runQuickMatcher(state);

  const relOptions: RelationshipType[] = ["partner", "friend", "parents", "mentor", "colleague"];
  const budgetOptions: BudgetTier[] = ["under_200", "200_500", "500_2000", "2000_plus"];
  const fitOptions: Array<{ id: FitNeed; zh: string; en: string; descZh: string; descEn: string }> = [
    { id: "practical", zh: "缺实用好物", en: "Practical Everyday", descZh: "平时用得上或刚好能升级", descEn: "Useful daily item or upgrade" },
    { id: "keepsake", zh: "想留个纪念", en: "Personal Keepsake", descZh: "把你们的回忆放进礼物里", descEn: "Carry a real shared story" },
    { id: "experience", zh: "什么都不缺", en: "Lacks Nothing", descZh: "送一段轻松共处的时间", descEn: "Share unhurried time instead" },
  ];

  const occasionPresets =
    lang === "zh"
      ? ["生日", "纪念日", "节日", "感谢", "告别"]
      : ["Birthday", "Anniversary", "Holiday", "Thank-You", "Farewell"];

  return `
    <section class="matcher-layout">
      <div class="card matcher-controls">
        <div class="card-header" style="margin-bottom:8px;">
          <div>
            <h2 class="card-title">${t(lang, "30 秒挑合适方案", "30-Second Quick Gift Matcher")}</h2>
            <p class="card-subtitle">${t(lang, "按「人 × 预算与时间 × 当前状态 × 偏好禁忌」立刻给出 3 路方案与开口话术", "Pick the person, budget, timing, and limits to get 3 tailored options & natural scripts")}</p>
          </div>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">1</span> ${t(lang, "送给谁 & 什么日子", "Who & What Occasion")}</div>
          <div class="field" style="margin-bottom:8px;">
            <label for="matcherPersonSelect">${t(lang, "从备忘本载入，或直接自定义", "Load from Memo or customize")}</label>
            <select id="matcherPersonSelect">
              ${memoPeople
                .map((p) => `<option value="${esc(p.id)}" ${matcher.personId === p.id ? "selected" : ""}>${esc(p.name)}</option>`)
                .join("")}
              <option value="custom" ${matcher.personId === "custom" ? "selected" : ""}>${t(lang, "＋ 自定义其他人", "+ Custom Person")}</option>
            </select>
          </div>
          ${
            matcher.personId === "custom"
              ? `<div class="field" style="margin-bottom:8px;">
                  <label for="matcherCustomName">${t(lang, "称呼（用于生成卡片草稿）", "Name (for card draft)")}</label>
                  <input id="matcherCustomName" type="text" value="${esc(matcher.customName)}" placeholder="${t(lang, "比如：小雨、陈姐", "e.g. Sam, Alex")}" />
                </div>`
              : ""
          }
          <div class="pill-bar" style="margin-bottom:8px;">
            ${relOptions
              .map(
                (r) =>
                  `<button type="button" class="pill-btn sm ${matcher.relationship === r ? "active" : ""}" data-match-rel="${r}">${esc(t(lang, WHO_LABELS[r].zh, WHO_LABELS[r].en))}</button>`,
              )
              .join("")}
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <input id="matcherOccasionInput" class="mini-input" type="text" value="${esc(matcher.occasion)}" placeholder="${t(lang, "场合", "Occasion")}" style="width:110px;" />
            <div class="pill-bar">
              ${occasionPresets
                .map((occ) => `<button type="button" class="pill-btn xs ${matcher.occasion === occ ? "active" : ""}" data-match-occ="${esc(occ)}">${esc(occ)}</button>`)
                .join("")}
            </div>
          </div>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">2</span> ${t(lang, "心理预算 & 还剩几天", "Budget Cap & Days Left")}</div>
          <div class="pill-bar" style="margin-bottom:8px;">
            ${budgetOptions
              .map(
                (b) =>
                  `<button type="button" class="pill-btn sm ${matcher.budgetTier === b ? "active" : ""}" data-match-budget="${b}">${esc(t(lang, BUDGET_LABELS[b].zh, BUDGET_LABELS[b].en))}</button>`,
              )
              .join("")}
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label for="matcherDaysInput" style="font-size:12px;font-weight:600;color:var(--muted);">${t(lang, "距今还剩", "Days left")}</label>
            <input id="matcherDaysInput" class="mini-input" type="number" min="0" max="90" value="${matcher.daysLeft}" style="width:68px;" />
            <div class="pill-bar">
              ${[1, 4, 9, 18]
                .map((d) => `<button type="button" class="pill-btn xs ${matcher.daysLeft === d ? "active" : ""}" data-match-days="${d}">${d}${t(lang, "天", "d")}</button>`)
                .join("")}
            </div>
          </div>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">3</span> ${t(lang, "TA 现在最适合哪种方向", "What Fits Them Right Now")}</div>
          <div class="fit-grid">
            ${fitOptions
              .map(
                (f) => `<button type="button" class="fit-btn ${matcher.fitNeed === f.id ? "active" : ""}" data-match-fit="${f.id}">
                  <strong>${esc(t(lang, f.zh, f.en))}</strong>
                  <span>${esc(t(lang, f.descZh, f.descEn))}</span>
                </button>`,
              )
              .join("")}
          </div>
          <label class="checkbox-inline">
            <input id="matcherSharedMemCheck" type="checkbox" ${matcher.hasSharedMemory ? "checked" : ""} />
            <span>${t(lang, "我们之间有具体的共同经历（票根/旅行/合影/暗号）", "We have real shared memories (trips, stubs, inside jokes)")}</span>
          </label>
        </div>

        <div class="step-block" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">
          <div class="step-title"><span class="step-num">4</span> ${t(lang, "点选已知偏好 & 不能踩的雷", "Known Preferences & Hard Limits")}</div>
          <div style="font-size:11.5px;color:var(--muted);margin-bottom:5px;">${t(lang, "偏好线索（可多选）：", "Preferences (tap any):")}</div>
          <div class="pill-bar" style="margin-bottom:8px;">
            ${PREFERENCE_OPTIONS.map((p) => {
              const on = matcher.preferences.includes(p.id);
              return `<button type="button" class="pill-btn xs ${on ? "active" : ""}" data-match-pref="${p.id}">${esc(t(lang, p.zh, p.en))}</button>`;
            }).join("")}
          </div>
          <div style="font-size:11.5px;color:var(--muted);margin-bottom:5px;">${t(lang, "忌口 / 绝对避开：", "Hard limits to avoid:")}</div>
          <div class="pill-bar">
            ${HARD_LIMIT_OPTIONS.map((l) => {
              const on = matcher.hardLimits.includes(l.id);
              return `<button type="button" class="pill-btn xs limit-chip ${on ? "active" : ""}" data-match-limit="${l.id}">${esc(t(lang, l.zh, l.en))}</button>`;
            }).join("")}
          </div>
        </div>
      </div>

      <div class="matcher-results">
        <div class="callout ok" style="margin-bottom:10px;">
          <strong>${t(lang, "贴心避坑提醒：", "Practical Heads-Up:")}</strong>
          ${result.reminders.map((r) => `<span>${esc(r)}</span>`).join(" ")}
        </div>

        <div class="matcher-cards">
          ${result.cards
            .map(
              (card) => `<article class="match-card ${card.isPriority ? "match-priority" : ""}">
                <div class="match-card-head">
                  <div>
                    <div class="pill-bar" style="margin-bottom:4px;">
                      ${typeBadge(lang, card.track)}
                      ${card.isPriority ? badge(t(lang, "⭐ 当前最稳方向", "⭐ Best Fit Right Now"), "amber") : ""}
                      ${safetyBadge(lang, card.idea.safety)}
                    </div>
                    <h3 class="match-card-title">${esc(ideaTitle(lang, card.idea))}</h3>
                  </div>
                  <div style="text-align:right;">
                    <div class="budget-tag">${esc(ideaBudget(lang, card.idea))}</div>
                    <div style="font-size:11px;color:${card.feasibleOnTime ? "var(--green)" : "var(--red)"};font-weight:600;">
                      ${card.feasibleOnTime ? t(lang, "来得及准备", "Fits timeline") : t(lang, `需约 ${card.idea.lead_days} 天`, `Needs ~${card.idea.lead_days}d`)}
                    </div>
                  </div>
                </div>

                <div class="match-section">
                  <div class="match-label">${t(lang, "为什么适合 TA", "Why it fits")}</div>
                  <p>${esc(card.whyFits)}</p>
                </div>

                <div class="match-section script-box">
                  <div class="match-label">${t(lang, "怎么自然开口确认而不破坏惊喜（可直接发）", "How to ask naturally without spoiling the surprise")}</div>
                  <p>“${esc(card.askScript)}”</p>
                </div>

                <div class="match-section card-draft-row">
                  <div>
                    <div class="match-label">${t(lang, "简短手写卡片赠言草稿（不肉麻版）", "Short, genuine card note draft")}</div>
                    <p id="cardDraft-${card.track}" class="card-draft-text">${esc(card.cardDraft)}</p>
                  </div>
                  <button type="button" class="action-btn secondary copy-match-btn" data-copy-target="cardDraft-${card.track}">${t(lang, "复制赠言", "Copy Note")}</button>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}
