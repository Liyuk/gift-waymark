const ZODIAC_RE =
  /(?:\b(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|zodiac|horoscope|astrology|birth\s+animal)\b|白羊座?|金牛座?|双子座?|巨蟹座?|狮子座?|处女座?|天秤座?|天蝎座?|射手座?|摩羯座?|水瓶座?|双鱼座?|星座|生肖|属相)/i;

const GENDER_RE =
  /(?:\b(?:female|male|woman|women|man|men|girl|girls|boy|boys|for\s+her|for\s+him|ladies|gentlemen|girlfriend\s+type|boyfriend\s+type)\b|女生|男生|女性|男性|直男|女神|送女生|送男生)/i;

const JOB_RE =
  /(?:\b(?:software\s+engineer|staff\s+engineer|engineer|programmer|developer|coder|designer|product\s+manager|tech\s+lead|executive|boss|doctor|nurse|lawyer|accountant|teacher|consultant)\b|程序员|工程师|设计师|产品经理|技术负责人|老板|医生|护士|律师)/i;

const CAUSAL_RE =
  /(?:\b(?:because|since|therefore|so\s+buy|so\s+get|typical|must\s+like|probably\s+likes|assumed|guessed|for\s+a)\b|->|=>|因为|所以|适合|肯定喜欢|猜)/i;

const PRICE_RE =
  /(?:\b(?:more\s+expensive|expensive\s+means|price\s+equals|buy\s+luxury|luxury\s+proves|at\s+least\s+\$?\d+\s+to\s+show)\b|买贵的|贵就代表用心|越贵越好|价格代表心意)/i;

const SPECULATIVE_ZODIAC_ATTR_RE =
  /(?:\b(?:scent|perfume|fragrance|candle|shade|personality|vibe|aura|color\s+for)\b|气味|香水|香薰|色号|性格)/i;

const EXPERIENCE_KEYWORDS = [
  "concert",
  "music",
  "ramen",
  "meal",
  "dinner",
  "walk",
  "tea house",
  "museum",
  "exhibition",
  "theater",
  "hot spring",
  "massage",
  "bouldering",
  "coffee",
  "trip",
];

const CATEGORY_ALIASES: Record<string, string> = {
  tea: "food_and_tea",
  tea_coffee: "food_and_tea",
  snacks: "food_and_tea",
  snacks_drinks: "food_and_tea",
  flowers: "flowers_bouquet",
  flowers_allergy: "flowers_bouquet",
  dietary_and_supplements: "health_supplements",
  non_drinker_and_policy: "wine_alcohol",
  music_concerts: "non_refundable_experience",
  experience_hobby: "non_refundable_experience",
  books: "books_decor",
  home_utility: "everyday_utility_low_risk",
  health_relaxation: "health_relaxation_utility",
  hobby_motif: "everyday_utility_low_risk",
};

function resolveCategory(category: string, catalog: RiskCatalogSpec[]): string {
  if (catalog.some((c) => c.category === category)) return category;
  return CATEGORY_ALIASES[category] ?? "everyday_utility_low_risk";
}

function lintClueTs(
  statement: string,
  tier: EpistemicTier,
  sourceContext = "",
  explicitPersonalMotif = false,
): StereotypeLintResult {
  const combined = `${statement} ${sourceContext}`.trim();
  const codes: string[] = [];
  const reasons: string[] = [];

  if (GENDER_RE.test(combined)) {
    codes.push("STEREOTYPE_GENDER_PROXY");
    reasons.push(
      "Uses gender/demographic bucket (e.g. female/male/for her) instead of an individual habit or confirmed wish.",
    );
  }

  if (ZODIAC_RE.test(combined)) {
    const motifOk =
      explicitPersonalMotif &&
      (tier === "ConfirmedLiked" || tier === "ObservedInUse") &&
      !SPECULATIVE_ZODIAC_ATTR_RE.test(combined) &&
      !CAUSAL_RE.test(combined);
    if (!motifOk) {
      codes.push("STEREOTYPE_ZODIAC_PROXY");
      reasons.push(
        "Uses zodiac/astrology/birth-animal as a preference proxy. Allowed only when explicitly observed/confirmed as a personal collectible motif.",
      );
    }
  }

  if (JOB_RE.test(combined)) {
    const isConstraint = tier === "HardConstraint";
    const looksStereotype =
      tier === "UnverifiedGuess" ||
      tier === "MentionedWish" ||
      CAUSAL_RE.test(combined) ||
      statement.trim().split(/\s+/).length <= 5;
    if (!isConstraint && looksStereotype) {
      codes.push("STEREOTYPE_JOB_TITLE_PROXY");
      reasons.push(
        "Infers gift taste from job title/role alone. Record an observed personal tool/habit instead.",
      );
    }
  }

  if (PRICE_RE.test(combined)) {
    codes.push("STEREOTYPE_PRICE_PROXY");
    reasons.push(
      "Treats higher price tag as proof of thoughtfulness. Set a comfortable budget cap first.",
    );
  }

  const blocked = codes.length > 0;
  return {
    passed: !blocked,
    blocked,
    violation_codes: codes,
    reasons,
    remediation: blocked
      ? "Replace demographic/stereotype proxy with a verified personal clue (ObservedInUse / ConfirmedLiked) or ask one targeted clarifying question."
      : "Passed: clue reflects individual evidence rather than demographic or price stereotyping.",
  };
}

function evaluateRiskTs(
  category: string,
  clues: ClueEntry[],
  catalog: RiskCatalogSpec[],
  recipient: RecipientProfile,
  memories: SharedMemoryAnchor[],
  occasion: OccasionContext,
  pastGifts: PastGiftRecord[],
  estimatedCostCents?: number,
): RiskAssessment {
  const canonical = resolveCategory(category, catalog);
  const spec = catalog.find((c) => c.category === canonical) ?? catalog[catalog.length - 1];

  const relevant = clues.filter(
    (c) => resolveCategory(c.category, catalog) === canonical || c.category === category,
  );
  const supportingIds: string[] = [];
  const gates: string[] = [];
  const missing: string[] = [];
  const logistics: string[] = [
    `Returnability: ${spec.returnability}`,
    `Burden note: ${spec.burden_note}`,
  ];

  for (const clue of clues) {
    const textLower = `${clue.category} ${clue.statement}`.toLowerCase();
    const isConstraint =
      clue.epistemic_tier === "HardConstraint" ||
      clue.polarity === "avoids" ||
      clue.polarity === "hard_constraint";
    if (!isConstraint) continue;
    const direct = resolveCategory(clue.category, catalog) === canonical || clue.category === category;
    const kwMatch = spec.constraint_keywords.some((kw) => textLower.includes(kw));
    if (direct || kwMatch) {
      if (clue.category.includes("workplace") && canonical !== "wine_alcohol") continue;
      if (!gates.includes("HARD_CONSTRAINT_CONFLICT")) gates.push("HARD_CONSTRAINT_CONFLICT");
      supportingIds.push(clue.id);
      missing.push(`Blocked by constraint [${clue.id}]: ${clue.statement}`);
    }
  }

  const verified = relevant.filter(
    (c) =>
      !c.lint_flagged &&
      (c.polarity === "likes" || c.polarity === "lacks") &&
      (c.epistemic_tier === "ConfirmedLiked" || c.epistemic_tier === "ObservedInUse"),
  );
  const verifiedExact = verified.filter((c) => c.exact_spec_verified);
  const guesses = relevant.filter(
    (c) => c.epistemic_tier === "UnverifiedGuess" || c.epistemic_tier === "MentionedWish" || c.lint_flagged,
  );

  for (const vc of verified) {
    if (!supportingIds.includes(vc.id)) supportingIds.push(vc.id);
  }

  if (spec.sensitivity_tier === "High-Gate") {
    if (verifiedExact.length === 0) {
      gates.push("MISSING_EXACT_SPEC");
      missing.push(
        `${spec.label} requires an exact verified spec (ConfirmedLiked or ObservedInUse with exact_spec_verified=true).`,
      );
      if (guesses.some((g) => g.epistemic_tier === "UnverifiedGuess")) {
        gates.push("UNVERIFIED_GUESS_ONLY");
        missing.push("Current clue is only an UnverifiedGuess — do not gamble.");
      } else if (guesses.some((g) => g.epistemic_tier === "MentionedWish")) {
        missing.push("Casually mentioned/co-browsed item still requires exact spec confirmation.");
      }
    }
  } else if (spec.sensitivity_tier === "Moderate") {
    if (verified.length === 0) {
      gates.push("PREFERENCE_UNCONFIRMED");
      missing.push(
        `No ConfirmedLiked or ObservedInUse clue exists yet for ${spec.label}; confirm taste/restrictions before buying.`,
      );
    }
  }

  if (canonical === "custom_display_keepsake") {
    if (memories.length === 0) {
      gates.push("INSUFFICIENT_SHARED_MEMORY");
      missing.push("Zero SharedMemoryAnchor records exist — cannot justify a custom keepsake.");
    } else if (memories.every((m) => m.display_consent !== "yes")) {
      gates.push("DISPLAY_CONSENT_UNKNOWN");
      missing.push("No memory anchor has display_consent='yes'; keep personalization private.");
    }
  }

  for (const pg of pastGifts) {
    if (resolveCategory(pg.category, catalog) === canonical || pg.category === category) {
      if (pg.outcome === "missed" || pg.outcome === "returned_or_unused") {
        gates.push("PAST_GIFT_MISSED_CATEGORY");
        missing.push(`Past gift '${pg.title}' (${pg.given_date}) missed: ${pg.retro_adjust_next_time}`);
      } else {
        logistics.push(`Recent past gift (${pg.given_date}): '${pg.title}' — avoid repeating exact item.`);
      }
    }
  }

  if (spec.estimated_lead_days > occasion.days_until_occasion) {
    gates.push("DEADLINE_EXCEEDS_LEAD_TIME");
    missing.push(
      `Estimated lead time (${spec.estimated_lead_days}d) exceeds days remaining (${occasion.days_until_occasion}d).`,
    );
  }
  if (estimatedCostCents !== undefined && estimatedCostCents > occasion.budget_cap_cents) {
    gates.push("BUDGET_EXCEEDED");
    missing.push("Estimated cost exceeds declared occasion budget cap.");
  }
  if (recipient.workplace_policy_limit_cents !== null) {
    if (estimatedCostCents !== undefined && estimatedCostCents > recipient.workplace_policy_limit_cents) {
      gates.push("WORKPLACE_POLICY_EXCEEDED");
      missing.push(`Exceeds workplace compliance limit (${recipient.workplace_policy_note ?? "verify cap"}).`);
    } else {
      logistics.push(`Workplace policy reminder: ${recipient.workplace_policy_note ?? "verify policy"}`);
    }
  }

  const uniqueGates = Array.from(new Set(gates));
  const decision: RiskDecision =
    uniqueGates.includes("HARD_CONSTRAINT_CONFLICT")
      ? "Blocked by Hard Constraint"
      : uniqueGates.length > 0
        ? "Confirm First — Do Not Gamble"
        : "Safe to Buy";

  return {
    category: canonical,
    category_label: spec.label,
    sensitivity_tier: spec.sensitivity_tier,
    decision,
    triggered_gates: uniqueGates,
    supporting_clue_ids: Array.from(new Set(supportingIds)),
    missing_confirmations: Array.from(new Set(missing)),
    confirmation_questions: [spec.confirmation_question],
    surprise_preserving_fallbacks: [...spec.surprise_fallbacks],
    logistics_notes: logistics,
    estimated_lead_days: spec.estimated_lead_days,
  };
}

function isExperienceClue(c: ClueEntry): boolean {
  const text = `${c.category} ${c.statement}`.toLowerCase();
  return EXPERIENCE_KEYWORDS.some((kw) => text.includes(kw));
}

function computeLivePlan(state: WorkbenchState, recipientId: string): GiftPlan {
  const basePlan = state.bundle.plans[recipientId];
  const recipient = state.bundle.recipients.find((r) => r.id === recipientId)!;
  const clues = state.cluesByRecipient[recipientId] ?? [];
  const memories = state.memoriesByRecipient[recipientId] ?? [];
  const pastGifts = state.pastGiftsByRecipient[recipientId] ?? [];
  const catalog = state.bundle.risk_catalog;

  const baseOcc = basePlan.occasion;
  const requestedCap = state.budgetOverridesCents[recipientId] ?? baseOcc.budget_cap_cents;
  const daysUntil = state.daysOverrides[recipientId] ?? baseOcc.days_until_occasion;

  const occasion: OccasionContext = {
    ...baseOcc,
    budget_cap_cents: requestedCap,
    days_until_occasion: daysUntil,
    budget_cap_formatted: fmtCents(requestedCap, baseOcc.currency),
  };

  let effectiveCap = requestedCap;
  let policyWarning: string | null = null;
  if (recipient.workplace_policy_limit_cents !== null && requestedCap > recipient.workplace_policy_limit_cents) {
    effectiveCap = recipient.workplace_policy_limit_cents;
    policyWarning = `Requested budget (${fmtCents(requestedCap)}) exceeds workplace compliance limit (${fmtCents(recipient.workplace_policy_limit_cents)}: ${recipient.workplace_policy_note ?? "verify cap"}).`;
  }

  // Evaluate Generic Track + Risk Reports
  const positiveClues = clues.filter((c) => c.polarity === "likes" || c.polarity === "lacks");
  const riskReports: RiskAssessment[] = [];
  const seenCats = new Set<string>();
  const safeCandidates: Array<{ clue: ClueEntry; ra: RiskAssessment }> = [];
  const gatedCandidates: Array<{ clue: ClueEntry; ra: RiskAssessment }> = [];

  for (const clue of positiveClues) {
    const canonical = resolveCategory(clue.category, catalog);
    if (seenCats.has(canonical) && !clue.exact_spec_verified) continue;
    seenCats.add(canonical);
    const estCost = Math.min(effectiveCap, Math.max(2000, Math.floor(effectiveCap / 2)));
    const ra = evaluateRiskTs(clue.category, clues, catalog, recipient, memories, occasion, pastGifts, estCost);
    ra.lint_blocked = clue.lint_flagged;
    riskReports.push(ra);
    if (!clue.lint_flagged && ra.decision === "Safe to Buy") {
      safeCandidates.push({ clue, ra });
    } else {
      gatedCandidates.push({ clue, ra });
    }
  }

  let genericSafe = safeCandidates.filter((p) => !isExperienceClue(p.clue));
  if (genericSafe.length === 0 && safeCandidates.length > 0) genericSafe = safeCandidates;

  const clutterConstraints = clues.filter(
    (c) =>
      c.epistemic_tier === "HardConstraint" &&
      ["clutter", "minimalist", "figurine", "transit", "subway"].some((w) =>
        c.statement.toLowerCase().includes(w),
      ),
  );

  const genericBlocking: string[] = [];
  if (policyWarning) genericBlocking.push(policyWarning);
  const genericConfirmQs: string[] = [];
  const genericPivots: string[] = [];
  for (const { clue, ra } of gatedCandidates) {
    if (clue.lint_flagged) {
      genericBlocking.push(`Anti-stereotype lint blocked clue [${clue.id}]: ${clue.lint_reasons.join(" ")}`);
      continue;
    }
    genericBlocking.push(
      `[${clue.id}] (${clue.category}) -> ${ra.decision}: ${ra.missing_confirmations[0] ?? "Needs confirmation"}`,
    );
    for (const q of ra.confirmation_questions) if (!genericConfirmQs.includes(q)) genericConfirmQs.push(q);
    for (const p of ra.surprise_preserving_fallbacks) if (!genericPivots.includes(p)) genericPivots.push(p);
  }

  let genericTrack: TrackRecommendation;
  if (genericSafe.length > 0 && !(recipient.lacks_nothing && clutterConstraints.length > 0)) {
    const best = genericSafe[0];
    const canonical = resolveCategory(best.clue.category, catalog);
    const catSpec = catalog.find((c) => c.category === canonical) ?? catalog[catalog.length - 1];
    const estCost =
      effectiveCap < 1500
        ? effectiveCap
        : Math.min(effectiveCap, Math.max(2200, Math.floor((effectiveCap * 0.65) / 100) * 100));
    const deadlineOk = best.ra.estimated_lead_days <= daysUntil;
    genericTrack = {
      track: "generic",
      title: "Track 1 · Generic (Everyday Fit)",
      status: deadlineOk ? "RECOMMENDED" : "DISABLED_DEADLINE_INFEASIBLE",
      category: canonical,
      direction_summary: `Single focused ${catSpec.label.toLowerCase()} pick grounded in [${best.clue.id}]: ${best.clue.statement}`,
      why_this_fits: `Backed by verified evidence [${best.clue.id}] (${best.clue.source_context}). Low return friction and zero blind guessing.`,
      selection_criteria: [
        `Anchor strictly to verified clue [${best.clue.id}] (${best.clue.epistemic_tier}).`,
        "Keep to one intentional item — avoid padded multi-item gift packs.",
        `Stay within total cap (${fmtCents(effectiveCap)} incl. shipping/tax).`,
        "Offline anti-fabrication check: verify local stock, return window, and exact delivery date before purchase.",
      ],
      cited_clue_ids: [best.clue.id],
      cited_memory_ids: [],
      estimated_cost_cents: estCost,
      estimated_cost_formatted: fmtCents(estCost, occasion.currency),
      within_budget_cap: estCost <= requestedCap,
      lead_days_required: best.ra.estimated_lead_days,
      deadline_feasible: deadlineOk,
      blocking_reasons: genericBlocking,
      confirmation_questions: genericConfirmQs.slice(0, 2),
      surprise_preserving_pivots: genericPivots.slice(0, 2),
      opt_out_clause: null,
      unverified_commerce_omitted: true,
    };
  } else {
    const lacksDeprioritized = recipient.lacks_nothing && clutterConstraints.length > 0;
    if (lacksDeprioritized) {
      genericBlocking.unshift(
        `Recipient has lacks_nothing=true plus space constraint [${clutterConstraints[0].id}] — physical generic items deprioritized in favor of Track 3 (Experience).`,
      );
    }
    const estCost = lacksDeprioritized ? 0 : Math.min(effectiveCap, 3500);
    genericTrack = {
      track: "generic",
      title: "Track 1 · Generic (Everyday Fit)",
      status: lacksDeprioritized ? "DISABLED_CONSTRAINT_CONFLICT" : "NEEDS_CONFIRMATION",
      category: "everyday_utility_low_risk",
      direction_summary: lacksDeprioritized
        ? "Physical generic items deprioritized (recipient lacks nothing & dislikes clutter)."
        : "No High-Gate-safe everyday item verified yet — confirm preference before buying.",
      why_this_fits: lacksDeprioritized
        ? "Avoid adding unwanted objects when a recipient already owns what they need and guards home space."
        : "Candidate physical categories either lack exact verified specs or carry hard constraints.",
      selection_criteria: [
        "Do not buy blind into High-Gate categories (shade, scent, sizing, lenses, supplements).",
        "Ask one targeted confirmation question or pair a simple handwritten card with a lightweight consumable.",
      ],
      cited_clue_ids: gatedCandidates.slice(0, 2).map((g) => g.clue.id),
      cited_memory_ids: [],
      estimated_cost_cents: estCost,
      estimated_cost_formatted: fmtCents(estCost, occasion.currency),
      within_budget_cap: estCost <= requestedCap,
      lead_days_required: 2,
      deadline_feasible: 2 <= daysUntil,
      blocking_reasons: genericBlocking,
      confirmation_questions: genericConfirmQs.slice(0, 2),
      surprise_preserving_pivots: genericPivots.slice(0, 2),
      opt_out_clause: null,
      unverified_commerce_omitted: true,
    };
  }

  // Evaluate Custom Track (Hard-gated on >=1 SharedMemoryAnchor!)
  let customTrack: TrackRecommendation;
  if (memories.length === 0) {
    const reasons = [
      "INSUFFICIENT_SHARED_MEMORY: Zero SharedMemoryAnchor records exist for this recipient.",
      "Custom track is hard-gated so the planner never invents sentimental stories or hollow engraved trinkets.",
    ];
    if (policyWarning) reasons.push(policyWarning);
    customTrack = {
      track: "custom",
      title: "Track 2 · Custom ('Why This Specific One')",
      status: "DISABLED_INSUFFICIENT_SHARED_MEMORY",
      category: "custom_display_keepsake",
      direction_summary: "Disabled — zero shared two-person memory anchors recorded.",
      why_this_fits:
        "Without genuine shared history between giver and recipient, customization degrades into generic merchandise.",
      selection_criteria: [
        "Add at least one verified SharedMemoryAnchor (trip stub, shared photo, postcard, inside joke) in Tab 2 to unlock custom ideas.",
        "Use Track 1 (Generic) or a brief sincere thank-you card instead.",
      ],
      cited_clue_ids: [],
      cited_memory_ids: [],
      estimated_cost_cents: 0,
      estimated_cost_formatted: fmtCents(0, occasion.currency),
      within_budget_cap: true,
      lead_days_required: 0,
      deadline_feasible: true,
      blocking_reasons: reasons,
      confirmation_questions: [],
      surprise_preserving_pivots: [
        "Stick to a grounded handwritten card thanking them specifically without fabricated nostalgia.",
      ],
      opt_out_clause: null,
      unverified_commerce_omitted: true,
    };
  } else {
    const publicAnchors = memories.filter((m) => m.display_consent === "yes");
    const privateAnchors = memories.filter((m) => m.display_consent === "private_only");
    const chosen = publicAnchors[0] ?? memories[0];
    const canPhysical =
      publicAnchors.length > 0 &&
      clutterConstraints.length === 0 &&
      daysUntil >= 7 &&
      effectiveCap >= 2500;
    const customBlocking: string[] = [];
    if (policyWarning) customBlocking.push(policyWarning);
    for (const pa of privateAnchors) {
      customBlocking.push(
        `Memory ${pa.id} is private_only — do not turn into a wall display; keep inside a private card or small album.`,
      );
    }
    if (clutterConstraints.length > 0) {
      customBlocking.push(
        `Clutter constraint [${clutterConstraints[0].id}] restricts keepsake to flat paper/digital artifact.`,
      );
    }
    if (publicAnchors.length > 0 && daysUntil < 7) {
      customBlocking.push(
        `Physical custom fabrication needs 7+ days (${daysUntil}d remaining) — shifted to zero-delay flat/card format.`,
      );
    }

    const estCost = canPhysical
      ? Math.min(effectiveCap, Math.max(2800, Math.floor((effectiveCap * 0.45) / 100) * 100))
      : Math.min(effectiveCap, 1800);
    const leadDays = canPhysical ? 7 : 1;

    customTrack = {
      track: "custom",
      title: "Track 2 · Custom ('Why This Specific One')",
      status: "RECOMMENDED",
      category: "custom_display_keepsake",
      direction_summary: canPhysical
        ? `Custom memory piece anchored to [${chosen.id}] (${chosen.event_date} · ${chosen.place_or_artifact}): curated city map print, mini trip booklet, or pressed ticket-stub keepsake.`
        : `Low-footprint private keepsake built from [${chosen.id}] (${chosen.place_or_artifact}): handwritten letter + curated printed ticket/photo page.`,
      why_this_fits: `Unlocked by ${memories.length} verified SharedMemoryAnchor(s) — carries real two-person context rather than generic personalization.`,
      selection_criteria: canPhysical
        ? [
            `Build directly from real memory [${chosen.id}] (${chosen.summary}) — do not invent extra backstory.`,
            "Respect display_consent='yes' and keep scale restrained.",
            `Verify turnaround cutoff and keep custom item + shipping <= ${fmtCents(effectiveCap)}.`,
          ]
        : [
            `Use authentic anchor [${chosen.id}] (${chosen.summary}) inside a flat keepsake respecting private_only / no-clutter bounds.`,
            "Zero shipping delay risk: printable locally or handwritten before the occasion.",
          ],
      cited_clue_ids: clutterConstraints.slice(0, 1).map((c) => c.id),
      cited_memory_ids: [chosen.id],
      estimated_cost_cents: estCost,
      estimated_cost_formatted: fmtCents(estCost, occasion.currency),
      within_budget_cap: estCost <= requestedCap,
      lead_days_required: leadDays,
      deadline_feasible: leadDays <= daysUntil,
      blocking_reasons: customBlocking,
      confirmation_questions: canPhysical
        ? ["Confirm custom turnaround window before committing to non-returnable production."]
        : clutterConstraints.length === 0
          ? ["Would you rather keep this memory tucked into a private album/letter or out on a shelf?"]
          : [],
      surprise_preserving_pivots: [
        "If print lead time slips, deliver an annotated ticket-stub card on the day and assemble the print together afterward.",
      ],
      opt_out_clause: null,
      unverified_commerce_omitted: true,
    };
  }

  // Evaluate Experience Track
  const verifiedExp = clues.filter(
    (c) =>
      !c.lint_flagged &&
      c.polarity === "likes" &&
      (c.epistemic_tier === "ConfirmedLiked" || c.epistemic_tier === "ObservedInUse") &&
      isExperienceClue(c),
  );
  const mentionedExp = clues.filter(
    (c) =>
      !c.lint_flagged &&
      c.polarity === "likes" &&
      (c.epistemic_tier === "MentionedWish" || c.epistemic_tier === "UnverifiedGuess") &&
      isExperienceClue(c),
  );
  const optOut =
    "Mandatory Opt-Out & Swap Room: Keep reservations refundable/flexible and include an explicit note — 'No fixed tickets locked yet; pick whichever day feels restorative, or swap freely for a quiet coffee/walk.'";
  const expBlocking: string[] = [];
  if (policyWarning) expBlocking.push(policyWarning);

  let expTrack: TrackRecommendation;
  if (verifiedExp.length > 0) {
    const anchor = verifiedExp[0];
    let estCost = Math.min(effectiveCap, Math.max(2500, Math.floor((effectiveCap * 0.75) / 100) * 100));
    if ((recipient.relationship === "colleague" || recipient.relationship === "tech_mentor") && effectiveCap <= 5000) {
      estCost = Math.min(effectiveCap, 3000);
    }
    if (mentionedExp.length > 0) {
      expBlocking.push(
        `Do not swap in casually mentioned activity [${mentionedExp[0].id}] (${mentionedExp[0].statement}) without confirming sustained interest.`,
      );
    }
    expTrack = {
      track: "experience",
      title: "Track 3 · Experience ('When They Lack Nothing')",
      status: "RECOMMENDED",
      category: "non_refundable_experience",
      direction_summary: `Flexible shared-time invitation anchored to [${anchor.id}]: ${anchor.statement}`,
      why_this_fits: recipient.lacks_nothing
        ? "Gifts shared, unhurried time instead of adding objects — ideal when the recipient lacks nothing or guards home space."
        : "Balances object gifts with a verified shared activity and full calendar flexibility.",
      selection_criteria: [
        `Confirmed recipient interest via [${anchor.id}] — never disguise a giver-only hobby as their gift.`,
        `Total outing cost (tickets + meal + transit) capped strictly <= ${fmtCents(effectiveCap)}.`,
        "Do not buy non-refundable fixed-date tickets until schedule is mutually confirmed.",
      ],
      cited_clue_ids: [anchor.id],
      cited_memory_ids: [],
      estimated_cost_cents: estCost,
      estimated_cost_formatted: fmtCents(estCost, occasion.currency),
      within_budget_cap: estCost <= requestedCap,
      lead_days_required: 1,
      deadline_feasible: 1 <= daysUntil,
      blocking_reasons: expBlocking,
      confirmation_questions: [
        "Offer two low-key weekend windows first rather than locking a non-refundable booking.",
      ],
      surprise_preserving_pivots: [
        "Wrap a simple invitation card listing 2 flexible options + an explicit swap/decline escape hatch.",
      ],
      opt_out_clause: optOut,
      unverified_commerce_omitted: true,
    };
  } else {
    expBlocking.push(
      "No ConfirmedLiked/ObservedInUse experience clue exists — confirm recipient genuinely wants this activity before planning.",
    );
    const estCost = Math.min(effectiveCap, 3000);
    expTrack = {
      track: "experience",
      title: "Track 3 · Experience ('When They Lack Nothing')",
      status: "NEEDS_CONFIRMATION",
      category: "non_refundable_experience",
      direction_summary:
        "Low-key coffee/tea or casual meal invitation pending explicit interest & schedule confirmation.",
      why_this_fits:
        "Prevents booking an unwanted outing or obligating a colleague/acquaintance to spend extra personal time.",
      selection_criteria: [
        "Verify recipient actually enjoys an outing vs. preferring a solo/lightweight desk treat.",
        `Keep all costs <= ${fmtCents(effectiveCap)} with zero reciprocity obligation.`,
      ],
      cited_clue_ids: mentionedExp.slice(0, 1).map((c) => c.id),
      cited_memory_ids: [],
      estimated_cost_cents: estCost,
      estimated_cost_formatted: fmtCents(estCost, occasion.currency),
      within_budget_cap: estCost <= requestedCap,
      lead_days_required: 1,
      deadline_feasible: 1 <= daysUntil,
      blocking_reasons: expBlocking,
      confirmation_questions: [
        "Would you enjoy grabbing a relaxed coffee/tea next week, or is a small desk treat easier during this busy stretch?",
      ],
      surprise_preserving_pivots: [
        "If relationship is light/workplace, skip personal outings and offer a small verified consumable + card instead.",
      ],
      opt_out_clause: optOut,
      unverified_commerce_omitted: true,
    };
  }

  const tracks = [genericTrack, customTrack, expTrack];
  const clarifyingQs: string[] = [];
  for (const ra of riskReports) {
    if (ra.lint_blocked) continue;
    if (ra.decision === "Confirm First — Do Not Gamble") {
      for (const q of ra.confirmation_questions) if (!clarifyingQs.includes(q)) clarifyingQs.push(q);
    }
  }
  for (const t of tracks) {
    if (t.status === "RECOMMENDED" || t.status === "NEEDS_CONFIRMATION") {
      for (const q of t.confirmation_questions) if (!clarifyingQs.includes(q)) clarifyingQs.push(q);
    }
  }

  // Grounded Card Draft
  const verifiedPos = clues.filter(
    (c) =>
      !c.lint_flagged &&
      c.polarity === "likes" &&
      (c.epistemic_tier === "ConfirmedLiked" || c.epistemic_tier === "ObservedInUse"),
  );
  const citedClueIds: string[] = [];
  const citedMemIds: string[] = [];
  let draftText: string;

  if (memories.length > 0) {
    const m = memories[0];
    citedMemIds.push(m.id);
    if (verifiedPos.length > 0) {
      const vc = verifiedPos[0];
      citedClueIds.push(vc.id);
      draftText = `Happy ${occasion.title}, ${recipient.name}! Still thinking fondly of ${m.place_or_artifact} (${m.event_date}). Kept this focused on something you genuinely enjoy (${vc.statement.toLowerCase()}) — zero pressure to keep or schedule anything on a fixed clock; wishing you an easy, bright week ahead.`;
    } else {
      draftText = `Happy ${occasion.title}, ${recipient.name}! Wanted to mark the day with a small note from ${m.place_or_artifact} (${m.event_date}). No obligations — just glad we've shared that time.`;
    }
  } else if (verifiedPos.length > 0) {
    const vc = verifiedPos[0];
    citedClueIds.push(vc.id);
    draftText =
      recipient.relationship === "tech_mentor" || recipient.relationship === "colleague"
        ? `Thank you for all your thoughtful guidance this year, ${recipient.name}. Picked up a small token aligned with your routine (${vc.statement.toLowerCase()}) — strictly a small thank-you with zero expectations.`
        : `Wishing you a relaxed ${occasion.title}, ${recipient.name}! Kept this simple around what you actually reach for (${vc.statement.toLowerCase()}), with zero rush.`;
  } else {
    draftText = `Wishing you a restful ${occasion.title}, ${recipient.name}. No pressure at all — just wanted to pass along warm wishes and let you pick what feels most useful.`;
  }

  return {
    recipient,
    occasion,
    budget_governance: {
      requested_cap_cents: requestedCap,
      effective_cap_cents: effectiveCap,
      requested_cap_formatted: fmtCents(requestedCap, occasion.currency),
      effective_cap_formatted: fmtCents(effectiveCap, occasion.currency),
      workplace_policy_warning: policyWarning,
      zero_reciprocity_pressure: true,
    },
    tracks,
    risk_assessments: riskReports,
    clarifying_questions: clarifyingQs.slice(0, 3),
    card_note_draft: {
      draft_text: draftText,
      cited_clue_ids: citedClueIds,
      cited_memory_ids: citedMemIds,
      zero_reciprocity_pressure: true,
      grounded_only: true,
    },
    past_gifts: pastGifts,
    anti_fabrication_gate: basePlan.anti_fabrication_gate,
    stereotype_flags: clues.filter((c) => c.lint_flagged),
  };
}
