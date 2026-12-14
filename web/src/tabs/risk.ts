function renderRiskTab(state: WorkbenchState): string {
  const rid = state.selectedRecipientId;
  const recipient = state.bundle.recipients.find((r) => r.id === rid)!;
  const clues = state.cluesByRecipient[rid] ?? [];
  const memories = state.memoriesByRecipient[rid] ?? [];
  const pastGifts = state.pastGiftsByRecipient[rid] ?? [];
  const plan = computeLivePlan(state, rid);

  const evaluations = state.bundle.risk_catalog.map((spec) => ({
    spec,
    ra: evaluateRiskTs(
      spec.category,
      clues,
      state.bundle.risk_catalog,
      recipient,
      memories,
      plan.occasion,
      pastGifts,
    ),
  }));

  const filtered =
    state.riskFilter === "ALL"
      ? evaluations
      : evaluations.filter((e) => e.spec.sensitivity_tier === state.riskFilter);

  const selectedEntry =
    evaluations.find((e) => e.spec.category === state.selectedRiskCategory) ??
    filtered[0] ??
    evaluations[0];

  return `
    <section class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Confirm-Before-Surprise Risk Matrix</h2>
          <p class="card-subtitle">Never treat guessing wrong as a test of rapport — gate high-miss specs unless exact evidence exists</p>
        </div>
        <div class="pill-bar">
          ${(["ALL", "High-Gate", "Moderate", "Low"] as const)
            .map(
              (f) =>
                `<button type="button" class="pill-btn ${state.riskFilter === f ? "active" : ""}" data-risk-filter="${f}">${f}</button>`,
            )
            .join("")}
        </div>
      </div>
      ${recipientPillsHtml(state.bundle.recipients, rid)}
    </section>

    <section class="grid-2" style="grid-template-columns:1.45fr 1fr;">
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Sensitivity</th>
                <th>Live Gate (${esc(recipient.name.split(" ")[0])})</th>
                <th>Lead / Returnability</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(({ spec, ra }) => {
                  const selected = spec.category === selectedEntry.spec.category ? "selected-row" : "";
                  const tierTone =
                    spec.sensitivity_tier === "High-Gate"
                      ? "red"
                      : spec.sensitivity_tier === "Moderate"
                        ? "amber"
                        : "green";
                  return `<tr class="${selected}" data-select-risk-cat="${esc(spec.category)}" style="cursor:pointer;">
                    <td>
                      <div style="font-weight:700;">${esc(spec.label)}</div>
                      <div class="mono" style="font-size:11px;color:var(--muted);">${esc(spec.category)}</div>
                    </td>
                    <td>${badge(spec.sensitivity_tier, tierTone)}</td>
                    <td>${riskDecisionBadge(ra.decision)}</td>
                    <td>
                      <div>${spec.estimated_lead_days}d lead</div>
                      <div style="font-size:11px;color:var(--muted);">${esc(spec.returnability)}</div>
                    </td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${esc(selectedEntry.spec.label)}</h3>
            <p class="card-subtitle">${esc(selectedEntry.spec.risk_rationale)}</p>
          </div>
          ${riskDecisionBadge(selectedEntry.ra.decision)}
        </div>

        <div class="callout ${selectedEntry.ra.decision === "Safe to Buy" ? "ok" : selectedEntry.ra.decision === "Blocked by Hard Constraint" ? "danger" : "warn"}" style="margin-bottom:12px;">
          <strong>Triggered Gates:</strong>
          ${
            selectedEntry.ra.triggered_gates.length > 0
              ? selectedEntry.ra.triggered_gates.map((g) => `<span class="mono">${esc(g)}</span>`).join(", ")
              : "None — backed by verified evidence"
          }
          ${
            selectedEntry.ra.missing_confirmations.length > 0
              ? `<ul class="criteria-list" style="margin-top:6px;">${selectedEntry.ra.missing_confirmations
                  .map((m) => `<li>${esc(m)}</li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>

        <div style="margin-bottom:12px;">
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:4px;">Low-Awkwardness Confirmation Prompt</div>
          <div class="note-box" style="font-size:12.5px;">"${esc(selectedEntry.ra.confirmation_questions[0] ?? "")}"</div>
        </div>

        <div style="margin-bottom:12px;">
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:4px;">Surprise-Preserving Fallback Pivots</div>
          <ul class="criteria-list">
            ${selectedEntry.ra.surprise_preserving_fallbacks.map((p) => `<li>${esc(p)}</li>`).join("")}
          </ul>
        </div>

        <div>
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:4px;">Logistics &amp; Burden Notes</div>
          <ul class="criteria-list">
            ${selectedEntry.ra.logistics_notes.map((n) => `<li>${esc(n)}</li>`).join("")}
          </ul>
        </div>
      </div>
    </section>
  `;
}
