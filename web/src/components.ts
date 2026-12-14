function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtCents(cents: number, currency = "USD"): string {
  const whole = Math.floor(Math.abs(cents) / 100);
  const rem = Math.abs(cents) % 100;
  const prefix = cents < 0 ? "-" : "";
  const sym = currency.toUpperCase() === "USD" ? "$" : `${currency.toUpperCase()} `;
  return `${prefix}${sym}${whole.toLocaleString("en-US")}.${rem.toString().padStart(2, "0")}`;
}

function badge(text: string, tone: "green" | "blue" | "amber" | "red" | "purple" | "slate"): string {
  return `<span class="badge ${tone}">${esc(text)}</span>`;
}

function tierBadge(tier: EpistemicTier): string {
  const toneMap: Record<EpistemicTier, "green" | "blue" | "purple" | "red" | "amber"> = {
    ConfirmedLiked: "green",
    ObservedInUse: "blue",
    MentionedWish: "purple",
    HardConstraint: "red",
    UnverifiedGuess: "amber",
  };
  return badge(tier, toneMap[tier]);
}

function riskDecisionBadge(decision: RiskDecision): string {
  if (decision === "Safe to Buy") return badge("Safe to Buy", "green");
  if (decision === "Confirm First — Do Not Gamble") {
    return badge("Confirm First — Do Not Gamble", "amber");
  }
  return badge("Blocked by Hard Constraint", "red");
}

function trackStatusBadge(status: TrackStatus): string {
  if (status === "RECOMMENDED") return badge("RECOMMENDED", "green");
  if (status === "NEEDS_CONFIRMATION") return badge("CONFIRM FIRST", "amber");
  if (status === "DISABLED_INSUFFICIENT_SHARED_MEMORY") {
    return badge("GATED · 0 SHARED MEMORIES", "slate");
  }
  if (status === "DISABLED_CONSTRAINT_CONFLICT") {
    return badge("DEPRIORITIZED · LACKS NOTHING", "slate");
  }
  return badge(status, "red");
}

function recipientPillsHtml(recipients: RecipientProfile[], selectedId: string): string {
  return `<div class="pill-bar" role="group" aria-label="Select Recipient">
    ${recipients
      .map((r) => {
        const active = r.id === selectedId ? "active" : "";
        return `<button type="button" class="pill-btn ${active}" data-select-recipient="${esc(r.id)}">${esc(r.name)}</button>`;
      })
      .join("")}
  </div>`;
}

function renderLeadTimeChart(occasions: OccasionContext[]): string {
  const width = 560;
  const rowH = 34;
  const height = occasions.length * rowH + 34;
  const maxDays = Math.max(21, ...occasions.map((o) => o.days_until_occasion));

  const rows = occasions
    .map((occ, idx) => {
      const y = 18 + idx * rowH;
      const barW = Math.max(12, Math.round((occ.days_until_occasion / maxDays) * 320));
      const customOk = occ.days_until_occasion >= 7;
      const fill = customOk ? "var(--green)" : "var(--amber)";
      return `
        <text x="8" y="${y + 16}" font-size="11.5" fill="var(--text)" font-weight="600">${esc(occ.title)} (${esc(occ.recipient_id.replace("p_", ""))})</text>
        <rect x="200" y="${y + 4}" width="${barW}" height="16" rx="4" fill="${fill}" opacity="0.88" />
        <text x="${208 + barW}" y="${y + 16}" font-size="11" fill="var(--muted)" font-weight="600">${occ.days_until_occasion}d (${customOk ? "Custom OK" : "Card/Fast Only"})</text>
      `;
    })
    .join("");

  // 7-day custom fabrication cutoff line
  const cutoffX = 200 + Math.round((7 / maxDays) * 320);

  return `<svg class="svg-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Occasion lead-time feasibility">
    <line x1="${cutoffX}" y1="8" x2="${cutoffX}" y2="${height - 18}" stroke="var(--red)" stroke-dasharray="4 3" stroke-width="1.5" />
    <text x="${cutoffX + 4}" y="13" font-size="10" fill="var(--red)" font-weight="700">7d Custom Cutoff</text>
    ${rows}
  </svg>`;
}
