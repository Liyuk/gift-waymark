function renderMemoTab(state: WorkbenchState): string {
  const { lang, memoPeople } = state;
  const person = memoPeople.find((p) => p.id === state.selectedMemoId) ?? memoPeople[0];
  const sanityWarnings = runMemoSanityChecks(
    lang,
    person,
    state.memoNoteText,
    state.memoNoteCategory,
    state.memoNoteKind,
    state.memoNoteExact,
  );

  return `
    <section class="card compact-card">
      <div class="card-header" style="margin-bottom:8px;">
        <div>
          <h2 class="card-title">${t(lang, "人名与送礼备忘本（保存在本地浏览器）", "People & Gift Memo (Saved Locally)")}</h2>
          <p class="card-subtitle">${t(lang, "平时随手记下戴金还是戴银、鞋码、讨厌的口味、去年送过什么和对方反应，送礼前翻出来一眼就知道怎么选", "Jot down gold vs. silver, shoe sizes, dislikes, and past reactions — saved locally with instant backup")}</p>
        </div>
        <div class="pill-bar">
          <button type="button" id="memoAddPersonToggleBtn" class="action-btn">${t(lang, "+ 添加新人", "+ Add Person")}</button>
          <button type="button" id="memoProfileCardBtn" class="action-btn secondary">${t(lang, "🖼️ 生成 TA 的送礼说明书", "🖼️ Export Guide PNG")}</button>
          <button type="button" id="memoUseInMatcherBtn" class="action-btn secondary">${t(lang, "用 TA 的备忘去挑方案 →", "Match Gifts →")}</button>
          <button type="button" id="memoExportJsonBtn" class="action-btn secondary">${t(lang, "备份到本地", "Export Backup")}</button>
          <button type="button" id="memoImportJsonBtn" class="action-btn secondary">${t(lang, "导入备份", "Import Backup")}</button>
          <input id="memoImportFileInput" type="file" accept=".json,application/json" style="display:none;" />
          <button type="button" id="memoResetDemoBtn" class="action-btn secondary">${t(lang, "恢复示例", "Reset Demo")}</button>
        </div>
      </div>

      <div class="pill-bar">
        ${memoPeople
          .map(
            (p) =>
              `<button type="button" class="pill-btn ${p.id === person.id ? "active" : ""}" data-memo-person="${esc(p.id)}">${esc(p.name)}</button>`,
          )
          .join("")}
      </div>

      ${
        state.memoShowAddPerson
          ? `<div class="add-person-drawer">
              <div class="form-grid" style="grid-template-columns:1.2fr 1fr 1fr auto;align-items:end;">
                <div class="field">
                  <label for="newPersonName">${t(lang, "称呼", "Name")}</label>
                  <input id="newPersonName" type="text" placeholder="${t(lang, "比如：小陈（大学室友）", "e.g. Jamie (College Friend)")}" />
                </div>
                <div class="field">
                  <label for="newPersonRel">${t(lang, "关系", "Relationship")}</label>
                  <select id="newPersonRel">
                    ${(["partner", "friend", "parents", "mentor", "colleague"] as RelationshipType[])
                      .map((r) => `<option value="${r}">${esc(t(lang, WHO_LABELS[r].zh, WHO_LABELS[r].en))}</option>`)
                      .join("")}
                  </select>
                </div>
                <div class="field">
                  <label for="newPersonOcc">${t(lang, "下一个日子", "Next Occasion")}</label>
                  <input id="newPersonOcc" type="text" value="${t(lang, "生日", "Birthday")}" />
                </div>
                <button type="button" id="saveNewPersonBtn" class="action-btn">${t(lang, "保存新人", "Save")}</button>
              </div>
            </div>`
          : ""
      }
      ${state.memoStatusMsg ? `<div id="memoStatusBanner" class="callout ok" style="margin-top:8px;">${esc(state.memoStatusMsg)}</div>` : ""}
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${esc(person.name)} · ${t(lang, "常记档案", "Quick Facts")}</h3>
            <p class="card-subtitle">${esc(t(lang, WHO_LABELS[person.relationship].zh, WHO_LABELS[person.relationship].en))} · ${esc(person.occasionTitle)} (${person.daysLeft}${t(lang, "天后", "d left")})</p>
          </div>
          ${person.lacksNothing ? badge(t(lang, "其实不缺东西 · 重在陪伴", "Lacks nothing · prioritize time"), "purple") : ""}
        </div>

        <div class="form-grid" style="grid-template-columns:1fr 1fr;">
          <div class="field">
            <label for="memoSizeInput">${t(lang, "戴金/银、尺码或日常习惯", "Metal tone, size & habits")}</label>
            <input id="memoSizeInput" type="text" value="${esc(person.shoeOrSizeNote)}" />
          </div>
          <div class="field">
            <label for="memoLimitsInput">${t(lang, "讨厌的口味 / 过敏 / 雷区", "Dislikes, allergies & limits")}</label>
            <input id="memoLimitsInput" type="text" value="${esc(person.dislikesAndLimits)}" />
          </div>
        </div>

        <div style="margin-bottom:10px;">
          <div class="match-label">${t(lang, "已记录的共同经历（定制礼物时用得上）", "Shared memories (for personal keepsakes)")}</div>
          ${
            person.sharedMemories.length > 0
              ? `<ul class="criteria-list">${person.sharedMemories.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`
              : `<div style="font-size:12px;color:var(--muted);">${t(lang, "暂无共同私密经历记录（没必要硬送定制摆件）。", "No shared memories noted yet — stick to practical treats or a sincere thank-you card.")}</div>`
          }
          <div style="display:flex;gap:6px;margin-top:6px;">
            <input id="memoAddMemInput" class="mini-input" type="text" style="flex:1;" placeholder="${t(lang, "加一条真实共同经历（比如：2025 一起听过的演唱会票根）", "Add a real shared moment (e.g. concert stub from last summer)")}" />
            <button type="button" id="memoAddMemBtn" class="action-btn secondary">${t(lang, "记下", "Add")}</button>
          </div>
        </div>

        <div style="border-top:1px solid var(--border);padding-top:10px;">
          <div class="match-label">${t(lang, "随手记一条新偏好 / 想法", "Jot down a new note or gift idea")}</div>
          <div class="form-grid" style="grid-template-columns:1fr 1fr;">
            <div class="field">
              <label for="memoNoteKind">${t(lang, "把握程度", "How sure are you?")}</label>
              <select id="memoNoteKind">
                ${(["liked", "using", "mentioned", "avoid", "guess"] as MemoNote["kind"][])
                  .map(
                    (k) =>
                      `<option value="${k}" ${state.memoNoteKind === k ? "selected" : ""}>${esc(t(lang, MEMO_KIND_LABELS[k].zh, MEMO_KIND_LABELS[k].en))}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="field">
              <label for="memoNoteCat">${t(lang, "分类", "Category")}</label>
              <select id="memoNoteCat">
                ${MEMO_CATEGORY_OPTIONS.map(
                  (c) =>
                    `<option value="${c.id}" ${state.memoNoteCategory === c.id ? "selected" : ""}>${esc(t(lang, c.zh, c.en))}</option>`,
                ).join("")}
              </select>
            </div>
          </div>
          <div class="field" style="margin-bottom:6px;">
            <input id="memoNoteText" type="text" value="${esc(state.memoNoteText)}" placeholder="${t(lang, "比如：平时喝深烘拿铁、只戴细金饰、对百合花粉过敏…", "e.g. Drinks dark-roast lattes, wears fine gold, sensitive to lily pollen…")}" />
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <label class="checkbox-inline" style="margin:0;">
              <input id="memoNoteExact" type="checkbox" ${state.memoNoteExact ? "checked" : ""} />
              <span>${t(lang, "已当面确认过精确色号/尺码/型号", "Exact shade, size, or model confirmed")}</span>
            </label>
            <button type="button" id="memoAddNoteBtn" class="action-btn">${t(lang, "保存这条备忘", "Save Note")}</button>
          </div>
          ${
            sanityWarnings.length > 0
              ? sanityWarnings
                  .map(
                    (w) =>
                      `<div class="callout ${w.tone}" style="margin-top:6px;"><strong>${esc(w.title)}：</strong>${esc(w.message)}</div>`,
                  )
                  .join("")
              : ""
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${t(lang, "已记下的线索与避坑项", "Saved Notes & Things to Avoid")}</h3>
            <p class="card-subtitle">${t(lang, `共 ${person.notes.length} 条记录`, `${person.notes.length} saved notes`)}</p>
          </div>
        </div>
        <div style="margin-bottom:14px;">
          ${person.notes
            .map((n) => {
              const kMeta = MEMO_KIND_LABELS[n.kind];
              const catMeta = MEMO_CATEGORY_OPTIONS.find((c) => c.id === n.category);
              return `<div class="clue-item kind-${esc(n.kind)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap;">
                  <div class="pill-bar">
                    ${badge(t(lang, kMeta.zh, kMeta.en), kMeta.tone)}
                    ${catMeta ? badge(t(lang, catMeta.zh, catMeta.en), "slate") : ""}
                    ${n.exactConfirmed ? badge(t(lang, "规格已核实", "Spec confirmed"), "green") : ""}
                  </div>
                  <span style="font-size:11px;color:var(--muted);">${esc(n.date)}</span>
                </div>
                <div style="font-weight:500;">${esc(n.text)}</div>
              </div>`;
            })
            .join("")}
        </div>

        <div style="border-top:1px solid var(--border);padding-top:10px;">
          <div class="card-header" style="margin-bottom:6px;">
            <div>
              <h3 class="card-title">${t(lang, "历年送过什么 & 对方当时反应", "Past Gifts & How They Landed")}</h3>
              <p class="card-subtitle">${t(lang, "记下来防止明年买重，也能避开之前踩过的雷", "Prevents accidental repeats and reminds you what missed")}</p>
            </div>
          </div>
          <div style="margin-bottom:10px;">
            ${
              person.pastGifts.length > 0
                ? person.pastGifts
                    .map((pg) => {
                      const tone = pg.outcome === "loved" ? "green" : pg.outcome === "neutral" ? "slate" : "red";
                      const outLabel =
                        pg.outcome === "loved"
                          ? t(lang, "超喜欢", "Loved it")
                          : pg.outcome === "neutral"
                            ? t(lang, "还行", "Neutral")
                            : t(lang, "踩雷/闲置", "Missed");
                      return `<div class="past-gift-row">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <strong>${esc(pg.title)} <span style="font-weight:400;color:var(--muted);font-size:12px;">(${esc(pg.date)} · ${esc(pg.occasion)} · ${esc(pg.costLabel)})</span></strong>
                          ${badge(outLabel, tone)}
                        </div>
                        <div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(pg.reaction)}</div>
                      </div>`;
                    })
                    .join("")
                : `<div style="font-size:12px;color:var(--muted);">${t(lang, "还没有记过历史送礼记录。", "No past gifts logged yet.")}</div>`
            }
          </div>

          <div class="form-grid" style="grid-template-columns:1.2fr 0.8fr 0.8fr;">
            <div class="field">
              <label for="memoPastTitle">${t(lang, "补记一次送礼", "Log past gift")}</label>
              <input id="memoPastTitle" type="text" placeholder="${t(lang, "比如：手冲陶瓷壶", "e.g. Ceramic kettle")}" />
            </div>
            <div class="field">
              <label for="memoPastOutcome">${t(lang, "对方反应", "Outcome")}</label>
              <select id="memoPastOutcome">
                <option value="loved">${t(lang, "超喜欢", "Loved it")}</option>
                <option value="neutral">${t(lang, "还行", "Neutral")}</option>
                <option value="missed">${t(lang, "踩雷/闲置", "Missed")}</option>
              </select>
            </div>
            <div class="field">
              <label for="memoPastCost">${t(lang, "花费", "Cost")}</label>
              <input id="memoPastCost" type="text" placeholder="${t(lang, "¥280", "$45")}" />
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            <input id="memoPastReaction" class="mini-input" type="text" style="flex:1;" placeholder="${t(lang, "当时反应或下次改进建议", "Reaction or note for next time")}" />
            <button type="button" id="memoAddPastBtn" class="action-btn secondary">${t(lang, "记入历史", "Save History")}</button>
          </div>
        </div>
      </div>
    </section>
  `;
}
