function renderTrackCard(track: TrackRecommendation): string {
  const statusClass =
    track.status === "RECOMMENDED"
      ? "status-ok"
      : track.status === "NEEDS_CONFIRMATION"
        ? "status-warn"
        : "status-locked";

  const citations = [
    ...track.cited_clue_ids.map((id) => badge(`Clue ${id}`, "blue")),
    ...track.cited_memory_ids.map((id) => badge(`Memory ${id}`, "purple")),
  ].join(" ");

  const optOutBlock = track.opt_out_clause
    ? `<div class="callout ok"><strong>Zero-Pressure Opt-Out:</strong> ${esc(track.opt_out_clause)}</div>`
    : "";

  const blockingBlock =
    track.blocking_reasons.length > 0
      ? `<div class="callout warn"><strong>Why Not Recommended / Blocking Gaps:</strong><ul class="criteria-list" style="margin-top:4px;">${track.blocking_reasons
          .map((r) => `<li>${esc(r)}</li>`)
          .join("")}</ul></div>`
      : "";

  const pivotsBlock =
    track.surprise_preserving_pivots.length > 0
      ? `<div style="font-size:12px;color:var(--muted);"><strong>Surprise-Preserving Pivot:</strong> ${esc(track.surprise_preserving_pivots[0])}</div>`
      : "";

  return `<section class="track-card ${statusClass}" data-track="${esc(track.track)}">
    <div class="track-head">
      <h3 class="track-title">${esc(track.title)}</h3>
      ${trackStatusBadge(track.status)}
    </div>
    <p class="track-summary">${esc(track.direction_summary)}</p>
    <div style="font-size:12px;color:var(--muted);">${esc(track.why_this_fits)}</div>
    <div class="track-meta">
      <span class="mono">Est. ${esc(track.estimated_cost_formatted)}</span>
      <span>·</span>
      <span>Lead ${track.lead_days_required}d (${track.deadline_feasible ? "Fits Deadline" : "Tight"})</span>
      <span>·</span>
      <span>${track.within_budget_cap ? "Within Cap" : "Policy Capped"}</span>
    </div>
    <div class="pill-bar">${citations || badge("No verified citations", "slate")}</div>
    <ul class="criteria-list">
      ${track.selection_criteria.map((c) => `<li>${esc(c)}</li>`).join("")}
    </ul>
    ${optOutBlock}
    ${blockingBlock}
    ${pivotsBlock}
  </section>`;
}

function renderPlannerTab(state: WorkbenchState): string {
  const rid = state.selectedRecipientId;
  const plan = computeLivePlan(state, rid);
  const clues = state.cluesByRecipient[rid] ?? [];
  const memories = state.memoriesByRecipient[rid] ?? [];
  const assessments = plan.risk_assessments;

  const verifiedCount = clues.filter(
    (c) =>
      !c.lint_flagged &&
      (c.epistemic_tier === "ConfirmedLiked" || c.epistemic_tier === "ObservedInUse"),
  ).length;
  const guessCount = clues.filter((c) => c.epistemic_tier === "UnverifiedGuess").length;
  const confirmFirstCount = assessments.filter(
    (a) => a.decision === "Confirm First — Do Not Gamble",
  ).length;
  const budgetDollars = Math.round(plan.budget_governance.requested_cap_cents / 100);

  const stereotypeBanner =
    plan.stereotype_flags.length > 0
      ? `<div class="callout danger" style="margin-bottom:12px;">
          <strong>Anti-Stereotype Lint Active:</strong> Caught ${plan.stereotype_flags.length} clue(s) relying on gender, zodiac, or job-title proxies (${plan.stereotype_flags.map((c) => esc(c.id)).join(", ")}) and demoted them to <span class="mono">UnverifiedGuess</span>.
        </div>`
      : "";

  const policyBanner = plan.budget_governance.workplace_policy_warning
    ? `<div class="callout warn" style="margin-bottom:12px;">
        <strong>Workplace Compliance Guard:</strong> ${esc(plan.budget_governance.workplace_policy_warning)}
      </div>`
    : "";

  const cardCitations = [
    ...plan.card_note_draft.cited_clue_ids.map((id) => badge(`Clue ${id}`, "blue")),
    ...plan.card_note_draft.cited_memory_ids.map((id) => badge(`Memory ${id}`, "purple")),
  ].join(" ");

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Person-First Context &amp; Constraints</h2>
          <p class="card-subtitle">${esc(plan.recipient.notes)} · Occasion: <strong>${esc(plan.occasion.title)}</strong> (${esc(plan.occasion.occasion_date)})</p>
        </div>
        <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;">
          <div class="field" style="width:130px;">
            <label for="plannerBudgetInput">Budget Cap ($)</label>
            <input id="plannerBudgetInput" type="number" min="5" max="2000" step="5" value="${budgetDollars}" />
          </div>
          <div class="field" style="width:120px;">
            <label for="plannerDaysInput">Days Left</label>
            <input id="plannerDaysInput" type="number" min="0" max="120" step="1" value="${plan.occasion.days_until_occasion}" />
          </div>
        </div>
      </div>
      ${recipientPillsHtml(state.bundle.recipients, rid)}
    </section>

    <section class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Verified Clues</div>
        <div class="kpi-value" style="color:var(--green);">${verifiedCount}</div>
        <div class="kpi-sub">${guessCount} UnverifiedGuess gap(s)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Shared Memory Anchors</div>
        <div class="kpi-value" style="color:${memories.length > 0 ? "var(--purple)" : "var(--muted)"};">${memories.length}</div>
        <div class="kpi-sub">${memories.length > 0 ? "Custom Track UNLOCKED" : "Custom Track GATED (0)"}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Confirm-First Gates</div>
        <div class="kpi-value" style="color:${confirmFirstCount > 0 ? "var(--amber)" : "var(--green)"};">${confirmFirstCount}</div>
        <div class="kpi-sub">High-miss specs blocked from blind buy</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Effective Budget Cap</div>
        <div class="kpi-value">${esc(plan.budget_governance.effective_cap_formatted)}</div>
        <div class="kpi-sub">Zero reciprocity pressure</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Anti-Fabrication Gate</div>
        <div class="kpi-value" style="color:var(--primary);">0 SKUs</div>
        <div class="kpi-sub">Offline-safe · ${plan.stereotype_flags.length} stereotype(s) caught</div>
      </div>
    </section>

    ${policyBanner}
    ${stereotypeBanner}

    <section class="grid-3">
      ${plan.tracks.map(renderTrackCard).join("")}
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Targeted Clarifying Questions</h3>
            <p class="card-subtitle">Only ask gaps that change the branch decision — never force an invasive dossier</p>
          </div>
          ${badge(`${plan.clarifying_questions.length} Gap Question(s)`, "amber")}
        </div>
        ${
          plan.clarifying_questions.length > 0
            ? `<ol class="criteria-list" style="font-size:13px;">${plan.clarifying_questions
                .map((q) => `<li style="margin-bottom:8px;">${esc(q)}</li>`)
                .join("")}</ol>`
            : `<div class="callout ok">All active tracks are backed by verified clues — no blind-guess questions needed.</div>`
        }
        <div style="margin-top:12px;font-size:12px;color:var(--muted);">
          <strong>Offline Verification Checklist:</strong>
          <ul class="criteria-list" style="margin-top:4px;">
            ${plan.anti_fabrication_gate.checklist.map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Grounded Card-Note Draft</h3>
            <p class="card-subtitle">Cites only verified clues &amp; real shared memories — zero ungrounded clichés</p>
          </div>
          <div class="pill-bar">${cardCitations || badge("No Citations Needed", "slate")}</div>
        </div>
        <div id="cardDraftBox" class="note-box">${esc(plan.card_note_draft.draft_text)}</div>
        <div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-size:11.5px;color:var(--muted);">Zero-reciprocity-pressure verified · Grounded-only</span>
          <button type="button" id="copyCardDraftBtn" class="action-btn secondary">Copy Card Draft</button>
        </div>
      </div>
    </section>
  `;
}
