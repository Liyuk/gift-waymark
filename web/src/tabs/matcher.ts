function renderMatcherTab(state: WorkbenchState): string {
  const { lang, matcher, memoPeople } = state;
  const result = runQuickMatcher(state);

  const relOptions: RelationshipType[] = ["partner", "friend", "parents", "mentor", "colleague"];
  const budgetOptions: BudgetTier[] = ["under_200", "200_500", "500_2000", "2000_plus"];
  const fitOptions: Array<{ id: FitNeed; zh: string; en: string; descZh: string; descEn: string }> = [
    { id: "practical", zh: "实用好物", en: "Practical", descZh: "平时用得上或能升级", descEn: "Useful daily upgrade" },
    { id: "keepsake", zh: "留个纪念", en: "Keepsake", descZh: "把共同回忆放进礼物", descEn: "Carry a shared story" },
    { id: "experience", zh: "什么都不缺", en: "Lacks Nothing", descZh: "送一段轻松共处时间", descEn: "Share unhurried time" },
  ];

  const occasionPresets =
    lang === "zh"
      ? ["生日", "纪念日", "节日", "感谢"]
      : ["Birthday", "Anniversary", "Holiday", "Thank-You"];

  const deadlinePresets = [
    { days: 1, zh: "1天救急", en: "1d Rush" },
    { days: 4, zh: "4天", en: "4d" },
    { days: 9, zh: "9天", en: "9d" },
    { days: 18, zh: "18天+", en: "18d+" },
  ];

  const selectedPrefsCount = matcher.preferences.length + matcher.hardLimits.length;

  return `
    <section class="matcher-layout">
      <div class="card matcher-controls">
        <div class="step-block">
          <div class="step-head-row">
            <div class="step-title"><span class="step-num">1</span> ${t(lang, "送给谁 & 什么日子", "Who & Occasion")}</div>
            <select id="matcherPersonSelect" class="sleek-select" aria-label="${t(lang, "从备忘本载入", "Load from Memo")}">
              ${memoPeople
                .map((p) => `<option value="${esc(p.id)}" ${matcher.personId === p.id ? "selected" : ""}>📒 ${esc(p.name)}</option>`)
                .join("")}
              <option value="custom" ${matcher.personId === "custom" ? "selected" : ""}>${t(lang, "＋ 自定义其他人", "+ Custom Person")}</option>
            </select>
          </div>
          ${
            matcher.personId === "custom"
              ? `<div class="field" style="margin-bottom:7px;">
                  <input id="matcherCustomName" type="text" value="${esc(matcher.customName)}" placeholder="${t(lang, "TA 的称呼（用于礼卡落款，选填）", "Their name (for card draft, optional)")}" />
                </div>`
              : ""
          }
          <div class="pill-bar" style="margin-bottom:6px;">
            ${relOptions
              .map(
                (r) =>
                  `<button type="button" class="pill-btn sm ${matcher.relationship === r ? "active" : ""}" data-match-rel="${r}">${esc(t(lang, WHO_LABELS[r].zh, WHO_LABELS[r].en))}</button>`,
              )
              .join("")}
          </div>
          <div class="pill-bar">
            ${occasionPresets
              .map((occ) => `<button type="button" class="pill-btn xs ${matcher.occasion === occ ? "active" : ""}" data-match-occ="${esc(occ)}">${esc(occ)}</button>`)
              .join("")}
            <input id="matcherOccasionInput" class="mini-input" type="text" value="${occasionPresets.includes(matcher.occasion) ? "" : esc(matcher.occasion)}" placeholder="${t(lang, "其他日子…", "Custom…")}" style="width:86px;padding:3px 7px;font-size:11.5px;" />
          </div>
        </div>

        <div class="step-block">
          <div class="step-title"><span class="step-num">2</span> ${t(lang, "预算 & 还剩几天", "Budget & Days Left")}</div>
          <div class="pill-bar" style="margin-bottom:6px;">
            ${budgetOptions
              .map(
                (b) =>
                  `<button type="button" class="pill-btn sm ${matcher.budgetTier === b ? "active" : ""}" data-match-budget="${b}">${esc(t(lang, BUDGET_LABELS[b].zh, BUDGET_LABELS[b].en))}</button>`,
              )
              .join("")}
          </div>
          <div class="pill-bar">
            ${deadlinePresets
              .map((d) => `<button type="button" class="pill-btn xs ${matcher.daysLeft === d.days || (d.days === 18 && matcher.daysLeft >= 18) ? "active" : ""}" data-match-days="${d.days}">${esc(t(lang, d.zh, d.en))}</button>`)
              .join("")}
          </div>
        </div>

        <div class="step-block" style="margin-bottom:8px;">
          <div class="step-title"><span class="step-num">3</span> ${t(lang, "TA 现在最缺什么", "What Fits Best Right Now")}</div>
          <div class="fit-grid" style="margin-bottom:0;">
            ${fitOptions
              .map(
                (f) => `<button type="button" class="fit-btn ${matcher.fitNeed === f.id ? "active" : ""}" data-match-fit="${f.id}">
                  <strong>${esc(t(lang, f.zh, f.en))}</strong>
                  <span>${esc(t(lang, f.descZh, f.descEn))}</span>
                </button>`,
              )
              .join("")}
          </div>
        </div>

        <details class="prefs-drawer">
          <summary>
            <span>${t(lang, `＋ 补充 TA 的偏好与雷区（选填 · 已选 ${selectedPrefsCount} 项）`, `+ Preferences & Red Lines (Optional · ${selectedPrefsCount} selected)`)}</span>
          </summary>
          <div class="prefs-drawer-body">
            <label class="checkbox-inline" style="margin-bottom:8px;">
              <input id="matcherSharedMemCheck" type="checkbox" ${matcher.hasSharedMemory ? "checked" : ""} />
              <span>${t(lang, "我们有共同经历（票根/旅行/合影/暗号）", "We have real shared memories (trips, stubs, inside jokes)")}</span>
            </label>
            <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px;">${t(lang, "偏好线索：", "Preferences:")}</div>
            <div class="pill-bar" style="margin-bottom:8px;">
              ${PREFERENCE_OPTIONS.map((p) => {
                const on = matcher.preferences.includes(p.id);
                return `<button type="button" class="pill-btn xs ${on ? "active" : ""}" data-match-pref="${p.id}">${esc(t(lang, p.zh, p.en))}</button>`;
              }).join("")}
            </div>
            <div style="font-size:11px;font-weight:700;color:var(--muted);margin-bottom:4px;">${t(lang, "忌口 / 绝对避开：", "Hard limits to avoid:")}</div>
            <div class="pill-bar">
              ${HARD_LIMIT_OPTIONS.map((l) => {
                const on = matcher.hardLimits.includes(l.id);
                return `<button type="button" class="pill-btn xs limit-chip ${on ? "active" : ""}" data-match-limit="${l.id}">${esc(t(lang, l.zh, l.en))}</button>`;
              }).join("")}
            </div>
          </div>
        </details>
      </div>

      <div class="matcher-results">
        <div class="results-action-bar">
          <div>
            <h2 class="card-title" style="margin:0;">${t(lang, "为 TA 匹配的三路方案", "3 Tailored Gift Directions")}</h2>
            <div style="font-size:12px;color:var(--muted);margin-top:2px;">
              ${result.reminders.slice(0, 3).map((r) => esc(r)).join(" · ")}
            </div>
          </div>
          <div class="pill-bar">
            <button type="button" id="sharePlanLinkBtn" class="action-btn secondary">${t(lang, "🔗 复制方案链接", "🔗 Share Plan Link")}</button>
            <button type="button" id="matcherOpenQuizBtn" class="action-btn">${t(lang, "🎯 防踩雷小测", "🎯 Gifting Quiz")}</button>
          </div>
        </div>

        <div class="matcher-cards">
          ${result.cards
            .map(
              (card) => `<article class="match-card ${card.isPriority ? "match-priority" : ""}">
                <div class="match-card-head">
                  <div>
                    <div class="pill-bar" style="margin-bottom:4px;">
                      ${typeBadge(lang, card.track)}
                      ${card.isPriority ? badge(t(lang, "⭐ 首选方向", "⭐ Best Fit"), "amber") : ""}
                      ${safetyBadge(lang, card.idea.safety)}
                    </div>
                    <h3 class="match-card-title">${esc(ideaTitle(lang, card.idea))}</h3>
                  </div>
                  <div style="text-align:right;flex-shrink:0;">
                    <div class="budget-tag">${esc(ideaBudget(lang, card.idea))}</div>
                    <div style="font-size:11px;color:${card.feasibleOnTime ? "var(--green)" : "var(--red)"};font-weight:600;">
                      ${card.feasibleOnTime ? t(lang, "来得及准备", "Fits timeline") : t(lang, `需约 ${card.idea.lead_days} 天`, `Needs ~${card.idea.lead_days}d`)}
                    </div>
                  </div>
                </div>

                <div class="match-section">
                  <p style="margin:0;color:var(--text);">${esc(card.whyFits)}</p>
                </div>

                <div class="match-section script-box">
                  <div class="script-box-row">
                    <div>
                      <div class="match-label">${t(lang, "💬 自然开口问法", "💬 How to ask naturally")}</div>
                      <p id="askScript-${card.track}" style="margin:0;">“${esc(card.askScript)}”</p>
                    </div>
                    <button type="button" class="action-btn secondary xs copy-match-btn" data-copy-target="askScript-${card.track}">${t(lang, "复制问法", "Copy")}</button>
                  </div>
                </div>

                <div class="match-section card-draft-row">
                  <div style="min-width:0;flex:1;">
                    <div class="match-label">${t(lang, "✍️ 不肉麻手写卡片", "✍️ Genuine card note")}</div>
                    <p id="cardDraft-${card.track}" class="card-draft-text">${esc(card.cardDraft)}</p>
                  </div>
                  <div class="pill-bar" style="flex-shrink:0;">
                    <button type="button" class="action-btn secondary xs copy-match-btn" data-copy-target="cardDraft-${card.track}">${t(lang, "复制赠言", "Copy Note")}</button>
                    <button type="button" class="action-btn xs" data-gift-card-track="${card.track}">${t(lang, "🖼️ 生成礼卡图", "🖼️ Card PNG")}</button>
                  </div>
                </div>
              </article>`,
            )
            .join("")}
        </div>
      </div>
    </section>
  `;
}
