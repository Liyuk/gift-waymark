function renderCluesTab(state: WorkbenchState, draftStatement = "", draftCategory = "tea", draftTier: EpistemicTier = "ConfirmedLiked", draftSource = "Observed in person", draftExact = false, draftMotif = false): string {
  const rid = state.selectedRecipientId;
  const recipient = state.bundle.recipients.find((r) => r.id === rid)!;
  const clues = state.cluesByRecipient[rid] ?? [];
  const memories = state.memoriesByRecipient[rid] ?? [];
  const plan = computeLivePlan(state, rid);

  const previewLint = draftStatement.trim()
    ? lintClueTs(draftStatement, draftTier, draftSource, draftMotif)
    : null;

  const previewClue: ClueEntry = {
    id: "PREVIEW",
    recipient_id: rid,
    category: draftCategory,
    statement: draftStatement || "Preview item",
    polarity: draftTier === "HardConstraint" ? "hard_constraint" : "likes",
    epistemic_tier: draftTier,
    source_context: draftSource,
    observed_at: "2026-12-14",
    expires_at: null,
    exact_spec_verified: draftExact,
    explicit_personal_motif: draftMotif,
    lint_flagged: previewLint ? previewLint.blocked : false,
    lint_reasons: previewLint ? previewLint.reasons : [],
  };

  const previewRisk = draftStatement.trim()
    ? evaluateRiskTs(
        draftCategory,
        [...clues, previewClue],
        state.bundle.risk_catalog,
        recipient,
        memories,
        plan.occasion,
        state.pastGiftsByRecipient[rid] ?? [],
      )
    : null;

  let livePreviewHtml = `<div class="callout">Type a clue or click an adversarial test chip above to watch <strong>Anti-Stereotype Lint</strong> and <strong>Confirm-Before-Surprise</strong> evaluate it live.</div>`;
  if (previewLint && previewLint.blocked) {
    livePreviewHtml = `<div id="liveClueLintAlert" class="callout danger">
      <strong>🚫 BLOCKED BY ANTI-STEREOTYPE LINT (${previewLint.violation_codes.map(esc).join(", ")}):</strong>
      ${previewLint.reasons.map(esc).join(" ")}
      <div style="margin-top:4px;font-weight:600;">Remediation: ${esc(previewLint.remediation)}</div>
    </div>`;
  } else if (previewRisk && previewRisk.decision !== "Safe to Buy") {
    livePreviewHtml = `<div id="liveClueRiskAlert" class="callout warn">
      <strong>⚠️ ${esc(previewRisk.decision)} (${esc(previewRisk.sensitivity_tier)}):</strong>
      ${previewRisk.missing_confirmations.map(esc).join(" ")}
      <div style="margin-top:4px;"><strong>Confirmation Question:</strong> ${esc(previewRisk.confirmation_questions[0] ?? "")}</div>
      <div style="margin-top:3px;"><strong>Fallback Pivot:</strong> ${esc(previewRisk.surprise_preserving_fallbacks[0] ?? "")}</div>
    </div>`;
  } else if (previewLint && previewRisk) {
    livePreviewHtml = `<div id="liveClueOkAlert" class="callout ok">
      <strong>✅ Passed Anti-Stereotype Lint &amp; Risk Gate (${esc(previewRisk.decision)}):</strong>
      Ready to add to ${esc(recipient.name)}'s ledger.
    </div>`;
  }

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Person Clue Ledger &amp; Shared Memory Anchors</h2>
          <p class="card-subtitle">Separate ConfirmedLiked, ObservedInUse, MentionedWish, HardConstraint, and UnverifiedGuess — never launder guesses or stereotypes into buying truth</p>
        </div>
        ${badge(`${clues.length} Clues · ${memories.length} Shared Memories`, "blue")}
      </div>
      ${recipientPillsHtml(state.bundle.recipients, rid)}
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Live Clue Entry &amp; Anti-Stereotype / Risk Validator</h3>
          <p class="card-subtitle">Try an adversarial test case or add a new real clue directly into the browser workbench</p>
        </div>
        <div class="pill-bar">
          <button type="button" class="pill-btn" data-preset-clue="scorpio">Try: "Scorpio female"</button>
          <button type="button" class="pill-btn" data-preset-clue="foundation">Try: "Guessed foundation"</button>
          <button type="button" class="pill-btn" data-preset-clue="job">Try: "Staff engineer keyboard"</button>
          <button type="button" class="pill-btn" data-preset-clue="valid">Try: "Confirmed ceramic mug"</button>
        </div>
      </div>

      <div class="form-grid">
        <div class="field">
          <label for="clueCategorySelect">Category</label>
          <select id="clueCategorySelect">
            <option value="tea" ${draftCategory === "tea" ? "selected" : ""}>Tea / Coffee / Snacks</option>
            <option value="skincare_foundation" ${draftCategory === "skincare_foundation" ? "selected" : ""}>Skincare / Foundation Shade</option>
            <option value="fragrance_scent" ${draftCategory === "fragrance_scent" ? "selected" : ""}>Perfume / Scent</option>
            <option value="fitted_apparel_shoes" ${draftCategory === "fitted_apparel_shoes" ? "selected" : ""}>Fitted Apparel / Shoes</option>
            <option value="ring" ${draftCategory === "ring" ? "selected" : ""}>Ring</option>
            <option value="camera_lens_digital_gear" ${draftCategory === "camera_lens_digital_gear" ? "selected" : ""}>Camera Lens / Gear</option>
            <option value="health_supplements" ${draftCategory === "health_supplements" ? "selected" : ""}>Vitamins / Supplements</option>
            <option value="everyday_utility_low_risk" ${draftCategory === "everyday_utility_low_risk" ? "selected" : ""}>Mug / Scarf / Organizer</option>
            <option value="music_concerts" ${draftCategory === "music_concerts" ? "selected" : ""}>Concerts / Outings</option>
            <option value="hobby_motif" ${draftCategory === "hobby_motif" ? "selected" : ""}>Collectible Motif</option>
          </select>
        </div>
        <div class="field">
          <label for="clueTierSelect">Epistemic Tier</label>
          <select id="clueTierSelect">
            <option value="ConfirmedLiked" ${draftTier === "ConfirmedLiked" ? "selected" : ""}>ConfirmedLiked</option>
            <option value="ObservedInUse" ${draftTier === "ObservedInUse" ? "selected" : ""}>ObservedInUse</option>
            <option value="MentionedWish" ${draftTier === "MentionedWish" ? "selected" : ""}>MentionedWish</option>
            <option value="HardConstraint" ${draftTier === "HardConstraint" ? "selected" : ""}>HardConstraint</option>
            <option value="UnverifiedGuess" ${draftTier === "UnverifiedGuess" ? "selected" : ""}>UnverifiedGuess</option>
          </select>
        </div>
        <div class="field">
          <label for="clueStatementInput">Clue Statement</label>
          <input id="clueStatementInput" type="text" value="${esc(draftStatement)}" placeholder="e.g. Confirmed wanting stoneware pour-over mug" />
        </div>
        <div class="field">
          <label for="clueSourceInput">Source Context</label>
          <input id="clueSourceInput" type="text" value="${esc(draftSource)}" placeholder="How/when learned" />
        </div>
      </div>

      <div class="checkbox-row">
        <label><input id="clueExactCheck" type="checkbox" ${draftExact ? "checked" : ""} /> Exact Spec Verified (shade/size/model confirmed)</label>
        <label><input id="clueMotifCheck" type="checkbox" ${draftMotif ? "checked" : ""} /> Explicit Personal Collectible Motif (not stereotype)</label>
        <button type="button" id="addClueBtn" class="action-btn">Add Clue to Ledger</button>
      </div>

      ${livePreviewHtml}
      ${state.liveStatusMessage ? `<div id="clueActionMsg" class="callout" style="margin-top:8px;">${esc(state.liveStatusMessage)}</div>` : ""}
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Epistemic Clue Ledger (${esc(recipient.name)})</h3>
            <p class="card-subtitle">Each entry keeps provenance, exact-spec status, and lint status</p>
          </div>
        </div>
        ${clues
          .map(
            (c) => `<div class="clue-item tier-${esc(c.epistemic_tier)}">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                <span class="mono" style="font-weight:700;">${esc(c.id)} · ${esc(c.category)}</span>
                <div class="pill-bar">
                  ${tierBadge(c.epistemic_tier)}
                  ${c.exact_spec_verified ? badge("Exact Spec", "green") : ""}
                  ${c.lint_flagged ? badge("STEREOTYPE FLAGGED", "red") : ""}
                </div>
              </div>
              <div style="font-weight:600;">${esc(c.statement)}</div>
              <div style="font-size:11.5px;color:var(--muted);margin-top:3px;">Source: ${esc(c.source_context)} · Observed ${esc(c.observed_at)}</div>
              ${
                c.lint_flagged && c.lint_reasons.length > 0
                  ? `<div style="font-size:11.5px;color:var(--red);margin-top:4px;"><strong>Lint Block:</strong> ${esc(c.lint_reasons.join(" "))}</div>`
                  : ""
              }
            </div>`,
          )
          .join("")}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Shared Memory Anchors (${memories.length})</h3>
            <p class="card-subtitle">Hard prerequisite (&gt;= 1) to unlock Track 2 · Custom gifts</p>
          </div>
          ${memories.length > 0 ? badge("Custom Track Unlocked", "purple") : badge("Custom Track Locked", "slate")}
        </div>

        ${
          memories.length > 0
            ? memories
                .map(
                  (m) => `<div class="clue-item" style="border-left-color:var(--purple);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                      <span class="mono" style="font-weight:700;">${esc(m.id)} · ${esc(m.event_date)}</span>
                      <div class="pill-bar">
                        ${badge(m.artifact_type, "slate")}
                        ${badge(`display_consent=${m.display_consent}`, m.display_consent === "yes" ? "green" : "amber")}
                      </div>
                    </div>
                    <div style="font-weight:600;">${esc(m.place_or_artifact)}</div>
                    <div style="font-size:12px;color:var(--muted);margin-top:3px;">${esc(m.summary)}</div>
                  </div>`,
                )
                .join("")
            : `<div class="callout warn" style="margin-bottom:12px;">Zero shared memories recorded — Track 2 (Custom) is automatically disabled to prevent hollow keepsakes.</div>`
        }

        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
          <div style="font-size:12px;font-weight:700;margin-bottom:8px;">Add Real Shared Memory Anchor (Unlocks Custom Track)</div>
          <div class="form-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
            <div class="field">
              <label for="memPlaceInput">Place or Artifact</label>
              <input id="memPlaceInput" type="text" placeholder="e.g. 2025 Seattle ferry ticket stub" />
            </div>
            <div class="field">
              <label for="memConsentSelect">Display Consent</label>
              <select id="memConsentSelect">
                <option value="yes">yes (OK for desk/wall print)</option>
                <option value="private_only">private_only (card/album only)</option>
                <option value="unknown">unknown (ask first)</option>
              </select>
            </div>
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label for="memSummaryInput">Authentic Memory Summary</label>
            <input id="memSummaryInput" type="text" placeholder="e.g. Walked through Pike Place in the rain after team launch" />
          </div>
          <button type="button" id="addMemoryBtn" class="action-btn secondary">Add Shared Memory Anchor</button>
        </div>
      </div>
    </section>
  `;
}
