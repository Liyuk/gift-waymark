function renderShortlistTab(state: WorkbenchState): string {
  const { lang, giftCatalog, universeCols, shortlistIds } = state;
  const activeScenario = getContextScenarioMeta(state);
  const displayName = getContextDisplayName(state);

  const candidates = shortlistIds
    .map((id) => giftCatalog.find((g) => g.id === id))
    .filter((g): g is GiftIdea => Boolean(g));

  const evals = candidates.map((idea) => evaluateShortlistCandidate(idea, state));

  return `
    <section class="card compact-card">
      <div class="card-header" style="margin-bottom:6px;">
        <div>
          <h2 class="card-title">${t(lang, `候选对比与排雷台（${displayName} · ${lang === "zh" ? activeScenario.badge_zh : activeScenario.badge_en}）`, `Shortlist & De-Risk Desk (${displayName} · ${activeScenario.badge_en})`)}</h2>
          <p class="card-subtitle">${t(lang, "把预算匹配、截止日期、个人精力、缺口信息、自然开口话术、Plan B 备选和赠言草稿摆在同一张桌面对比", "Compare budget fit, deadline feasibility, effort, missing info, natural check scripts, Plan B pivots, and card drafts side by side")}</p>
        </div>
        <div class="pill-bar">
          <button type="button" id="shortlistDefaultsBtn" class="action-btn secondary">${t(lang, "恢复当前情境默认推荐", "Reset to Context Defaults")}</button>
          <button type="button" class="action-btn" data-go-tab="universe">${t(lang, "＋ 去 4×3 宇宙挑更多", "+ Pick More in Universe")}</button>
        </div>
      </div>

      ${
        evals.length === 0
          ? `<div class="callout warn">${t(lang, "对比台暂时是空的：点击上方「恢复当前情境默认推荐」或去 4×3 礼物宇宙点选候选礼物。", "Your shortlist is empty — click Reset to Context Defaults or add candidates from Step 2.")}</div>`
          : `<div class="compare-table-wrap">
              <table class="compare-table">
                <thead>
                  <tr>
                    <th>${t(lang, "候选礼物", "Candidate")}</th>
                    <th>${t(lang, "预算匹配", "Budget Fit")}</th>
                    <th>${t(lang, "截止期限", "Deadline")}</th>
                    <th>${t(lang, "耗费精力", "Effort")}</th>
                    <th>${t(lang, "盲买风险", "Risk")}</th>
                    <th>${t(lang, "待确认缺口 / 红线", "Missing Info & Redlines")}</th>
                  </tr>
                </thead>
                <tbody>
                  ${evals
                    .map((ev) => {
                      const cLabel = colLabelById(universeCols, ev.idea.col, lang);
                      const isFinal = state.selectedFinalId === ev.idea.id;
                      return `<tr>
                        <td>
                          <div style="font-weight:700;">${esc(ideaTitle(lang, ev.idea))}</div>
                          <div style="font-size:11px;color:var(--muted);margin-top:2px;">
                            ${esc(t(lang, ROW_LABELS[ev.idea.gift_type].zh, ROW_LABELS[ev.idea.gift_type].en))} · ${esc(cLabel)}
                            ${isFinal ? ` · ${t(lang, "已选定", "Selected")}` : ""}
                          </div>
                        </td>
                        <td>
                          ${badge(
                            ev.budgetStatus === "fit"
                              ? t(lang, "符合预算", "Within Cap")
                              : ev.budgetStatus === "tight"
                                ? t(lang, "选入门档", "Lower Tier")
                                : t(lang, "超预算", "Over Cap"),
                            ev.budgetStatus === "fit" ? "green" : ev.budgetStatus === "tight" ? "amber" : "red",
                          )}
                          <div class="table-sub mono">${esc(ideaBudget(lang, ev.idea))}</div>
                        </td>
                        <td>
                          ${badge(
                            ev.deadlineOk ? t(lang, "来得及", "On Time") : t(lang, "时间偏紧", "Too Tight"),
                            ev.deadlineOk ? "green" : "red",
                          )}
                          <div class="table-sub">${esc(ideaLeadLabel(lang, ev.idea))}</div>
                        </td>
                        <td>
                          <strong>${esc(ideaEffortLabel(lang, ev.idea))}</strong>
                          <div class="table-sub">${esc(ev.idea.materials_zh.length > 0 ? (lang === "zh" ? ev.idea.materials_zh[0] : ev.idea.materials_en[0]) : "—")}</div>
                        </td>
                        <td>${riskBadge(lang, ev.idea.risk_tier)}</td>
                        <td>
                          ${
                            ev.conflicts.length > 0
                              ? `<span class="text-red" style="font-weight:600;">${esc(ev.conflicts[0])}</span>`
                              : `<span>${esc(ev.missingInfo)}</span>`
                          }
                        </td>
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </section>

    ${
      evals.length > 0
        ? `<section class="shortlist-cards">
            ${evals
              .map((ev) => {
                const { idea } = ev;
                const cLabel = colLabelById(universeCols, idea.col, lang);
                const isFinal = state.selectedFinalId === idea.id;
                const mats = lang === "zh" ? idea.materials_zh : idea.materials_en;
                return `<article class="shortlist-card ${ev.isRecommendedFit ? "shortlist-fit" : ""} ${isFinal ? "shortlist-selected" : ""}">
                  <div class="shortlist-card-head">
                    <div>
                      <div class="pill-bar" style="margin-bottom:5px;">
                        ${rowBadge(lang, idea.gift_type, cLabel)}
                        ${riskBadge(lang, idea.risk_tier)}
                        ${ev.isRecommendedFit ? badge(t(lang, "⭐ 当前条件最稳", "⭐ Top Fit"), "green") : ""}
                        ${isFinal ? badge(t(lang, "✓ 已定为首选", "✓ Final Pick"), "blue") : ""}
                      </div>
                      <h3 class="shortlist-card-title">${esc(ideaTitle(lang, idea))}</h3>
                      <p class="card-subtitle" style="margin-top:3px;">${esc(ideaAdvice(lang, idea))}</p>
                    </div>
                    <div class="shortlist-head-right">
                      <div class="budget-tag">${esc(ideaBudget(lang, idea))}</div>
                      <div style="font-size:11.5px;color:${ev.deadlineOk ? "var(--green)" : "var(--red)"};font-weight:600;">${esc(ev.deadlineNote)}</div>
                      <button type="button" class="pill-btn xs" data-remove-shortlist="${esc(idea.id)}" style="margin-top:4px;">${t(lang, "移出对比", "Remove")}</button>
                    </div>
                  </div>

                  <div class="shortlist-grid-body">
                    <div class="shortlist-col">
                      <div class="callout ${ev.conflicts.length > 0 || !ev.deadlineOk ? "danger" : "warn"}" style="margin-bottom:8px;">
                        <strong>${t(lang, "待确认缺口与红线：", "Missing Info & Redlines:")}</strong>
                        <div>${esc(ev.missingInfo)}</div>
                        ${ev.conflicts.map((c) => `<div style="margin-top:4px;font-weight:600;">• ${esc(c)}</div>`).join("")}
                      </div>

                      <div class="script-box">
                        <div class="script-box-head">
                          <span class="match-label">${t(lang, "💬 一句话自然确认话术（不破坏惊喜 · 可直接发）", "💬 1-Line Natural Confirmation Script (Copyable)")}</span>
                          <button type="button" class="pill-btn xs copy-text-btn" data-copy-target="askScript-${esc(idea.id)}">${t(lang, "复制话术", "Copy Script")}</button>
                        </div>
                        <p id="askScript-${esc(idea.id)}" style="margin:3px 0 0;font-size:12.5px;">${esc(ev.askScript)}</p>
                      </div>
                    </div>

                    <div class="shortlist-col">
                      <div class="callout ok" style="margin-bottom:8px;">
                        <strong>${t(lang, "🔄 Plan B 自动兜底（对方已有、婉拒或来不及时）：", "🔄 Automatic Plan B Pivot (If owned, declined, or tight):")}</strong>
                        <div style="margin-top:3px;">${esc(ev.pivotText)}</div>
                      </div>

                      <div class="card-draft-row">
                        <div style="flex:1;">
                          <div class="match-label">${t(lang, "✉️ 简短手写卡片草稿（不肉麻版）", "✉️ Short, Honest Card Note Draft")}</div>
                          <p id="cardDraft-${esc(idea.id)}" class="card-draft-text" style="margin:2px 0 0;">${esc(ev.cardDraft)}</p>
                        </div>
                        <button type="button" class="action-btn secondary copy-text-btn" data-copy-target="cardDraft-${esc(idea.id)}">${t(lang, "复制赠言", "Copy Note")}</button>
                      </div>
                    </div>
                  </div>

                  <div class="shortlist-card-foot">
                    <div class="pill-bar">
                      <span style="font-size:11.5px;color:var(--muted);font-weight:600;">${t(lang, "需准备：", "Prep:")}</span>
                      ${mats.map((m) => badge(m, "slate")).join("")}
                      <span style="font-size:11.5px;color:var(--muted);margin-left:6px;">${esc(ev.budgetNote)} · ${t(lang, "精力：", "Effort: ")}${esc(ideaEffortLabel(lang, idea))}</span>
                    </div>
                    <button type="button" class="action-btn" data-select-final="${esc(idea.id)}">
                      ${isFinal ? t(lang, "已选定 · 去 Step 4 交付清单 →", "Selected · Go to Step 4 Checklist →") : t(lang, "定下这件 · 去 Step 4 交付清单 →", "Choose This · Go to Step 4 →")}
                    </button>
                  </div>
                </article>`;
              })
              .join("")}
          </section>`
        : ""
    }
  `;
}
