function cloneInitialState(bundle: DemoBundle): WorkbenchState {
  const cluesByRecipient: Record<string, ClueEntry[]> = {};
  const memoriesByRecipient: Record<string, SharedMemoryAnchor[]> = {};
  const pastGiftsByRecipient: Record<string, PastGiftRecord[]> = {};

  for (const r of bundle.recipients) {
    const d = bundle.dossiers[r.id];
    cluesByRecipient[r.id] = d.clues.map((c) => ({ ...c, lint_reasons: [...c.lint_reasons] }));
    memoriesByRecipient[r.id] = d.shared_memories.map((m) => ({ ...m }));
    pastGiftsByRecipient[r.id] = d.past_gifts.map((g) => ({ ...g }));
  }

  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get("tab") ?? "planner";
  const validTabs: TabId[] = ["planner", "clues", "risk", "retro"];
  const activeTab: TabId = validTabs.includes(rawTab as TabId) ? (rawTab as TabId) : "planner";

  return {
    bundle,
    activeTab,
    selectedRecipientId: bundle.recipients[0]?.id ?? "p_partner",
    budgetOverridesCents: {},
    daysOverrides: {},
    riskFilter: "ALL",
    selectedRiskCategory: "skincare_foundation",
    cluesByRecipient,
    memoriesByRecipient,
    pastGiftsByRecipient,
    liveStatusMessage: null,
  };
}

let appState: WorkbenchState;
let clueDraftStatement = "";
let clueDraftCategory = "tea";
let clueDraftTier: EpistemicTier = "ConfirmedLiked";
let clueDraftSource = "Observed in person";
let clueDraftExact = false;
let clueDraftMotif = false;

function updateUrlTab(tab: TabId): void {
  const url = new URL(window.location.href);
  url.searchParams.set("tab", tab);
  window.history.replaceState({}, "", url.toString());
}

function renderApp(): void {
  const container = document.getElementById("tabContent");
  if (!container) return;

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    const isActive = btn.dataset.tab === appState.activeTab;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });

  if (appState.activeTab === "planner") {
    container.innerHTML = renderPlannerTab(appState);
  } else if (appState.activeTab === "clues") {
    container.innerHTML = renderCluesTab(
      appState,
      clueDraftStatement,
      clueDraftCategory,
      clueDraftTier,
      clueDraftSource,
      clueDraftExact,
      clueDraftMotif,
    );
  } else if (appState.activeTab === "risk") {
    container.innerHTML = renderRiskTab(appState);
  } else {
    container.innerHTML = renderRetroTab(appState);
  }

  bindDynamicHandlers();
}

function bindDynamicHandlers(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-select-recipient]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.selectedRecipientId = btn.dataset.selectRecipient!;
      appState.liveStatusMessage = null;
      renderApp();
    });
  });

  const budgetInput = document.getElementById("plannerBudgetInput") as HTMLInputElement | null;
  if (budgetInput) {
    budgetInput.addEventListener("change", () => {
      const val = Math.max(5, Math.min(5000, Number(budgetInput.value || 50)));
      appState.budgetOverridesCents[appState.selectedRecipientId] = Math.round(val) * 100;
      renderApp();
    });
  }

  const daysInput = document.getElementById("plannerDaysInput") as HTMLInputElement | null;
  if (daysInput) {
    daysInput.addEventListener("change", () => {
      const val = Math.max(0, Math.min(180, Number(daysInput.value || 1)));
      appState.daysOverrides[appState.selectedRecipientId] = Math.round(val);
      renderApp();
    });
  }

  const copyBtn = document.getElementById("copyCardDraftBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const box = document.getElementById("cardDraftBox");
      if (box && navigator.clipboard) {
        void navigator.clipboard.writeText(box.textContent ?? "");
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = "Copy Card Draft";
        }, 1200);
      }
    });
  }

  // Tab 2: Live Clue Adder & Anti-Stereotype Validator
  document.querySelectorAll<HTMLButtonElement>("[data-preset-clue]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = btn.dataset.presetClue;
      if (preset === "scorpio") {
        clueDraftCategory = "fragrance_scent";
        clueDraftTier = "UnverifiedGuess";
        clueDraftStatement = "Scorpio female";
        clueDraftSource = "Astrology zodiac guess";
        clueDraftExact = false;
        clueDraftMotif = false;
      } else if (preset === "foundation") {
        clueDraftCategory = "skincare_foundation";
        clueDraftTier = "UnverifiedGuess";
        clueDraftStatement = "Guessed warm cushion foundation shade";
        clueDraftSource = "Noticed compact in store";
        clueDraftExact = false;
        clueDraftMotif = false;
      } else if (preset === "job") {
        clueDraftCategory = "camera_lens_digital_gear";
        clueDraftTier = "UnverifiedGuess";
        clueDraftStatement = "Staff engineer -> mechanical keyboard";
        clueDraftSource = "Inferred from job title";
        clueDraftExact = false;
        clueDraftMotif = false;
      } else if (preset === "valid") {
        clueDraftCategory = "everyday_utility_low_risk";
        clueDraftTier = "ConfirmedLiked";
        clueDraftStatement = "Confirmed wanting a single handmade ceramic pour-over mug";
        clueDraftSource = "Explicitly mentioned during morning coffee";
        clueDraftExact = true;
        clueDraftMotif = false;
      }
      appState.liveStatusMessage = null;
      renderApp();
    });
  });

  const catSel = document.getElementById("clueCategorySelect") as HTMLSelectElement | null;
  const tierSel = document.getElementById("clueTierSelect") as HTMLSelectElement | null;
  const stmtInput = document.getElementById("clueStatementInput") as HTMLInputElement | null;
  const srcInput = document.getElementById("clueSourceInput") as HTMLInputElement | null;
  const exactChk = document.getElementById("clueExactCheck") as HTMLInputElement | null;
  const motifChk = document.getElementById("clueMotifCheck") as HTMLInputElement | null;

  if (catSel && tierSel && stmtInput && srcInput && exactChk && motifChk) {
    const syncDraft = (rerender: boolean): void => {
      clueDraftCategory = catSel.value;
      clueDraftTier = tierSel.value as EpistemicTier;
      clueDraftStatement = stmtInput.value;
      clueDraftSource = srcInput.value;
      clueDraftExact = exactChk.checked;
      clueDraftMotif = motifChk.checked;
      if (rerender) renderApp();
    };
    catSel.addEventListener("change", () => syncDraft(true));
    tierSel.addEventListener("change", () => syncDraft(true));
    exactChk.addEventListener("change", () => syncDraft(true));
    motifChk.addEventListener("change", () => syncDraft(true));
    stmtInput.addEventListener("input", () => {
      clueDraftStatement = stmtInput.value;
      // Preserve focus while updating live preview only when user finishes or clicks preset
    });
    stmtInput.addEventListener("change", () => syncDraft(true));
    srcInput.addEventListener("change", () => syncDraft(true));

    const addClueBtn = document.getElementById("addClueBtn");
    if (addClueBtn) {
      addClueBtn.addEventListener("click", () => {
        syncDraft(false);
        const text = clueDraftStatement.trim();
        if (!text) {
          appState.liveStatusMessage = "Enter a clue statement first.";
          renderApp();
          return;
        }
        const lint = lintClueTs(text, clueDraftTier, clueDraftSource, clueDraftMotif);
        if (lint.blocked) {
          appState.liveStatusMessage = `Blocked by Anti-Stereotype Lint (${lint.violation_codes.join(", ")}): ${lint.reasons.join(" ")}`;
          renderApp();
          return;
        }
        const rid = appState.selectedRecipientId;
        const list = appState.cluesByRecipient[rid] ?? [];
        const newEntry: ClueEntry = {
          id: `C-LIVE-${list.length + 1}`,
          recipient_id: rid,
          category: clueDraftCategory,
          statement: text,
          polarity: clueDraftTier === "HardConstraint" ? "hard_constraint" : "likes",
          epistemic_tier: clueDraftTier,
          source_context: clueDraftSource || "Added in browser ledger",
          observed_at: appState.bundle.meta.reference_date,
          expires_at: null,
          exact_spec_verified: clueDraftExact,
          explicit_personal_motif: clueDraftMotif,
          lint_flagged: false,
          lint_reasons: [],
        };
        list.push(newEntry);
        appState.cluesByRecipient[rid] = list;
        clueDraftStatement = "";
        appState.liveStatusMessage = `Added ${newEntry.id} (${newEntry.epistemic_tier}) to ${rid}. Planner updated live!`;
        renderApp();
      });
    }
  }

  const addMemBtn = document.getElementById("addMemoryBtn");
  if (addMemBtn) {
    addMemBtn.addEventListener("click", () => {
      const placeEl = document.getElementById("memPlaceInput") as HTMLInputElement | null;
      const sumEl = document.getElementById("memSummaryInput") as HTMLInputElement | null;
      const consentEl = document.getElementById("memConsentSelect") as HTMLSelectElement | null;
      const place = placeEl?.value.trim() ?? "";
      const summary = sumEl?.value.trim() ?? "";
      if (!place || !summary) {
        appState.liveStatusMessage = "Provide both Place/Artifact and Summary to add a real SharedMemoryAnchor.";
        renderApp();
        return;
      }
      const rid = appState.selectedRecipientId;
      const list = appState.memoriesByRecipient[rid] ?? [];
      const newMem: SharedMemoryAnchor = {
        id: `M-LIVE-${list.length + 1}`,
        recipient_id: rid,
        event_date: appState.bundle.meta.reference_date,
        place_or_artifact: place,
        summary,
        artifact_type: "trip_log",
        display_consent: (consentEl?.value ?? "unknown") as DisplayConsent,
      };
      list.push(newMem);
      appState.memoriesByRecipient[rid] = list;
      appState.liveStatusMessage = `Added SharedMemoryAnchor ${newMem.id} — Track 2 (Custom) is now UNLOCKED for ${rid}!`;
      renderApp();
    });
  }

  // Tab 3: Risk filters & row selection
  document.querySelectorAll<HTMLButtonElement>("[data-risk-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.riskFilter = btn.dataset.riskFilter as WorkbenchState["riskFilter"];
      renderApp();
    });
  });

  document.querySelectorAll<HTMLTableRowElement>("[data-select-risk-cat]").forEach((row) => {
    row.addEventListener("click", () => {
      appState.selectedRiskCategory = row.dataset.selectRiskCat!;
      renderApp();
    });
  });

  // Tab 4: Retro logger
  const addRetroBtn = document.getElementById("addRetroBtn");
  if (addRetroBtn) {
    addRetroBtn.addEventListener("click", () => {
      const titleEl = document.getElementById("retroTitleInput") as HTMLInputElement | null;
      const outEl = document.getElementById("retroOutcomeSelect") as HTMLSelectElement | null;
      const catEl = document.getElementById("retroCategorySelect") as HTMLSelectElement | null;
      const costEl = document.getElementById("retroCostInput") as HTMLInputElement | null;
      const landedEl = document.getElementById("retroLandedInput") as HTMLInputElement | null;
      const adjEl = document.getElementById("retroAdjustInput") as HTMLInputElement | null;
      const celEl = document.getElementById("retroCelebrateInput") as HTMLInputElement | null;

      const title = titleEl?.value.trim() ?? "";
      if (!title) return;
      const rid = appState.selectedRecipientId;
      const list = appState.pastGiftsByRecipient[rid] ?? [];
      const cents = Math.max(0, Math.round(Number(costEl?.value || 0)) * 100);
      list.unshift({
        id: `PG-LIVE-${list.length + 1}`,
        recipient_id: rid,
        given_date: appState.bundle.meta.reference_date,
        occasion: "Logged Retro",
        track: "generic",
        category: catEl?.value ?? "everyday_utility_low_risk",
        title,
        cost_cents: cents,
        cost_formatted: fmtCents(cents),
        outcome: (outEl?.value ?? "loved") as PastGiftRecord["outcome"],
        retro_what_landed: landedEl?.value.trim() || "Recorded in browser log",
        retro_adjust_next_time: adjEl?.value.trim() || "Keep verified clues updated",
        how_to_celebrate_next: celEl?.value.trim() || "Flexible celebration",
      });
      appState.pastGiftsByRecipient[rid] = list;
      renderApp();
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const bundle = window.__GIFT_WAYMARK_BUNDLE__;
  appState = cloneInitialState(bundle);

  document.querySelectorAll<HTMLButtonElement>(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab as TabId;
      appState.activeTab = tab;
      updateUrlTab(tab);
      renderApp();
    });
  });

  const resetBtn = document.getElementById("headerResetBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      clueDraftStatement = "";
      appState = cloneInitialState(window.__GIFT_WAYMARK_BUNDLE__);
      renderApp();
    });
  }

  const warnPill = document.getElementById("headerWarnPill");
  if (warnPill) {
    warnPill.addEventListener("click", () => {
      appState.activeTab = "clues";
      updateUrlTab("clues");
      renderApp();
    });
  }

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
