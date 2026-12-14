function renderRetroTab(state: WorkbenchState): string {
  const rid = state.selectedRecipientId;
  const recipient = state.bundle.recipients.find((r) => r.id === rid)!;
  const occasions = state.bundle.occasions_queue;
  const allPast = state.bundle.recipients.flatMap((r) => state.pastGiftsByRecipient[r.id] ?? []);
  const recipientPast = state.pastGiftsByRecipient[rid] ?? [];

  return `
    <section class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Occasions Queue &amp; Lead-Time Feasibility</h2>
            <p class="card-subtitle">Reference Date: ${esc(state.bundle.meta.reference_date)} · Custom production requires &gt;= 7 days</p>
          </div>
          ${badge(`${occasions.length} Active Occasions`, "blue")}
        </div>
        ${renderLeadTimeChart(occasions)}
        <div class="table-wrap" style="margin-top:10px;">
          <table>
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Occasion</th>
                <th>Days Left</th>
                <th>Budget Cap</th>
                <th>Custom Window</th>
              </tr>
            </thead>
            <tbody>
              ${occasions
                .map((occ) => {
                  const rec = state.bundle.recipients.find((r) => r.id === occ.recipient_id);
                  const customFeasible = occ.days_until_occasion >= 7;
                  return `<tr>
                    <td style="font-weight:600;">${esc(rec?.name ?? occ.recipient_id)}</td>
                    <td>${esc(occ.title)} (${esc(occ.occasion_date)})</td>
                    <td class="mono">${occ.days_until_occasion}d</td>
                    <td class="mono">${esc(occ.budget_cap_formatted)}</td>
                    <td>${customFeasible ? badge("Custom 7d+ OK", "green") : badge("Card / Fast Track Only", "amber")}</td>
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
            <h2 class="card-title">Log Post-Gift Retrospective (${esc(recipient.name)})</h2>
            <p class="card-subtitle">Close the loop: capture what landed, what missed, and how they want to be celebrated next</p>
          </div>
        </div>
        ${recipientPillsHtml(state.bundle.recipients, rid)}
        <div class="form-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:10px;">
          <div class="field">
            <label for="retroTitleInput">Gift Given</label>
            <input id="retroTitleInput" type="text" placeholder="e.g. Ceramic pour-over mug + card" />
          </div>
          <div class="field">
            <label for="retroOutcomeSelect">Outcome</label>
            <select id="retroOutcomeSelect">
              <option value="loved">loved</option>
              <option value="neutral">neutral</option>
              <option value="missed">missed</option>
              <option value="returned_or_unused">returned_or_unused</option>
            </select>
          </div>
          <div class="field">
            <label for="retroCategorySelect">Category</label>
            <select id="retroCategorySelect">
              <option value="everyday_utility_low_risk">everyday_utility_low_risk</option>
              <option value="tea">tea / coffee / food</option>
              <option value="fragrance_scent">fragrance_scent</option>
              <option value="skincare_foundation">skincare_foundation</option>
              <option value="non_refundable_experience">experience</option>
              <option value="custom_display_keepsake">custom_display_keepsake</option>
            </select>
          </div>
          <div class="field">
            <label for="retroCostInput">Total Cost ($)</label>
            <input id="retroCostInput" type="number" min="0" step="5" value="45" />
          </div>
        </div>
        <div class="field" style="margin-bottom:8px;">
          <label for="retroLandedInput">What Landed</label>
          <input id="retroLandedInput" type="text" placeholder="e.g. Used every morning; appreciated concise handwritten card" />
        </div>
        <div class="field" style="margin-bottom:8px;">
          <label for="retroAdjustInput">What to Adjust Next Time</label>
          <input id="retroAdjustInput" type="text" placeholder="e.g. Keep gift packaging minimal; confirm timing two weeks ahead" />
        </div>
        <div class="field" style="margin-bottom:10px;">
          <label for="retroCelebrateInput">How They Want to Be Celebrated Next Time</label>
          <input id="retroCelebrateInput" type="text" placeholder="e.g. Quiet weekend walk + breakfast" />
        </div>
        <button type="button" id="addRetroBtn" class="action-btn">Record Retrospective</button>
      </div>
    </section>

    <section class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">Past-Gift History &amp; Duplicate / Miss Prevention (${allPast.length} records · ${recipientPast.length} for ${esc(recipient.name)})</h3>
          <p class="card-subtitle">Past misses automatically block unconfirmed repeats inside the Confirm-Before-Surprise matrix</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date &amp; Recipient</th>
              <th>Gift &amp; Track</th>
              <th>Outcome</th>
              <th>What Landed</th>
              <th>Adjust Next Time</th>
              <th>Next Celebration</th>
            </tr>
          </thead>
          <tbody>
            ${allPast
              .map((pg) => {
                const rec = state.bundle.recipients.find((r) => r.id === pg.recipient_id);
                const tone =
                  pg.outcome === "loved" ? "green" : pg.outcome === "neutral" ? "slate" : "red";
                return `<tr>
                  <td>
                    <div style="font-weight:700;">${esc(rec?.name ?? pg.recipient_id)}</div>
                    <div class="mono" style="font-size:11px;color:var(--muted);">${esc(pg.given_date)} · ${esc(pg.occasion)}</div>
                  </td>
                  <td>
                    <div style="font-weight:600;">${esc(pg.title)}</div>
                    <div style="font-size:11px;color:var(--muted);">${esc(pg.track)} · ${esc(pg.category)} · ${esc(pg.cost_formatted)}</div>
                  </td>
                  <td>${badge(pg.outcome, tone)}</td>
                  <td>${esc(pg.retro_what_landed)}</td>
                  <td>${esc(pg.retro_adjust_next_time)}</td>
                  <td>${esc(pg.how_to_celebrate_next)}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}
