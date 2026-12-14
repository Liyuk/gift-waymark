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
  const raw = params.get("tab") ?? "catalog";
  if (raw === "catalog" || raw === "matcher" || raw === "custom" || raw === "memo") return raw;
  if (raw === "planner") return "matcher";
  if (raw === "clues" || raw === "retro") return "memo";
  if (raw === "risk") return "catalog";
  return "catalog";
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

  return {
    lang,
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
}

let appState: WorkbenchState;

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
  const { lang } = appState;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";

  const titleEl = document.getElementById("headerTitleText");
  const subEl = document.getElementById("headerSubtitleText");
  const tipPill = document.getElementById("headerTipPill");
  const appBtn = document.getElementById("appearanceBtn");
  const appPopTitle = document.getElementById("appearancePopTitle");
  const bannerLeft = document.getElementById("bannerLeftText");
  const bannerRight = document.getElementById("bannerRightText");

  if (titleEl) titleEl.textContent = t(lang, "🎁 送礼路标 · Gift Waymark", "🎁 Gift Waymark");
  if (subEl) {
    subEl.textContent = t(
      lang,
      "先看人，再挑礼物 · 通用好物 · 定制纪念 · 共同体验",
      "Person-first gifting · Everyday goods, custom keepsakes & shared time",
    );
  }
  if (tipPill) {
    tipPill.textContent = t(
      lang,
      "💡 先确认偏好再惊喜 · 不靠星座和性别猜礼物",
      "💡 Confirm before guessing · Zero zodiac stereotypes or fake links",
    );
  }
  if (appBtn) appBtn.textContent = t(lang, "🎨 外观", "🎨 Theme");
  if (appPopTitle) appPopTitle.textContent = t(lang, "界面主题", "Visual Theme");
  if (bannerLeft) {
    bannerLeft.innerHTML =
      lang === "zh"
        ? "<strong>把「不知道送什么」拆成四步：</strong> 逛 44 个灵感方向 → 30 秒按人匹配与话术 → 算清定制花费与工期 → 随手记下个人备忘"
        : "<strong>Solve gifting in 4 steps:</strong> Browse 44 grounded ideas → Match in 30s with scripts → Check custom cost & lead time → Keep a personal memo";
  }
  if (bannerRight) {
    bannerRight.textContent = t(lang, "纯本地运行 · 不卖货不发广告", "100% Local · Zero Ads or Affiliate Links");
  }

  const zhBtn = document.getElementById("langToggleZh");
  const enBtn = document.getElementById("langToggleEn");
  if (zhBtn && enBtn) {
    zhBtn.classList.toggle("active", lang === "zh");
    enBtn.classList.toggle("active", lang === "en");
  }

  const tabLabels: Record<TabId, string> = {
    catalog: t(lang, "🎁 1. 礼物灵感库", "🎁 1. Gift Idea Catalog"),
    matcher: t(lang, "✨ 2. 30 秒挑合适方案", "✨ 2. Quick Gift Matcher"),
    custom: t(lang, "🛠️ 3. 定制礼物成本与精力图鉴", "🛠️ 3. Custom Cost & Effort"),
    memo: t(lang, "📒 4. 人名与送礼备忘本", "📒 4. People & Gift Memo"),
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
  // --- Tab 1: Catalog ---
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

  // --- Tab 2: Quick Gift Matcher ---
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
  const daysInput = document.getElementById("matcherDaysInput") as HTMLInputElement | null;
  if (daysInput) {
    daysInput.addEventListener("change", () => {
      appState.matcher.daysLeft = Math.max(0, Math.min(90, Number(daysInput.value || 0)));
      renderApp();
    });
  }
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

  // --- Tab 3: Custom Cost & Effort Matrix ---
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

  // --- Tab 4: People & Gift Memo ---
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
      saveMemoPeople(appState.memoPeople);
      renderApp();
    });
  }

  const useInMatcherBtn = document.getElementById("memoUseInMatcherBtn");
  if (useInMatcherBtn) {
    useInMatcherBtn.addEventListener("click", () => {
      const person = appState.memoPeople.find((p) => p.id === appState.selectedMemoId);
      if (person) {
        appState.matcher = syncMatcherFromPerson(person, appState.matcher);
        appState.activeTab = "matcher";
        syncUrlParams();
        renderApp();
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
      a.download = "gift-waymark-memo.json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      appState.memoStatusMsg = t(appState.lang, "已导出 gift-waymark-memo.json 备份文件。", "Exported gift-waymark-memo.json.");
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
      appState.memoStatusMsg = t(appState.lang, "已恢复 5 位示例亲友备忘。", "Restored the 5 demo people.");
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
      appState.memoStatusMsg = t(appState.lang, "已记下这条共同经历，匹配定制礼物时会自动用上。", "Saved shared memory for custom gift ideas.");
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
        date: "2026-12-14",
      });
      appState.memoNoteText = "";
      appState.memoStatusMsg = t(appState.lang, "已保存到本地备忘本。", "Saved to local memo.");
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
        date: "2026-12-14",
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
  // Refresh default demo people names if user hasn't customized memo storage yet
  try {
    if (!window.localStorage.getItem(MEMO_STORAGE_KEY)) {
      appState.memoPeople = buildDefaultMemoPeople(nextLang);
      const current = appState.memoPeople.find((p) => p.id === appState.selectedMemoId) ?? appState.memoPeople[0];
      appState.selectedMemoId = current.id;
      appState.matcher = syncMatcherFromPerson(current, appState.matcher);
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
      appState.activeTab = btn.dataset.tab as TabId;
      syncUrlParams();
      renderApp();
    });
  });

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
