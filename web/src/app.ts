const LANG_STORAGE_KEY = "gift_waymark_lang_v3";
const THEME_STORAGE_KEY = "gift_waymark_theme_v3";
const THEME_ORDER: ThemeId[] = ["warm-editorial", "clean-light", "night-paper"];

function detectInitialLang(): Lang {
  const params = new URLSearchParams(window.location.search);
  const qLang = params.get("lang");
  if (qLang === "zh" || qLang === "en") return qLang;
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "zh" || saved === "en") return saved;
  } catch {
    // ignore
  }
  return (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en";
}

function detectInitialTheme(): ThemeId {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "warm-editorial" || saved === "clean-light" || saved === "night-paper") {
      return saved;
    }
  } catch {
    // ignore
  }
  return "warm-editorial";
}

function applyTheme(theme: ThemeId): void {
  if (theme === "warm-editorial") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", theme);
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}

function detectInitialTab(): TabId {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("tab");
  if (!raw) return "matcher";
  if (raw === "catalog" || raw === "matcher" || raw === "custom" || raw === "memo") return raw;
  if (raw === "planner") return "matcher";
  if (raw === "clues" || raw === "retro") return "memo";
  if (raw === "risk") return "catalog";
  return "matcher";
}

function syncMatcherFromPerson(person: MemoPerson, matcher: MatcherInputState): MatcherInputState {
  return {
    ...matcher,
    personId: person.id,
    customName: "",
    relationship: person.relationship,
    occasion: person.occasionTitle,
    budgetTier: person.budgetTier,
    daysLeft: person.daysLeft,
    fitNeed: person.lacksNothing ? "experience" : person.sharedMemories.length > 0 ? "keepsake" : "practical",
    hasSharedMemory: person.sharedMemories.length > 0,
    preferences: [...person.preferences],
    hardLimits: [...person.hardLimits],
  };
}

function createInitialState(bundle: DemoBundle): WorkbenchState {
  const lang = detectInitialLang();
  const theme = detectInitialTheme();
  const activeTab = detectInitialTab();
  const memoPeople = loadMemoPeople(lang);
  const firstPerson = memoPeople[0];

  const baseMatcher: MatcherInputState = syncMatcherFromPerson(firstPerson, {
    personId: firstPerson.id,
    customName: "",
    relationship: "partner",
    occasion: lang === "zh" ? "生日" : "Birthday",
    budgetTier: "200_500",
    daysLeft: 12,
    fitNeed: "practical",
    hasSharedMemory: true,
    preferences: [],
    hardLimits: [],
  });

  const state: WorkbenchState = {
    lang,
    theme,
    activeTab,
    giftCatalog: bundle.gift_catalog,
    customFormats: bundle.custom_formats,
    catalogWho: "all",
    catalogBudget: "all",
    catalogType: "all",
    catalogSafety: "all",
    catalogSearch: "",
    matcher: baseMatcher,
    customDaysLeft: 7,
    customMaxBudgetRmb: 500,
    customEffort: "all",
    customMaterial: "all",
    memoPeople,
    selectedMemoId: firstPerson.id,
    memoNoteKind: "liked",
    memoNoteCategory: "tea_coffee",
    memoNoteText: "",
    memoNoteExact: false,
    memoStatusMsg: null,
    memoShowAddPerson: false,
  };

  applyPlanHashIfPresent(state);
  return state;
}

let appState: WorkbenchState;

function syncUrlParams(): void {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", appState.activeTab);
  url.searchParams.set("lang", appState.lang);
  window.history.replaceState({}, "", url.toString());
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, appState.lang);
  } catch {
    // ignore
  }
}

function updateHeaderChrome(): void {
  const { lang, theme } = appState;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  applyTheme(theme);

  const titleEl = document.getElementById("headerTitleText");
  const subEl = document.getElementById("headerSubtitleText");
  const langBtn = document.getElementById("langToggleBtn");
  const themeBtn = document.getElementById("themeCycleBtn");
  const quizBtn = document.getElementById("openQuizBtn");
  const hintBtnText = document.getElementById("openHintCardBtnText");
  const footerNote = document.getElementById("footerCraftNote");

  if (titleEl) {
    titleEl.innerHTML =
      lang === "zh"
        ? '送礼不踩雷<span class="brand-suffix"> · 送礼路标</span>'
        : "Gift Waymark";
  }
  if (subEl) {
    subEl.textContent = t(
      lang,
      "先看人再挑礼 · 30 秒出方案 · 悄悄问 TA 不破梗 · 手写礼卡一键出图",
      "Person-first gifting · 30s matcher, no-spoiler hint cards & custom lead-time guide",
    );
  }
  if (langBtn) langBtn.textContent = lang === "zh" ? "中/EN" : "EN/中";
  if (themeBtn) {
    const icon = theme === "night-paper" ? "🌙" : theme === "clean-light" ? "☀️" : "📜";
    themeBtn.innerHTML = `<span class="theme-icon">${icon}</span><span class="theme-label"> ${esc(t(lang, THEME_LABELS[theme].zh, THEME_LABELS[theme].en))}</span>`;
  }
  if (quizBtn) quizBtn.textContent = t(lang, "🎯 防踩雷小测", "🎯 Gifting Quiz");
  if (hintBtnText) hintBtnText.textContent = t(lang, "悄悄问 TA", "Hint Card");
  if (footerNote) {
    footerNote.textContent = t(
      lang,
      "100% 本地运行 · 无广告不卖货 · 零追踪 · 开源单文件",
      "100% local · Zero ads or affiliate links · Zero-CDN single file · MCP ready",
    );
  }

  const tabLabels: Record<TabId, string> = {
    matcher: t(lang, "✨ 30秒挑礼", "✨ 30s Matcher"),
    catalog: t(lang, "🎁 灵感库", "🎁 44 Ideas"),
    custom: t(lang, "🛠️ 定制工期", "🛠️ Custom Guide"),
    memo: t(lang, "📒 备忘本", "📒 Memo"),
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
  if (renderHashOverlayIfNeeded(appState)) {
    return;
  }

  const container = document.getElementById("tabContent");
  if (!container) return;

  if (appState.activeTab === "catalog") {
    container.innerHTML = renderCatalogTab(appState);
  } else if (appState.activeTab === "matcher") {
    container.innerHTML = renderMatcherTab(appState);
  } else if (appState.activeTab === "custom") {
    container.innerHTML = renderCustomTab(appState);
  } else {
    container.innerHTML = renderMemoTab(appState);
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
          // ignore input types that don't support setSelectionRange
        }
      }
    }
  }
}

function toggleArrayItem(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

function bindDynamicHandlers(): void {
  // --- Catalog Tab ---
  document.querySelectorAll<HTMLButtonElement>("[data-cat-who]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.catalogWho = btn.dataset.catWho as WorkbenchState["catalogWho"];
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-cat-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.catalogBudget = btn.dataset.catBudget as WorkbenchState["catalogBudget"];
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-cat-type]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.catalogType = btn.dataset.catType as GiftTypeFilter;
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-cat-safety]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.catalogSafety = btn.dataset.catSafety as SafetyFilter;
      renderApp();
    });
  });
  const catSearch = document.getElementById("catalogSearchInput") as HTMLInputElement | null;
  if (catSearch) {
    catSearch.addEventListener("input", () => {
      const start = catSearch.selectionStart;
      const end = catSearch.selectionEnd;
      appState.catalogSearch = catSearch.value;
      renderApp({ id: "catalogSearchInput", start, end });
    });
  }
  const catReset = document.getElementById("catalogResetBtn");
  if (catReset) {
    catReset.addEventListener("click", () => {
      appState.catalogWho = "all";
      appState.catalogBudget = "all";
      appState.catalogType = "all";
      appState.catalogSafety = "all";
      appState.catalogSearch = "";
      renderApp();
    });
  }
  document.querySelectorAll<HTMLButtonElement>("[data-catalog-to-matcher]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idea = appState.giftCatalog.find((x) => x.id === btn.dataset.catalogToMatcher);
      if (idea) {
        appState.matcher.relationship = idea.who[0] ?? "friend";
        appState.matcher.budgetTier = idea.budget_tier;
        appState.matcher.fitNeed =
          idea.gift_type === "experience" ? "experience" : idea.gift_type === "custom" ? "keepsake" : "practical";
        appState.activeTab = "matcher";
        syncUrlParams();
        renderApp();
      }
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-catalog-gift-card]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idea = appState.giftCatalog.find((x) => x.id === btn.dataset.catalogGiftCard);
      if (idea) {
        const msg = appState.lang === "zh" ? idea.card_snippet_zh : idea.card_snippet_en;
        openShareCardModal(appState.lang, "gift-card", `gift-waymark-${idea.id}.png`, {
          occasion: t(appState.lang, "一点心意", "A Little Note"),
          recipientName: t(appState.lang, "特别的你", "You"),
          message: msg,
          giftTitle: ideaTitle(appState.lang, idea),
          dateStr: todayIsoDate(),
        });
      }
    });
  });

  // --- Quick Gift Matcher Tab ---
  const personSelect = document.getElementById("matcherPersonSelect") as HTMLSelectElement | null;
  if (personSelect) {
    personSelect.addEventListener("change", () => {
      const val = personSelect.value;
      if (val === "custom") {
        appState.matcher.personId = "custom";
      } else {
        const found = appState.memoPeople.find((p) => p.id === val);
        if (found) appState.matcher = syncMatcherFromPerson(found, appState.matcher);
      }
      renderApp();
    });
  }
  const customNameInput = document.getElementById("matcherCustomName") as HTMLInputElement | null;
  if (customNameInput) {
    customNameInput.addEventListener("input", () => {
      const start = customNameInput.selectionStart;
      const end = customNameInput.selectionEnd;
      appState.matcher.customName = customNameInput.value;
      renderApp({ id: "matcherCustomName", start, end });
    });
  }
  document.querySelectorAll<HTMLButtonElement>("[data-match-rel]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.relationship = btn.dataset.matchRel as RelationshipType;
      renderApp();
    });
  });
  const occInput = document.getElementById("matcherOccasionInput") as HTMLInputElement | null;
  if (occInput) {
    occInput.addEventListener("input", () => {
      const start = occInput.selectionStart;
      const end = occInput.selectionEnd;
      appState.matcher.occasion = occInput.value;
      renderApp({ id: "matcherOccasionInput", start, end });
    });
  }
  document.querySelectorAll<HTMLButtonElement>("[data-match-occ]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.occasion = btn.dataset.matchOcc!;
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-match-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.budgetTier = btn.dataset.matchBudget as BudgetTier;
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-match-days]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.daysLeft = Number(btn.dataset.matchDays!);
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-match-fit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.fitNeed = btn.dataset.matchFit as FitNeed;
      renderApp();
    });
  });
  const memChk = document.getElementById("matcherSharedMemCheck") as HTMLInputElement | null;
  if (memChk) {
    memChk.addEventListener("change", () => {
      appState.matcher.hasSharedMemory = memChk.checked;
      renderApp();
    });
  }
  document.querySelectorAll<HTMLButtonElement>("[data-match-pref]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.preferences = toggleArrayItem(appState.matcher.preferences, btn.dataset.matchPref!);
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-match-limit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.matcher.hardLimits = toggleArrayItem(appState.matcher.hardLimits, btn.dataset.matchLimit!);
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>(".copy-match-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.copyTarget ?? "");
      if (target) {
        void copyTextSafe(target.textContent ?? "").then((ok) => {
          if (ok) flashButtonLabel(btn, t(appState.lang, "已复制！", "Copied!"));
        });
      }
    });
  });
  document.getElementById("sharePlanLinkBtn")?.addEventListener("click", (e) => {
    const url = buildPlanHashUrl(appState);
    void copyTextSafe(url).then((ok) => {
      if (ok) flashButtonLabel(e.currentTarget as HTMLElement, t(appState.lang, "✅ 已复制链接", "✅ Link Copied"));
    });
  });
  document.getElementById("matcherOpenQuizBtn")?.addEventListener("click", () => {
    openGiftQuizModal(appState.lang);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-gift-card-track]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const track = btn.dataset.giftCardTrack;
      const result = runQuickMatcher(appState);
      const card = result.cards.find((c) => c.track === track);
      if (!card) return;
      const personObj = appState.memoPeople.find((p) => p.id === appState.matcher.personId);
      const displayName =
        appState.matcher.personId === "custom"
          ? appState.matcher.customName.trim() || t(appState.lang, "特别的你", "You")
          : (personObj?.name.split("（")[0].split(" (")[0] ?? t(appState.lang, "特别的你", "You"));

      openShareCardModal(appState.lang, "gift-card", `gift-waymark-${card.track}-card.png`, {
        occasion: appState.matcher.occasion || t(appState.lang, "一点心意", "A Little Note"),
        recipientName: displayName,
        message: card.cardDraft,
        giftTitle: ideaTitle(appState.lang, card.idea),
        dateStr: todayIsoDate(),
      });
    });
  });

  // --- Custom Cost & Effort Matrix Tab ---
  const customDays = document.getElementById("customDaysInput") as HTMLInputElement | null;
  if (customDays) {
    customDays.addEventListener("change", () => {
      appState.customDaysLeft = Math.max(0, Math.min(60, Number(customDays.value || 0)));
      renderApp();
    });
  }
  document.querySelectorAll<HTMLButtonElement>("[data-custom-days]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.customDaysLeft = Number(btn.dataset.customDays!);
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-custom-budget]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.customMaxBudgetRmb = Number(btn.dataset.customBudget!);
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-custom-effort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.customEffort = btn.dataset.customEffort as EffortTier;
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-custom-material]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.customMaterial = btn.dataset.customMaterial as WorkbenchState["customMaterial"];
      renderApp();
    });
  });
  document.getElementById("exportCustomMatrixCardBtn")?.addEventListener("click", () => {
    openShareCardModal(
      appState.lang,
      "custom-guide",
      "gift-waymark-custom-lead-time-guide.png",
      appState.customFormats,
    );
  });

  // --- People & Gift Memo Tab ---
  document.querySelectorAll<HTMLButtonElement>("[data-memo-person]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.selectedMemoId = btn.dataset.memoPerson!;
      appState.memoStatusMsg = null;
      renderApp();
    });
  });

  document.getElementById("memoAddPersonToggleBtn")?.addEventListener("click", () => {
    appState.memoShowAddPerson = !appState.memoShowAddPerson;
    renderApp();
  });

  document.getElementById("saveNewPersonBtn")?.addEventListener("click", () => {
    const nameEl = document.getElementById("newPersonName") as HTMLInputElement | null;
    const relEl = document.getElementById("newPersonRel") as HTMLSelectElement | null;
    const occEl = document.getElementById("newPersonOcc") as HTMLInputElement | null;
    const name = nameEl?.value.trim() ?? "";
    if (!name) return;
    const newPerson: MemoPerson = {
      id: `mp_${Date.now()}`,
      name,
      relationship: (relEl?.value ?? "friend") as RelationshipType,
      occasionTitle: occEl?.value.trim() || t(appState.lang, "生日", "Birthday"),
      daysLeft: 14,
      budgetTier: "200_500",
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
    appState.memoStatusMsg = t(appState.lang, `已添加 ${name} 到本地备忘本。`, `Added ${name} to your local memo.`);
    markMemoCustomized(true);
    saveMemoPeople(appState.memoPeople);
    renderApp();
  });

  document.getElementById("memoProfileCardBtn")?.addEventListener("click", () => {
    const person = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
    if (!person) return;
    const prof: SharedProfilePayload = {
      v: 1,
      name: person.name.split("（")[0].split(" (")[0],
      drinkVibe: person.notes[0]?.text ?? "",
      metalStyle: person.shoeOrSizeNote,
      prefs: [...person.preferences],
      limits: [...person.hardLimits],
      note: person.dislikesAndLimits,
    };
    openShareCardModal(appState.lang, "profile-card", `gift-waymark-${person.id}-guide.png`, prof);
  });

  document.getElementById("memoUseInMatcherBtn")?.addEventListener("click", () => {
    const person = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
    if (person) {
      appState.matcher = syncMatcherFromPerson(person, appState.matcher);
      appState.activeTab = "matcher";
      syncUrlParams();
      renderApp();
    }
  });

  document.getElementById("memoExportJsonBtn")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(appState.memoPeople, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gift-waymark-memo.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    appState.memoStatusMsg = t(appState.lang, "已导出 gift-waymark-memo.json 备份文件。", "Exported gift-waymark-memo.json.");
    renderApp();
  });

  const importBtn = document.getElementById("memoImportJsonBtn");
  const importFile = document.getElementById("memoImportFileInput") as HTMLInputElement | null;
  if (importBtn && importFile) {
    importBtn.addEventListener("click", () => importFile.click());
    importFile.addEventListener("change", () => {
      const file = importFile.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as MemoPerson[];
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id && parsed[0].name) {
            appState.memoPeople = parsed;
            appState.selectedMemoId = parsed[0].id;
            markMemoCustomized(true);
            saveMemoPeople(parsed);
            appState.memoStatusMsg = t(appState.lang, `已成功导入 ${parsed.length} 位亲友备忘。`, `Imported ${parsed.length} people from backup.`);
            renderApp();
          }
        } catch {
          appState.memoStatusMsg = t(appState.lang, "备份文件格式不正确，请确认是导出的 JSON 文件。", "Invalid backup JSON file.");
          renderApp();
        }
      };
      reader.readAsText(file);
    });
  }

  document.getElementById("memoResetDemoBtn")?.addEventListener("click", () => {
    try {
      window.localStorage.removeItem(MEMO_STORAGE_KEY);
    } catch {
      // ignore
    }
    markMemoCustomized(false);
    appState.memoPeople = buildDefaultMemoPeople(appState.lang);
    appState.selectedMemoId = appState.memoPeople[0].id;
    appState.memoStatusMsg = t(appState.lang, "已恢复 5 位示例亲友备忘。", "Restored the 5 demo people.");
    renderApp();
  });

  const sizeInput = document.getElementById("memoSizeInput") as HTMLInputElement | null;
  const limitsInput = document.getElementById("memoLimitsInput") as HTMLInputElement | null;
  const activePerson = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
  if (sizeInput && activePerson) {
    sizeInput.addEventListener("change", () => {
      activePerson.shoeOrSizeNote = sizeInput.value;
      markMemoCustomized(true);
      saveMemoPeople(appState.memoPeople);
    });
  }
  if (limitsInput && activePerson) {
    limitsInput.addEventListener("change", () => {
      activePerson.dislikesAndLimits = limitsInput.value;
      markMemoCustomized(true);
      saveMemoPeople(appState.memoPeople);
    });
  }

  document.getElementById("memoAddMemBtn")?.addEventListener("click", () => {
    if (!activePerson) return;
    const el = document.getElementById("memoAddMemInput") as HTMLInputElement | null;
    const val = el?.value.trim() ?? "";
    if (!val) return;
    activePerson.sharedMemories.push(val);
    markMemoCustomized(true);
    saveMemoPeople(appState.memoPeople);
    appState.memoStatusMsg = t(appState.lang, "已记下这条共同经历，匹配定制礼物时会自动用上。", "Saved shared memory for custom gift ideas.");
    renderApp();
  });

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

  document.getElementById("memoAddNoteBtn")?.addEventListener("click", () => {
    if (!activePerson) return;
    const text = appState.memoNoteText.trim();
    if (!text) return;
    activePerson.notes.unshift({
      id: `n_${Date.now()}`,
      kind: appState.memoNoteKind,
      category: appState.memoNoteCategory,
      text,
      exactConfirmed: appState.memoNoteExact,
      date: todayIsoDate(),
    });
    appState.memoNoteText = "";
    appState.memoStatusMsg = t(appState.lang, "已保存到本地备忘本。", "Saved to local memo.");
    markMemoCustomized(true);
    saveMemoPeople(appState.memoPeople);
    renderApp();
  });

  document.getElementById("memoAddPastBtn")?.addEventListener("click", () => {
    if (!activePerson) return;
    const titleEl = document.getElementById("memoPastTitle") as HTMLInputElement | null;
    const outEl = document.getElementById("memoPastOutcome") as HTMLSelectElement | null;
    const costEl = document.getElementById("memoPastCost") as HTMLInputElement | null;
    const reactEl = document.getElementById("memoPastReaction") as HTMLInputElement | null;
    const title = titleEl?.value.trim() ?? "";
    if (!title) return;
    activePerson.pastGifts.unshift({
      id: `pg_${Date.now()}`,
      date: todayIsoDate(),
      occasion: activePerson.occasionTitle,
      title,
      category: "other",
      costLabel: costEl?.value.trim() || "—",
      outcome: (outEl?.value ?? "loved") as MemoPastGift["outcome"],
      reaction: reactEl?.value.trim() || t(appState.lang, "已记入历史", "Logged"),
    });
    markMemoCustomized(true);
    saveMemoPeople(appState.memoPeople);
    appState.memoStatusMsg = t(appState.lang, "已记录此次送礼反馈，下次会自动防重提醒。", "Saved past gift feedback for repeat protection.");
    renderApp();
  });
}

function switchLanguage(nextLang: Lang): void {
  if (appState.lang === nextLang) return;
  appState.lang = nextLang;
  // Refresh default demo profiles cleanly when user hasn't customized memo storage
  if (!isMemoCustomized()) {
    appState.memoPeople = buildDefaultMemoPeople(nextLang);
    const current = appState.memoPeople.find((p) => p.id === appState.selectedMemoId) ?? appState.memoPeople[0];
    appState.selectedMemoId = current.id;
    appState.matcher = syncMatcherFromPerson(current, appState.matcher);
  }
  syncUrlParams();
  renderApp();
}

document.addEventListener("DOMContentLoaded", () => {
  appState = createInitialState(window.__GIFT_WAYMARK_BUNDLE__);
  syncUrlParams();
  bindGlobalModalClosers();

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.activeTab = btn.dataset.tab as TabId;
      syncUrlParams();
      renderApp();
    });
  });

  document.getElementById("langToggleBtn")?.addEventListener("click", () => {
    switchLanguage(appState.lang === "zh" ? "en" : "zh");
  });

  document.getElementById("themeCycleBtn")?.addEventListener("click", () => {
    const idx = THEME_ORDER.indexOf(appState.theme);
    appState.theme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    renderApp();
  });

  document.getElementById("openQuizBtn")?.addEventListener("click", () => {
    openGiftQuizModal(appState.lang);
  });

  document.getElementById("openHintCardBtn")?.addEventListener("click", () => {
    openHintCardModal(appState.lang, "profile");
  });

  window.addEventListener("hashchange", () => {
    applyPlanHashIfPresent(appState);
    renderApp();
  });

  renderApp();
});
