function detectInitialLang(): Lang {
  const params = new URLSearchParams(window.location.search);
  const qLang = params.get("lang");
  if (qLang === "zh" || qLang === "en") return qLang;
  try {
    const saved = window.localStorage.getItem("gift-waymark-lang");
    if (saved === "zh" || saved === "en") return saved;
  } catch {
    // ignore
  }
  return "en";
}

function detectInitialTab(): TabId {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("tab") ?? "universe";
  if (raw === "context" || raw === "universe" || raw === "shortlist" || raw === "archive") return raw;
  if (raw === "catalog" || raw === "custom" || raw === "risk") return "universe";
  if (raw === "matcher" || raw === "planner") return "shortlist";
  if (raw === "memo" || raw === "clues" || raw === "retro") return "archive";
  return "universe";
}

function syncContextFromPerson(person: MemoPerson, ctx: ContextState): ContextState {
  return {
    ...ctx,
    personId: person.id,
    customName: "",
    relationship: person.relationship,
    scenario: person.scenario,
    occasion: person.occasionTitle,
    budgetTier: person.budgetTier,
    budgetCapRmb: person.budgetCapRmb,
    daysLeft: person.daysLeft,
    fitNeed: person.lacksNothing ? "experience" : person.sharedMemories.length > 0 ? "keepsake" : "practical",
    hasSharedMemory: person.sharedMemories.length > 0,
    metalPref: person.metalPref,
    preferences: [...person.preferences],
    hardLimits: [...person.hardLimits],
  };
}

function createInitialState(bundle: DemoBundle): WorkbenchState {
  const lang = detectInitialLang();
  const activeTab = detectInitialTab();
  const memoPeople = loadMemoPeople(lang);
  const firstPerson = memoPeople[0];

  const baseCtx: ContextState = syncContextFromPerson(firstPerson, {
    personId: firstPerson.id,
    customName: "",
    relationship: "partner",
    scenario: "anniversary",
    occasion: lang === "zh" ? "纪念日" : "Anniversary",
    budgetTier: "500_2000",
    budgetCapRmb: 1500,
    daysLeft: 12,
    fitNeed: "practical",
    hasSharedMemory: true,
    metalPref: "gold",
    preferences: [],
    hardLimits: [],
  });

  const initialState: WorkbenchState = {
    lang,
    activeTab,
    universeRows: bundle.universe_taxonomy.rows,
    universeCols: bundle.universe_taxonomy.cols,
    scenarios: bundle.scenarios,
    giftCatalog: bundle.gift_catalog,
    context: baseCtx,
    universeRow: "all",
    universeCol: "all",
    universeWho: "all",
    universeBudget: "all",
    universeTimelineOnly: false,
    universeScenarioOnly: false,
    universeRisk: "all",
    universeSearch: "",
    shortlistIds: [],
    shortlistCustomized: false,
    selectedFinalId: null,
    checklistDone: loadChecklistDone(),
    memoPeople,
    selectedMemoId: firstPerson.id,
    memoNoteKind: "liked",
    memoNoteCategory: "tea_coffee",
    memoNoteText: "",
    memoNoteExact: false,
    memoStatusMsg: null,
    memoShowAddPerson: false,
  };

  initialState.shortlistIds = computeDefaultShortlist(initialState);
  return initialState;
}

let appState: WorkbenchState;

function syncShortlistDefaultsIfUnlocked(): void {
  if (!appState.shortlistCustomized) {
    appState.shortlistIds = computeDefaultShortlist(appState);
  }
}

function syncUrlParams(): void {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", appState.activeTab);
  url.searchParams.set("lang", appState.lang);
  window.history.replaceState({}, "", url.toString());
  try {
    window.localStorage.setItem("gift-waymark-lang", appState.lang);
  } catch {
    // ignore
  }
}

function updateHeaderChrome(): void {
  const { lang, context, shortlistIds } = appState;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

  const titleEl = document.getElementById("headerTitleText");
  const subEl = document.getElementById("headerSubtitleText");
  const shortlistBtn = document.getElementById("headerShortlistPill");
  const appBtn = document.getElementById("appearanceBtn");
  const appPopTitle = document.getElementById("appearancePopTitle");
  const ctxRibbonLeft = document.getElementById("contextRibbonLeft");
  const ctxRibbonEdit = document.getElementById("contextRibbonEdit");

  if (titleEl) titleEl.textContent = t(lang, "送礼路标 · Gift Waymark", "Gift Waymark");
  if (subEl) {
    subEl.textContent = t(
      lang,
      "先看人划边界，再从 4×3 礼物宇宙挑出少而稳的方案",
      "Set boundaries first, then pick a thoughtful fit from one calm 4×3 gift universe",
    );
  }
  if (shortlistBtn) {
    shortlistBtn.textContent = t(lang, `对比台 · ${shortlistIds.length}`, `Shortlist · ${shortlistIds.length}`);
  }
  if (appBtn) appBtn.textContent = t(lang, "纸张主题", "Theme");
  if (appPopTitle) appPopTitle.textContent = t(lang, "视觉风格", "Paper Theme");

  const activeScenario = getContextScenarioMeta(appState);
  const displayName = getContextDisplayName(appState);
  if (ctxRibbonLeft) {
    ctxRibbonLeft.innerHTML =
      lang === "zh"
        ? `<strong>当前对象：</strong>${esc(displayName)} · <span>${esc(activeScenario.badge_zh)}</span> · <span>上限 ¥${context.budgetCapRmb}</span> · <span>剩 ${context.daysLeft} 天</span>`
        : `<strong>Active Context:</strong> ${esc(displayName)} · <span>${esc(activeScenario.badge_en)}</span> · <span>Cap ¥${context.budgetCapRmb}</span> · <span>${context.daysLeft}d left</span>`;
  }
  if (ctxRibbonEdit) {
    ctxRibbonEdit.textContent = t(lang, "修改边界", "Edit Context");
    ctxRibbonEdit.style.display = appState.activeTab === "context" ? "none" : "inline-flex";
  }

  const zhBtn = document.getElementById("langToggleZh");
  const enBtn = document.getElementById("langToggleEn");
  if (zhBtn && enBtn) {
    zhBtn.classList.toggle("active", lang === "zh");
    enBtn.classList.toggle("active", lang === "en");
  }

  const tabLabels: Record<TabId, string> = {
    context: t(lang, "01 · 划边界", "01 · Set Context"),
    universe: t(lang, "02 · 4×3 礼物宇宙", "02 · 4×3 Gift Universe"),
    shortlist: t(lang, `03 · 对比排雷台 (${shortlistIds.length})`, `03 · Shortlist Desk (${shortlistIds.length})`),
    archive: t(lang, "04 · 交付与档案", "04 · Delivery & Archive"),
  };

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    const id = btn.dataset.tab as TabId;
    if (tabLabels[id]) btn.textContent = tabLabels[id];
    const isActive = id === appState.activeTab;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
}

function renderApp(focusRestore?: { id: string; start: number | null; end: number | null }): void {
  updateHeaderChrome();
  const container = document.getElementById("tabContent");
  if (!container) return;

  if (appState.activeTab === "context") {
    container.innerHTML = renderContextTab(appState);
  } else if (appState.activeTab === "universe") {
    container.innerHTML = renderUniverseTab(appState);
  } else if (appState.activeTab === "shortlist") {
    container.innerHTML = renderShortlistTab(appState);
  } else {
    container.innerHTML = renderArchiveTab(appState);
  }

  bindDynamicHandlers();

  if (focusRestore) {
    const el = document.getElementById(focusRestore.id) as HTMLInputElement | null;
    if (el) {
      el.focus();
      if (focusRestore.start !== null && focusRestore.end !== null) {
        try {
          el.setSelectionRange(focusRestore.start, focusRestore.end);
        } catch {
          // ignore
        }
      }
    }
  }
}

function toggleArrayItem(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

function goToTab(tab: TabId): void {
  appState.activeTab = tab;
  syncUrlParams();
  renderApp();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindDynamicHandlers(): void {
  // Generic tab jump buttons
  document.querySelectorAll<HTMLElement>("[data-go-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      goToTab(btn.dataset.goTab as TabId);
    });
  });

  // --- Step 1: Set Context ---
  const personSelect = document.getElementById("ctxPersonSelect") as HTMLSelectElement | null;
  if (personSelect) {
    personSelect.addEventListener("change", () => {
      const val = personSelect.value;
      if (val === "custom") {
        appState.context.personId = "custom";
      } else {
        const found = appState.memoPeople.find((p) => p.id === val);
        if (found) {
          appState.context = syncContextFromPerson(found, appState.context);
          appState.selectedMemoId = found.id;
        }
      }
      appState.shortlistCustomized = false;
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  }

  const customNameInput = document.getElementById("ctxCustomName") as HTMLInputElement | null;
  if (customNameInput) {
    customNameInput.addEventListener("input", () => {
      const start = customNameInput.selectionStart;
      const end = customNameInput.selectionEnd;
      appState.context.customName = customNameInput.value;
      renderApp({ id: "ctxCustomName", start, end });
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-rel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.context.relationship = btn.dataset.ctxRel as RelationshipType;
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  const occInput = document.getElementById("ctxOccasionInput") as HTMLInputElement | null;
  if (occInput) {
    occInput.addEventListener("input", () => {
      const start = occInput.selectionStart;
      const end = occInput.selectionEnd;
      appState.context.occasion = occInput.value;
      renderApp({ id: "ctxOccasionInput", start, end });
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-occ]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.context.occasion = btn.dataset.ctxOcc!;
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-scenario]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const scId = btn.dataset.ctxScenario as ScenarioId;
      appState.context.scenario = scId;
      const scMeta = appState.scenarios.find((s) => s.id === scId);
      if (scId === "48h_emergency") {
        appState.context.daysLeft = 2;
      } else if (scId === "early_ambiguous") {
        appState.context.hasSharedMemory = false;
        appState.context.daysLeft = Math.min(appState.context.daysLeft, 7);
      } else if (scId === "partner_parents") {
        appState.context.relationship = "parents";
        if (scMeta) appState.context.daysLeft = Math.max(appState.context.daysLeft, scMeta.default_days);
      } else if (scId === "workplace_milestone") {
        if (!appState.context.hardLimits.includes("workplace_cap") && (appState.context.relationship === "mentor" || appState.context.relationship === "colleague")) {
          appState.context.hardLimits = [...appState.context.hardLimits, "workplace_cap"];
        }
      }
      appState.shortlistCustomized = false;
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tier = btn.dataset.ctxBudget as BudgetTier;
      appState.context.budgetTier = tier;
      appState.context.budgetCapRmb = BUDGET_LABELS[tier].capRmb;
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  const capInput = document.getElementById("ctxCapInput") as HTMLInputElement | null;
  if (capInput) {
    capInput.addEventListener("change", () => {
      const val = Math.max(20, Math.min(20000, Number(capInput.value || 200)));
      appState.context.budgetCapRmb = val;
      appState.context.budgetTier = val <= 200 ? "under_200" : val <= 500 ? "200_500" : val <= 2000 ? "500_2000" : "2000_plus";
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-cap]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.dataset.ctxCap!);
      appState.context.budgetCapRmb = val;
      appState.context.budgetTier = val <= 200 ? "under_200" : val <= 500 ? "200_500" : val <= 2000 ? "500_2000" : "2000_plus";
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  const daysInput = document.getElementById("ctxDaysInput") as HTMLInputElement | null;
  if (daysInput) {
    daysInput.addEventListener("change", () => {
      appState.context.daysLeft = Math.max(0, Math.min(90, Number(daysInput.value || 0)));
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-days]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.context.daysLeft = Number(btn.dataset.ctxDays!);
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-metal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.context.metalPref = btn.dataset.ctxMetal as MetalPref;
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  const memChk = document.getElementById("ctxSharedMemCheck") as HTMLInputElement | null;
  if (memChk) {
    memChk.addEventListener("change", () => {
      appState.context.hasSharedMemory = memChk.checked;
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-pref]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.context.preferences = toggleArrayItem(appState.context.preferences, btn.dataset.ctxPref!);
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-ctx-limit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.context.hardLimits = toggleArrayItem(appState.context.hardLimits, btn.dataset.ctxLimit!);
      syncShortlistDefaultsIfUnlocked();
      renderApp();
    });
  });

  // --- Step 2: 4x3 Gift Universe ---
  document.querySelectorAll<HTMLButtonElement>("[data-uni-row]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.dataset.uniRow as WorkbenchState["universeRow"];
      appState.universeRow = row;
      appState.universeCol = "all";
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-uni-col]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const colId = btn.dataset.uniCol as UniverseColId;
      if (appState.universeCol === colId) {
        appState.universeCol = "all";
        appState.universeRow = "all";
      } else {
        const colMeta = appState.universeCols.find((c) => c.id === colId);
        appState.universeCol = colId;
        appState.universeRow = colMeta ? colMeta.row : "all";
      }
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-uni-who]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.universeWho = btn.dataset.uniWho as UniverseWhoFilter;
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-uni-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.universeBudget = btn.dataset.uniBudget as WorkbenchState["universeBudget"];
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-uni-risk]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.universeRisk = btn.dataset.uniRisk as WorkbenchState["universeRisk"];
      renderApp();
    });
  });

  const uniTimelineBtn = document.getElementById("uniTimelineToggle");
  if (uniTimelineBtn) {
    uniTimelineBtn.addEventListener("click", () => {
      appState.universeTimelineOnly = !appState.universeTimelineOnly;
      renderApp();
    });
  }

  const uniScenarioBtn = document.getElementById("uniScenarioToggle");
  if (uniScenarioBtn) {
    uniScenarioBtn.addEventListener("click", () => {
      appState.universeScenarioOnly = !appState.universeScenarioOnly;
      renderApp();
    });
  }

  const uniSearch = document.getElementById("universeSearchInput") as HTMLInputElement | null;
  if (uniSearch) {
    uniSearch.addEventListener("input", () => {
      const start = uniSearch.selectionStart;
      const end = uniSearch.selectionEnd;
      appState.universeSearch = uniSearch.value;
      renderApp({ id: "universeSearchInput", start, end });
    });
  }

  const uniReset = document.getElementById("universeResetBtn");
  if (uniReset) {
    uniReset.addEventListener("click", () => {
      appState.universeRow = "all";
      appState.universeCol = "all";
      appState.universeWho = "all";
      appState.universeBudget = "all";
      appState.universeTimelineOnly = false;
      appState.universeScenarioOnly = false;
      appState.universeRisk = "all";
      appState.universeSearch = "";
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-toggle-shortlist]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.toggleShortlist!;
      appState.shortlistIds = toggleArrayItem(appState.shortlistIds, id);
      appState.shortlistCustomized = true;
      renderApp();
    });
  });

  // --- Step 3: Shortlist & De-Risk Desk ---
  const defaultsBtn = document.getElementById("shortlistDefaultsBtn");
  if (defaultsBtn) {
    defaultsBtn.addEventListener("click", () => {
      appState.shortlistCustomized = false;
      appState.shortlistIds = computeDefaultShortlist(appState);
      renderApp();
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-remove-shortlist]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.removeShortlist!;
      appState.shortlistIds = appState.shortlistIds.filter((x) => x !== id);
      appState.shortlistCustomized = true;
      if (appState.selectedFinalId === id) appState.selectedFinalId = null;
      renderApp();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-select-final]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.selectedFinalId = btn.dataset.selectFinal!;
      goToTab("archive");
    });
  });

  document.querySelectorAll<HTMLButtonElement>(".copy-text-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.copyTarget ?? "");
      if (target && navigator.clipboard) {
        void navigator.clipboard.writeText(target.textContent ?? "");
        const prev = btn.textContent;
        btn.textContent = t(appState.lang, "已复制！", "Copied!");
        setTimeout(() => {
          btn.textContent = prev;
        }, 1100);
      }
    });
  });

  // --- Step 4: Delivery Checklist & People Archive ---
  document.querySelectorAll<HTMLInputElement>(".delivery-chk-input").forEach((chk) => {
    chk.addEventListener("change", () => {
      const id = chk.dataset.chkId!;
      appState.checklistDone[id] = chk.checked;
      saveChecklistDone(appState.checklistDone);
      renderApp();
    });
  });

  const chkResetBtn = document.getElementById("checklistResetBtn");
  if (chkResetBtn) {
    chkResetBtn.addEventListener("click", () => {
      appState.checklistDone = {};
      saveChecklistDone(appState.checklistDone);
      renderApp();
    });
  }

  const logShortlistBtn = document.getElementById("logShortlistToArchiveBtn");
  if (logShortlistBtn) {
    logShortlistBtn.addEventListener("click", () => {
      const ideaId = logShortlistBtn.dataset.logIdea!;
      const idea = appState.giftCatalog.find((g) => g.id === ideaId);
      const activePerson = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
      if (idea && activePerson) {
        activePerson.pastGifts.unshift({
          id: `pg_${Date.now()}`,
          date: "2026-12-16",
          occasion: appState.context.occasion || activePerson.occasionTitle,
          title: ideaTitle(appState.lang, idea),
          category: idea.col,
          costLabel: ideaBudget(appState.lang, idea),
          outcome: "loved",
          reaction: t(appState.lang, "已从对比台定稿记入人情档案", "Logged from Shortlist Desk"),
        });
        saveMemoPeople(appState.memoPeople);
        appState.memoStatusMsg = t(
          appState.lang,
          `已将「${ideaTitle(appState.lang, idea)}」记入 ${activePerson.name} 的已送档案，明年会自动防重。`,
          `Logged "${ideaTitle(appState.lang, idea)}" to ${activePerson.name}'s archive for repeat protection.`,
        );
        renderApp();
      }
    });
  }

  document.querySelectorAll<HTMLButtonElement>("[data-memo-person]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.selectedMemoId = btn.dataset.memoPerson!;
      appState.memoStatusMsg = null;
      renderApp();
    });
  });

  const addPersonToggle = document.getElementById("memoAddPersonToggleBtn");
  if (addPersonToggle) {
    addPersonToggle.addEventListener("click", () => {
      appState.memoShowAddPerson = !appState.memoShowAddPerson;
      renderApp();
    });
  }

  const saveNewPersonBtn = document.getElementById("saveNewPersonBtn");
  if (saveNewPersonBtn) {
    saveNewPersonBtn.addEventListener("click", () => {
      const nameEl = document.getElementById("newPersonName") as HTMLInputElement | null;
      const relEl = document.getElementById("newPersonRel") as HTMLSelectElement | null;
      const occEl = document.getElementById("newPersonOcc") as HTMLInputElement | null;
      const name = nameEl?.value.trim() ?? "";
      if (!name) return;
      const rel = (relEl?.value ?? "friend") as RelationshipType;
      const newPerson: MemoPerson = {
        id: `mp_${Date.now()}`,
        name,
        relationship: rel,
        occasionTitle: occEl?.value.trim() || t(appState.lang, "生日", "Birthday"),
        scenario: rel === "mentor" ? "thank_you" : rel === "colleague" ? "workplace_milestone" : rel === "parents" ? "partner_parents" : "birthday",
        daysLeft: 14,
        budgetTier: "200_500",
        budgetCapRmb: 500,
        lacksNothing: false,
        metalPref: "unknown",
        shoeOrSizeNote: "",
        dislikesAndLimits: "",
        sharedMemories: [],
        preferences: [],
        hardLimits: [],
        notes: [],
        pastGifts: [],
      };
      appState.memoPeople.push(newPerson);
      appState.selectedMemoId = newPerson.id;
      appState.memoShowAddPerson = false;
      appState.memoStatusMsg = t(appState.lang, `已添加 ${name} 到本地人情档案。`, `Added ${name} to your local archive.`);
      saveMemoPeople(appState.memoPeople);
      renderApp();
    });
  }

  const useInContextBtn = document.getElementById("memoUseInContextBtn");
  if (useInContextBtn) {
    useInContextBtn.addEventListener("click", () => {
      const person = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
      if (person) {
        appState.context = syncContextFromPerson(person, appState.context);
        appState.shortlistCustomized = false;
        syncShortlistDefaultsIfUnlocked();
        goToTab("context");
      }
    });
  }

  const exportJsonBtn = document.getElementById("memoExportJsonBtn");
  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(appState.memoPeople, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gift-waymark-archive.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      appState.memoStatusMsg = t(appState.lang, "已导出 gift-waymark-archive.json 备份文件。", "Exported gift-waymark-archive.json.");
      renderApp();
    });
  }

  const resetDemoBtn = document.getElementById("memoResetDemoBtn");
  if (resetDemoBtn) {
    resetDemoBtn.addEventListener("click", () => {
      try {
        window.localStorage.removeItem(MEMO_STORAGE_KEY);
      } catch {
        // ignore
      }
      appState.memoPeople = buildDefaultMemoPeople(appState.lang);
      appState.selectedMemoId = appState.memoPeople[0].id;
      appState.memoStatusMsg = t(appState.lang, "已恢复 5 位示例亲友档案。", "Restored the 5 demo profiles.");
      renderApp();
    });
  }

  const sizeInput = document.getElementById("memoSizeInput") as HTMLInputElement | null;
  const limitsInput = document.getElementById("memoLimitsInput") as HTMLInputElement | null;
  const activePerson = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
  if (sizeInput && activePerson) {
    sizeInput.addEventListener("change", () => {
      activePerson.shoeOrSizeNote = sizeInput.value;
      saveMemoPeople(appState.memoPeople);
    });
  }
  if (limitsInput && activePerson) {
    limitsInput.addEventListener("change", () => {
      activePerson.dislikesAndLimits = limitsInput.value;
      saveMemoPeople(appState.memoPeople);
    });
  }

  const addMemBtn = document.getElementById("memoAddMemBtn");
  if (addMemBtn && activePerson) {
    addMemBtn.addEventListener("click", () => {
      const el = document.getElementById("memoAddMemInput") as HTMLInputElement | null;
      const val = el?.value.trim() ?? "";
      if (!val) return;
      activePerson.sharedMemories.push(val);
      saveMemoPeople(appState.memoPeople);
      appState.memoStatusMsg = t(appState.lang, "已记下这条共同经历，载入 Step 1 后即可解锁对应定制方案。", "Saved shared memory for custom keepsakes.");
      renderApp();
    });
  }

  const kindSel = document.getElementById("memoNoteKind") as HTMLSelectElement | null;
  const catSel = document.getElementById("memoNoteCat") as HTMLSelectElement | null;
  const noteTxt = document.getElementById("memoNoteText") as HTMLInputElement | null;
  const noteExact = document.getElementById("memoNoteExact") as HTMLInputElement | null;
  if (kindSel) {
    kindSel.addEventListener("change", () => {
      appState.memoNoteKind = kindSel.value as MemoNote["kind"];
      renderApp();
    });
  }
  if (catSel) {
    catSel.addEventListener("change", () => {
      appState.memoNoteCategory = catSel.value;
      renderApp();
    });
  }
  if (noteExact) {
    noteExact.addEventListener("change", () => {
      appState.memoNoteExact = noteExact.checked;
      renderApp();
    });
  }
  if (noteTxt) {
    noteTxt.addEventListener("input", () => {
      const start = noteTxt.selectionStart;
      const end = noteTxt.selectionEnd;
      appState.memoNoteText = noteTxt.value;
      renderApp({ id: "memoNoteText", start, end });
    });
  }

  const addNoteBtn = document.getElementById("memoAddNoteBtn");
  if (addNoteBtn && activePerson) {
    addNoteBtn.addEventListener("click", () => {
      const text = appState.memoNoteText.trim();
      if (!text) return;
      activePerson.notes.unshift({
        id: `n_${Date.now()}`,
        kind: appState.memoNoteKind,
        category: appState.memoNoteCategory,
        text,
        exactConfirmed: appState.memoNoteExact,
        date: "2026-12-16",
      });
      appState.memoNoteText = "";
      appState.memoStatusMsg = t(appState.lang, "已保存到本地人情档案。", "Saved to local archive.");
      saveMemoPeople(appState.memoPeople);
      renderApp();
    });
  }

  const addPastBtn = document.getElementById("memoAddPastBtn");
  if (addPastBtn && activePerson) {
    addPastBtn.addEventListener("click", () => {
      const titleEl = document.getElementById("memoPastTitle") as HTMLInputElement | null;
      const outEl = document.getElementById("memoPastOutcome") as HTMLSelectElement | null;
      const costEl = document.getElementById("memoPastCost") as HTMLInputElement | null;
      const reactEl = document.getElementById("memoPastReaction") as HTMLInputElement | null;
      const title = titleEl?.value.trim() ?? "";
      if (!title) return;
      activePerson.pastGifts.unshift({
        id: `pg_${Date.now()}`,
        date: "2026-12-16",
        occasion: activePerson.occasionTitle,
        title,
        category: "other",
        costLabel: costEl?.value.trim() || "—",
        outcome: (outEl?.value ?? "loved") as MemoPastGift["outcome"],
        reaction: reactEl?.value.trim() || t(appState.lang, "已记入历史", "Logged"),
      });
      saveMemoPeople(appState.memoPeople);
      appState.memoStatusMsg = t(appState.lang, "已记录此次送礼反馈，下次会自动防重提醒。", "Saved past gift feedback for repeat protection.");
      renderApp();
    });
  }
}

function switchLanguage(nextLang: Lang): void {
  if (appState.lang === nextLang) return;
  appState.lang = nextLang;
  try {
    if (!window.localStorage.getItem(MEMO_STORAGE_KEY)) {
      appState.memoPeople = buildDefaultMemoPeople(nextLang);
      const current = appState.memoPeople.find((p) => p.id === appState.selectedMemoId) ?? appState.memoPeople[0];
      appState.selectedMemoId = current.id;
      appState.context = syncContextFromPerson(current, appState.context);
      syncShortlistDefaultsIfUnlocked();
    }
  } catch {
    // ignore
  }
  syncUrlParams();
  renderApp();
}

document.addEventListener("DOMContentLoaded", () => {
  appState = createInitialState(window.__GIFT_WAYMARK_BUNDLE__);
  syncUrlParams();

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      goToTab(btn.dataset.tab as TabId);
    });
  });

  const shortlistPill = document.getElementById("headerShortlistPill");
  if (shortlistPill) {
    shortlistPill.addEventListener("click", () => goToTab("shortlist"));
  }
  const ctxRibbonEdit = document.getElementById("contextRibbonEdit");
  if (ctxRibbonEdit) {
    ctxRibbonEdit.addEventListener("click", () => goToTab("context"));
  }

  const zhBtn = document.getElementById("langToggleZh");
  const enBtn = document.getElementById("langToggleEn");
  if (zhBtn) zhBtn.addEventListener("click", () => switchLanguage("zh"));
  if (enBtn) enBtn.addEventListener("click", () => switchLanguage("en"));

  const appearanceBtn = document.getElementById("appearanceBtn");
  const appearancePopover = document.getElementById("appearancePopover");
  const themeSelect = document.getElementById("themeSelect") as HTMLSelectElement | null;
  if (appearanceBtn && appearancePopover && themeSelect) {
    appearanceBtn.addEventListener("click", () => {
      const open = appearancePopover.classList.toggle("open");
      appearanceBtn.setAttribute("aria-expanded", String(open));
    });
    themeSelect.addEventListener("change", () => {
      if (themeSelect.value === "classic") {
        document.documentElement.removeAttribute("data-theme");
      } else {
        document.documentElement.setAttribute("data-theme", themeSelect.value);
      }
      appearancePopover.classList.remove("open");
    });
  }

  renderApp();
});
