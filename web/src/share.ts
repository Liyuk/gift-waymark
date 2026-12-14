// Zero-backend viral sharing, URL hash router, interactive modals & 3:4 Canvas PNG generator

function encodeBase64Url(obj: unknown): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url<T>(token: string): T | null {
  try {
    const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function flashButtonLabel(btn: HTMLElement | null, tempText: string): void {
  if (!btn) return;
  const prev = btn.textContent ?? "";
  btn.textContent = tempText;
  setTimeout(() => {
    btn.textContent = prev;
  }, 1300);
}

function buildPlanHashUrl(state: WorkbenchState): string {
  const payload: SharedPlanPayload = {
    v: 1,
    rel: state.matcher.relationship,
    occ: state.matcher.occasion,
    budget: state.matcher.budgetTier,
    days: state.matcher.daysLeft,
    fit: state.matcher.fitNeed,
    mem: state.matcher.hasSharedMemory,
    prefs: state.matcher.preferences,
    limits: state.matcher.hardLimits,
    name: state.matcher.customName.trim() || undefined,
  };
  const base = window.location.href.split("#")[0].split("?")[0];
  return `${base}?tab=matcher&lang=${state.lang}#plan=${encodeBase64Url(payload)}`;
}

function buildProfileHashUrl(lang: Lang, profile: SharedProfilePayload): string {
  const base = window.location.href.split("#")[0].split("?")[0];
  return `${base}?lang=${lang}#profile=${encodeBase64Url(profile)}`;
}

function buildQuizInviteHashUrl(lang: Lang, fromName: string): string {
  const payload: SharedQuizInvitePayload = {
    v: 1,
    from: fromName.trim(),
    lang,
  };
  const base = window.location.href.split("#")[0].split("?")[0];
  return `${base}?lang=${lang}#quiz=${encodeBase64Url(payload)}`;
}

// --- Character-aware CJK + Latin Canvas Text Wrapper with Orphan Guard ---
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split(/\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push("");
      continue;
    }
    const paraLines: string[] = [];
    const chars = Array.from(para);
    let current = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current.length > 0) {
        // If breaking on an ASCII word, try to break at last space
        const lastSpace = current.lastIndexOf(" ");
        if (/[a-zA-Z0-9]/.test(ch) && lastSpace > current.length * 0.45) {
          paraLines.push(current.slice(0, lastSpace));
          current = current.slice(lastSpace + 1) + ch;
        } else {
          paraLines.push(current);
          current = ch;
        }
      } else {
        current = next;
      }
    }
    if (current) paraLines.push(current);

    // 1-2 char CJK orphan-line guard on final line of each paragraph
    if (paraLines.length >= 2) {
      const last = paraLines[paraLines.length - 1];
      const prev = paraLines[paraLines.length - 2];
      const lastChars = Array.from(last.trim());
      const prevChars = Array.from(prev);
      const prevLastChar = prevChars[prevChars.length - 1] ?? "";
      if (
        lastChars.length > 0 &&
        lastChars.length <= 2 &&
        prevChars.length > 6 &&
        !/[a-zA-Z0-9]/.test(prevLastChar)
      ) {
        const pullCount = lastChars.length === 1 && prevChars.length > 8 ? 2 : 1;
        paraLines[paraLines.length - 2] = prevChars.slice(0, prevChars.length - pullCount).join("");
        paraLines[paraLines.length - 1] = prevChars.slice(prevChars.length - pullCount).join("") + last;
      }
    }

    lines.push(...paraLines);
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawRibbonMotif(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Box
  drawRoundedRect(ctx, cx - 24, cy - 10, 48, 34, 6);
  ctx.stroke();
  // Lid
  drawRoundedRect(ctx, cx - 28, cy - 20, 56, 12, 4);
  ctx.stroke();
  // Vertical ribbon
  ctx.beginPath();
  ctx.moveTo(cx, cy - 20);
  ctx.lineTo(cx, cy + 24);
  ctx.stroke();
  // Bow loops
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy - 26, 10, 6, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx + 10, cy - 26, 10, 6, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

interface GiftCardDrawData {
  occasion: string;
  recipientName: string;
  message: string;
  giftTitle: string;
  dateStr: string;
}

interface QuizResultDrawData {
  score: number;
  total: number;
  personaTitle: string;
  personaSub: string;
  tips: string[];
}

function generateShareCardDataUrl(
  style: ShareCardStyle,
  lang: Lang,
  payload: GiftCardDrawData | SharedProfilePayload | CustomFormatSpec[] | QuizResultDrawData,
): string {
  const W = 1080;
  const H = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Warm cream stationery background
  ctx.fillStyle = "#faf6f1";
  ctx.fillRect(0, 0, W, H);

  // Subtle outer frame
  ctx.fillStyle = "#fffdf9";
  drawRoundedRect(ctx, 52, 52, W - 104, H - 104, 28);
  ctx.fill();
  ctx.strokeStyle = "#e8dfd4";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner hairline border
  ctx.strokeStyle = "#eadfd2";
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 76, 76, W - 152, H - 152, 20);
  ctx.stroke();

  const innerX = 128;
  const innerW = W - 256;

  if (style === "gift-card") {
    const data = payload as GiftCardDrawData;
    drawRibbonMotif(ctx, W / 2, 184, "#b94a39");

    ctx.fillStyle = "#b94a39";
    ctx.font = `600 26px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.fillText(
      data.occasion || t(lang, "一点心意", "A Little Note"),
      W / 2,
      264,
    );

    ctx.fillStyle = "#241e1a";
    ctx.font = `700 44px ${FONT_STACK}`;
    ctx.fillText(
      t(lang, `致 ${data.recipientName || "特别的你"}`, `For ${data.recipientName || "You"}`),
      W / 2,
      332,
    );

    // Delicate decorative divider rule above letter
    const drawEditorialDivider = (yPos: number): void => {
      ctx.strokeStyle = "#dfd2c3";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 120, yPos);
      ctx.lineTo(W / 2 - 16, yPos);
      ctx.moveTo(W / 2 + 16, yPos);
      ctx.lineTo(W / 2 + 120, yPos);
      ctx.stroke();

      ctx.fillStyle = "#b94a39";
      ctx.beginPath();
      ctx.arc(W / 2, yPos, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };

    drawEditorialDivider(396);

    // Warm editorial letter panel (ZERO price, ZERO giver hints, ZERO raw catalog titles)
    ctx.fillStyle = "#faf6f1";
    drawRoundedRect(ctx, innerX, 452, innerW, 600, 22);
    ctx.fill();
    ctx.strokeStyle = "#e8dfd4";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#241e1a";
    ctx.font = `500 40px ${FONT_STACK}`;
    ctx.textAlign = "center";
    const msgLines = wrapCanvasText(ctx, data.message, innerW - 120).slice(0, 6);
    const lineHeight = 70;
    const blockHeight = (msgLines.length - 1) * lineHeight;
    let ty = 752 - blockHeight / 2 + 12;
    for (let i = 0; i < msgLines.length; i++) {
      ctx.fillText(msgLines[i], W / 2, ty);
      ty += lineHeight;
    }

    // Delicate decorative divider rule below letter
    drawEditorialDivider(1112);

    // Subtle warm footer (ZERO price & ZERO giver hints)
    ctx.fillStyle = "#6e6259";
    ctx.font = `500 24px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.fillText(
      t(lang, `一份认真挑过的心意 · ${data.dateStr}`, `Chosen with care · ${data.dateStr}`),
      W / 2,
      1210,
    );

    ctx.fillStyle = "#9c8f85";
    ctx.font = `500 20px ${FONT_STACK}`;
    ctx.fillText(t(lang, "送礼路标 · Gift Waymark", "Gift Waymark"), W / 2, 1286);
  } else if (style === "profile-card") {
    const prof = payload as SharedProfilePayload;
    ctx.fillStyle = "#b94a39";
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.fillText(t(lang, "防踩雷送礼说明书", "GIFTING GUIDE · NO GUESSWORK"), innerX, 152);

    ctx.fillStyle = "#241e1a";
    ctx.font = `700 46px ${FONT_STACK}`;
    ctx.fillText(
      t(lang, `${prof.name || "我"} 的送礼偏好卡`, `${prof.name || "My"} Gifting Guide`),
      innerX,
      222,
    );

    let y = 278;
    const drawSection = (
      title: string,
      bg: string,
      accent: string,
      items: string[],
    ): void => {
      const boxH = Math.max(150, 76 + items.length * 46);
      ctx.fillStyle = bg;
      drawRoundedRect(ctx, innerX, y, innerW, boxH, 18);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = `700 25px ${FONT_STACK}`;
      ctx.fillText(title, innerX + 32, y + 48);

      ctx.fillStyle = "#241e1a";
      ctx.font = `500 26px ${FONT_STACK}`;
      let iy = y + 96;
      for (const item of items.slice(0, 4)) {
        const lines = wrapCanvasText(ctx, `• ${item}`, innerW - 64);
        ctx.fillText(lines[0] ?? "", innerX + 32, iy);
        iy += 44;
      }
      y += boxH + 24;
    };

    const likeItems: string[] = [];
    if (prof.drinkVibe) likeItems.push(prof.drinkVibe);
    if (prof.metalStyle) likeItems.push(prof.metalStyle);
    for (const pId of prof.prefs) {
      const found = PREFERENCE_OPTIONS.find((x) => x.id === pId);
      if (found) likeItems.push(t(lang, found.zh, found.en));
    }
    if (likeItems.length === 0) {
      likeItems.push(t(lang, "一杯好喝的饮品或一段轻松的见面时间", "A favorite drink or unhurried time together"));
    }

    const limitItems = prof.limits
      .map((lId) => {
        const found = HARD_LIMIT_OPTIONS.find((x) => x.id === lId);
        return found ? t(lang, found.zh, found.en) : "";
      })
      .filter(Boolean);
    if (prof.note.trim()) limitItems.push(prof.note.trim());
    if (limitItems.length === 0) {
      limitItems.push(t(lang, "粉底色号、香水和尺码买前先问一句就稳", "Just ask first for shades, scents, or sizing"));
    }

    const safePicks = [
      t(lang, "平时爱喝的茶/咖啡豆或小零食", "Favorite tea, coffee beans, or snacks"),
      t(lang, "写满真话的手写卡片 + 实用小物", "Sincere handwritten note + useful everyday pick"),
      t(lang, "一起吃顿舒服的饭或看场演出", "An unhurried meal or show together"),
    ];

    drawSection(t(lang, "💚 收到会很开心", "💚 Always Happy to Receive"), "#eef7f2", "#2b7a52", likeItems);
    drawSection(t(lang, "🚫 请帮我避开", "🚫 Please Skip These"), "#fef2f2", "#b91c1c", limitItems);
    drawSection(t(lang, "✨ 闭眼送也不出错", "✨ Safe Everyday Picks"), "#fdf0ed", "#b94a39", safePicks);

    ctx.fillStyle = "#6e6259";
    ctx.font = `500 22px ${FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.fillText(
      t(lang, "先看人再挑礼 · liyuk.github.io/gift-waymark", "Person-first gifting · liyuk.github.io/gift-waymark"),
      innerX,
      1316,
    );
  } else if (style === "custom-guide") {
    const formats = payload as CustomFormatSpec[];
    ctx.fillStyle = "#b94a39";
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.textAlign = "left";
    ctx.fillText(t(lang, "定制礼物避坑图鉴", "CUSTOM GIFT LEAD-TIME GUIDE"), innerX, 152);

    ctx.fillStyle = "#241e1a";
    ctx.font = `700 42px ${FONT_STACK}`;
    ctx.fillText(t(lang, "17 种定制礼物成本与工期", "17 Custom Formats: Cost & Lead Time"), innerX, 214);

    const tiers: Array<{ title: string; bg: string; color: string; items: CustomFormatSpec[] }> = [
      {
        title: t(lang, "🟢 当天就能搞定（0–1 天）", "🟢 Same-Day Rescue (0–1d)"),
        bg: "#eef7f2",
        color: "#2b7a52",
        items: formats.filter((f) => f.lead_tier === "same_day"),
      },
      {
        title: t(lang, "🟡 提前 3–5 天最稳妥", "🟡 3–5 Days Ahead"),
        bg: "#fef6ea",
        color: "#b4690e",
        items: formats.filter((f) => f.lead_tier === "3_5_days"),
      },
      {
        title: t(lang, "🔴 需提前 1–3 周打样/制作", "🔴 1–3 Weeks Ahead"),
        bg: "#fdf0ed",
        color: "#b94a39",
        items: formats.filter((f) => f.lead_tier === "1_2_weeks" || f.lead_tier === "3_weeks_plus"),
      },
    ];

    let y = 266;
    for (const tier of tiers) {
      const shown = tier.items.slice(0, 6);
      const boxH = 82 + shown.length * 46;
      ctx.fillStyle = tier.bg;
      drawRoundedRect(ctx, innerX, y, innerW, boxH, 18);
      ctx.fill();

      ctx.fillStyle = tier.color;
      ctx.font = `700 26px ${FONT_STACK}`;
      ctx.fillText(tier.title, innerX + 28, y + 48);

      let iy = y + 96;
      for (const cf of shown) {
        const name = lang === "zh" ? cf.name_zh : cf.name_en;
        const cost = lang === "zh" ? cf.budget_rmb : cf.budget_usd;
        ctx.fillStyle = "#241e1a";
        ctx.font = `500 24px ${FONT_STACK}`;
        ctx.textAlign = "left";
        ctx.fillText(`• ${name.slice(0, 22)}`, innerX + 28, iy);
        ctx.fillStyle = "#6e6259";
        ctx.font = `600 22px ${FONT_STACK}`;
        ctx.textAlign = "right";
        ctx.fillText(cost, innerX + innerW - 28, iy);
        iy += 44;
      }
      ctx.textAlign = "left";
      y += boxH + 22;
    }

    ctx.fillStyle = "#6e6259";
    ctx.font = `500 22px ${FONT_STACK}`;
    ctx.fillText(t(lang, "送礼路标 · liyuk.github.io/gift-waymark", "Gift Waymark · liyuk.github.io/gift-waymark"), innerX, 1320);
  } else {
    const q = payload as QuizResultDrawData;
    drawRibbonMotif(ctx, W / 2, 160, "#b94a39");
    ctx.textAlign = "center";
    ctx.fillStyle = "#b94a39";
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText(
      t(lang, `3 题防踩雷小测 · 得分 ${q.score}/${q.total}`, `3-Question Gifting Quiz · ${q.score}/${q.total}`),
      W / 2,
      236,
    );

    ctx.fillStyle = "#241e1a";
    ctx.font = `700 50px ${FONT_STACK}`;
    ctx.fillText(q.personaTitle, W / 2, 316);

    ctx.fillStyle = "#6e6259";
    ctx.font = `500 30px ${FONT_STACK}`;
    const subLines = wrapCanvasText(ctx, q.personaSub, innerW - 60);
    let sy = 382;
    for (const line of subLines.slice(0, 3)) {
      ctx.fillText(line, W / 2, sy);
      sy += 48;
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#faf6f1";
    drawRoundedRect(ctx, innerX, 530, innerW, 630, 22);
    ctx.fill();
    ctx.strokeStyle = "#e8dfd4";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#2b7a52";
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText(t(lang, "送礼不踩雷 3 条黄金习惯", "3 Golden Gifting Habits"), innerX + 40, 596);

    let ty = 670;
    ctx.fillStyle = "#241e1a";
    ctx.font = `500 30px ${FONT_STACK}`;
    for (let i = 0; i < q.tips.length; i++) {
      const lines = wrapCanvasText(ctx, `${i + 1}. ${q.tips[i]}`, innerW - 80);
      for (const l of lines.slice(0, 3)) {
        ctx.fillText(l, innerX + 40, ty);
        ty += 48;
      }
      ty += 26;
    }

    ctx.fillStyle = "#6e6259";
    ctx.font = `500 22px ${FONT_STACK}`;
    ctx.textAlign = "center";
    ctx.fillText(t(lang, "送礼路标 · liyuk.github.io/gift-waymark", "Gift Waymark · liyuk.github.io/gift-waymark"), W / 2, 1296);
  }

  return canvas.toDataURL("image/png");
}

function openShareCardModal(
  lang: Lang,
  style: ShareCardStyle,
  filename: string,
  payload: GiftCardDrawData | SharedProfilePayload | CustomFormatSpec[] | QuizResultDrawData,
): void {
  const modal = document.getElementById("shareCardModal");
  const img = document.getElementById("shareCardPreviewImg") as HTMLImageElement | null;
  const dlBtn = document.getElementById("downloadShareCardBtn") as HTMLAnchorElement | null;
  const titleEl = document.getElementById("shareCardModalTitle");
  const tipEl = document.getElementById("shareCardMobileTip");
  if (!modal || !img || !dlBtn) return;

  const dataUrl = generateShareCardDataUrl(style, lang, payload);
  img.src = dataUrl;
  dlBtn.href = dataUrl;
  dlBtn.download = filename;

  if (titleEl) {
    titleEl.textContent = t(lang, "🖼️ 专属手账卡片已生成", "🖼️ Stationery Card Ready");
  }
  if (tipEl) {
    tipEl.textContent = t(
      lang,
      "手机端也可直接长按上方图片保存，或点击下方按钮下载高清 PNG（3:4 竖版，无价格标签）。",
      "Tap Download PNG below, or long-press the image on mobile to save (3:4 print-ready, zero prices).",
    );
  }
  dlBtn.textContent = t(lang, "⬇ 保存高清图 (PNG)", "⬇ Save PNG Card");
  document.getElementById("giftQuizModal")?.classList.remove("open");
  document.getElementById("hintCardModal")?.classList.remove("open");
  modal.classList.add("open");
}

// --- 3-Question Anti-Minefield Quiz Modal ---
interface QuizQuestionItem {
  qZh: string;
  qEn: string;
  options: Array<{ zh: string; en: string; score: number }>;
}

const GIFT_QUIZ_QUESTIONS: QuizQuestionItem[] = [
  {
    qZh: "1. 纪念日想给伴侣送香水或粉底液，但不知道具体色号/香调，你会？",
    qEn: "1. You want to gift perfume or foundation, but don't know their exact shade/scent. What do you do?",
    options: [
      { zh: "A. 悄悄看 TA 梳妆台空瓶，或顺嘴问一句再买", en: "A. Check their vanity empty bottle or ask casually first", score: 1 },
      { zh: "B. 相信专柜导购或网红推荐“斩男色”，直接盲买制造惊喜", en: "B. Trust a bestseller and buy blind for pure surprise", score: 0 },
      { zh: "C. 按星座性格挑一款神秘香调", en: "C. Pick a scent based on their zodiac sign", score: 0 },
    ],
  },
  {
    qZh: "2. 好友平时“什么都不缺”，家里也是极简风，生日送什么最稳？",
    qEn: "2. Your minimalist friend 'lacks nothing' and buys their own gear. Best birthday move?",
    options: [
      { zh: "A. 买个精美的网红桌面小摆件或大礼盒", en: "A. A decorative desk figurine or big gift basket", score: 0 },
      { zh: "B. 约一顿顾及忌口的安静晚餐或看场演出，附一句“累了随时改期”", en: "B. Arrange an unhurried dinner/show with an easy reschedule option", score: 1 },
      { zh: "C. 挑一个最贵的牌子货表示重视", en: "C. Buy the priciest brand item to show effort", score: 0 },
    ],
  },
  {
    qZh: "3. 离纪念日只剩 2 天了，原本想做的手工定制相册要 10 天工期，你会？",
    qEn: "3. Only 2 days left and a custom photo book takes 10 days. Your move?",
    options: [
      { zh: "A. 立刻换成当天可成的手写信 / 票根纪念页 / 好茶，不赶工期", en: "A. Pivot to a same-day handwritten letter, ticket-stub page, or fine tea", score: 1 },
      { zh: "B. 硬催加急单，大不了晚一周再补送", en: "B. Rush-order anyway and deliver it a week late", score: 0 },
      { zh: "C. 随便买个昂贵的急救礼盒凑数", en: "C. Grab any expensive generic box as a filler", score: 0 },
    ],
  },
];

let quizAnswers: number[] = [-1, -1, -1];

function evaluateQuizResult(lang: Lang): QuizResultDrawData {
  const score = quizAnswers.reduce((acc, idx, qi) => {
    if (idx < 0) return acc;
    return acc + (GIFT_QUIZ_QUESTIONS[qi].options[idx]?.score ?? 0);
  }, 0);

  const tips = [
    t(lang, "粉底、香水、尺码、镜头：先确认一句再买，胜过 100 次盲猜。", "Ask once before buying shades, scents, sizing, or camera gear."),
    t(lang, "平时随手记下 TA 用完的空瓶和忌口，比临时抱佛脚管用得多。", "Jot down daily staples and allergies casually — zero last-minute panic."),
    t(lang, "工期不够就果断切回当天可成的好物或手写信，真心比赶工更重要。", "Short on time? Pivot to a sincere handwritten note or favorite consumable."),
  ];

  if (score === 3) {
    return {
      score,
      total: 3,
      personaTitle: t(lang, "人间清醒送礼大师", "Thoughtful Gifting Master"),
      personaSub: t(lang, "你懂得先看人再挑礼，既保住了惊喜感，又把踩雷率降到了零。", "You read the person first — keeping surprises warm and misses at zero."),
      tips,
    };
  }
  if (score === 2) {
    return {
      score,
      total: 3,
      personaTitle: t(lang, "贴心细节观察家", "Attentive Detail Observer"),
      personaSub: t(lang, "直觉很准！只差临门一脚把高风险品类先问一句，就能次次正中红心。", "Great instincts! Just one casual check on tricky specs will make every gift land."),
      tips,
    };
  }
  if (score === 1) {
    return {
      score,
      total: 3,
      personaTitle: t(lang, "浪漫踩雷边缘人", "Romantic Risk-Taker"),
      personaSub: t(lang, "你很重视仪式感，但偶尔容易把“盲猜”当默契——试试先悄悄确认偏好。", "Big heart for surprises, though blind guesses can misfire. Try a subtle check first!"),
      tips,
    };
  }
  return {
    score,
    total: 3,
    personaTitle: t(lang, "直球盲买勇者", "Fearless Blind-Buyer"),
    personaSub: t(lang, "勇气可嘉，但送礼真不是抽奖！用 30 秒挑礼和悄悄问话术，立刻稳下来。", "Brave moves, but gifting isn't a lottery! Use the 30s matcher to lock in safe wins."),
    tips,
  };
}

function renderGiftQuizModalBody(lang: Lang): void {
  const body = document.getElementById("giftQuizModalBody");
  if (!body) return;
  const allAnswered = quizAnswers.every((a) => a >= 0);
  const res = allAnswered ? evaluateQuizResult(lang) : null;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:12px;">
      ${GIFT_QUIZ_QUESTIONS.map((q, qi) => `
        <div class="quiz-q-block">
          <div class="quiz-q-title">${esc(t(lang, q.qZh, q.qEn))}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${q.options.map((opt, oi) => `
              <button type="button" class="quiz-option-btn ${quizAnswers[qi] === oi ? "active" : ""}" data-quiz-q="${qi}" data-quiz-o="${oi}">
                ${esc(t(lang, opt.zh, opt.en))}
              </button>
            `).join("")}
          </div>
        </div>
      `).join("")}
      ${
        res
          ? `<div class="callout ok" style="margin-top:4px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <strong style="font-size:16px;">🏆 ${esc(res.personaTitle)} (${res.score}/3)</strong>
                <button type="button" id="exportQuizCardBtn" class="action-btn">${t(lang, "🖼️ 生成结果海报 PNG", "🖼️ Save Result Poster PNG")}</button>
              </div>
              <p style="margin:0 0 6px;font-size:13px;">${esc(res.personaSub)}</p>
            </div>`
          : `<div style="font-size:12px;color:var(--muted);text-align:center;">${t(lang, "选完上面 3 题，立刻解锁你的送礼人格与海报", "Answer all 3 questions to unlock your gifting persona & poster")}</div>`
      }
    </div>
  `;

  body.querySelectorAll<HTMLButtonElement>("[data-quiz-q]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const qi = Number(btn.dataset.quizQ);
      const oi = Number(btn.dataset.quizO);
      quizAnswers[qi] = oi;
      renderGiftQuizModalBody(lang);
    });
  });

  const exportBtn = document.getElementById("exportQuizCardBtn");
  if (exportBtn && res) {
    exportBtn.addEventListener("click", () => {
      openShareCardModal(lang, "quiz-result", "gift-waymark-quiz-result.png", res);
    });
  }
}

function openGiftQuizModal(lang: Lang): void {
  const modal = document.getElementById("giftQuizModal");
  const titleEl = document.getElementById("giftQuizModalTitle");
  if (!modal) return;
  if (titleEl) {
    titleEl.textContent = t(lang, "🎯 3 题测出你的送礼防踩雷指数", "🎯 3-Question Gifting Savvy Quiz");
  }
  renderGiftQuizModalBody(lang);
  modal.classList.add("open");
}

// --- Hint Card & Profile Maker Modal (#openHintCardBtn) ---
let hintModalMode: "profile" | "ask" = "profile";
let draftProfile: SharedProfilePayload = {
  v: 1,
  name: "",
  drinkVibe: "",
  metalStyle: "",
  prefs: ["tea_coffee"],
  limits: ["fragrance_sensitive"],
  note: "",
};
let draftQuizFrom = "";

function renderHintCardModalBody(lang: Lang): void {
  const body = document.getElementById("hintCardModalBody");
  if (!body) return;

  const quickPrefs = PREFERENCE_OPTIONS.slice(0, 6);
  const quickLimits = HARD_LIMIT_OPTIONS.slice(0, 5);

  body.innerHTML = `
    <div class="gw-tabs-mini">
      <button type="button" class="gw-tab-mini ${hintModalMode === "profile" ? "active" : ""}" data-hint-mode="profile">
        ${t(lang, "📋 做我的防踩雷说明书", "📋 My Gifting Guide")}
      </button>
      <button type="button" class="gw-tab-mini ${hintModalMode === "ask" ? "active" : ""}" data-hint-mode="ask">
        ${t(lang, "💌 悄悄问 TA 3 个小问题", "💌 Ask 3 No-Spoiler Questions")}
      </button>
    </div>

    ${
      hintModalMode === "profile"
        ? `<div style="display:flex;flex-direction:column;gap:10px;">
            <p style="margin:0;font-size:12.5px;color:var(--muted);">
              ${t(lang, "填 4 项自己的喜好与雷区，生成一条专属链接或手账图片发朋友圈/对象，以后收礼再也不尴尬。", "Pick 4 quick likes & limits to share a personal link or 3:4 card so friends never have to guess.")}
            </p>
            <div class="form-grid" style="grid-template-columns:1fr 1fr;">
              <div class="field">
                <label for="profNameInput">${t(lang, "你的昵称", "Your Name")}</label>
                <input id="profNameInput" type="text" value="${esc(draftProfile.name)}" placeholder="${t(lang, "比如：小满", "e.g. Maya")}" />
              </div>
              <div class="field">
                <label for="profMetalInput">${t(lang, "常戴饰品/风格", "Metal / Style")}</label>
                <input id="profMetalInput" type="text" value="${esc(draftProfile.metalStyle)}" placeholder="${t(lang, "比如：只戴细金饰 / 极简不戴饰品", "e.g. Fine gold only / Minimalist")}" />
              </div>
            </div>
            <div class="field">
              <label for="profDrinkInput">${t(lang, "平时爱喝的饮品 / 小零食", "Favorite Drink / Snack")}</label>
              <input id="profDrinkInput" type="text" value="${esc(draftProfile.drinkVibe)}" placeholder="${t(lang, "比如：深烘冰美式、高山乌龙、无糖气泡水", "e.g. Oat flat white, oolong tea, dark chocolate")}" />
            </div>
            <div>
              <div class="match-label">${t(lang, "收到会开心的方向（点选）", "Always happy to receive:")}</div>
              <div class="pill-bar">
                ${quickPrefs.map((p) => `<button type="button" class="pill-btn xs ${draftProfile.prefs.includes(p.id) ? "active" : ""}" data-prof-pref="${p.id}">${esc(t(lang, p.zh, p.en))}</button>`).join("")}
              </div>
            </div>
            <div>
              <div class="match-label">${t(lang, "绝对避开的雷区（点选）", "Please skip:")}</div>
              <div class="pill-bar">
                ${quickLimits.map((l) => `<button type="button" class="pill-btn xs limit-chip ${draftProfile.limits.includes(l.id) ? "active" : ""}" data-prof-limit="${l.id}">${esc(t(lang, l.zh, l.en))}</button>`).join("")}
              </div>
            </div>
            <div class="field">
              <label for="profNoteInput">${t(lang, "补充一句话（选填）", "Extra note (optional)")}</label>
              <input id="profNoteInput" type="text" value="${esc(draftProfile.note)}" placeholder="${t(lang, "比如：比起贵重礼物更喜欢手写小卡片", "e.g. A handwritten card means more than pricey items")}" />
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" id="copyProfileWechatBtn" class="action-btn">${t(lang, "🔗 复制微信文案 + 专属链接", "🔗 Copy Share Link & Message")}</button>
              <button type="button" id="exportProfilePngBtn" class="action-btn secondary">${t(lang, "🖼️ 生成说明书 PNG 卡片", "🖼️ Save Guide Card PNG")}</button>
              <button type="button" id="previewProfileHashBtn" class="action-btn secondary">${t(lang, "👀 预览页面效果", "👀 Preview Page")}</button>
            </div>
          </div>`
        : `<div style="display:flex;flex-direction:column;gap:10px;">
            <p style="margin:0;font-size:12.5px;color:var(--muted);">
              ${t(lang, "不知道送 TA 什么又不想直接问破梗？发这个 10 秒趣味小链接给 TA，TA 点完 3 个选项就会自动生成回执说明书给你。", "Want to know what they like without spoiling the surprise? Send this 10-second 3-question link.")}
            </p>
            <div class="field">
              <label for="askFromInput">${t(lang, "你的称呼（对方打开时会看到，选填）", "Your nickname (shown to them, optional)")}</label>
              <input id="askFromInput" type="text" value="${esc(draftQuizFrom)}" placeholder="${t(lang, "比如：想送你礼物的朋友", "e.g. Someone planning a surprise")}" />
            </div>
            <div class="callout" style="font-size:12.5px;">
              <strong>${t(lang, "对方点开后会答的 3 个轻松问题：", "3 easy questions they will answer:")}</strong>
              <ul class="criteria-list" style="margin-top:4px;">
                <li>${t(lang, "平时喝咖啡/茶还是无糖气泡水？", "Everyday drink vibe (coffee, tea, sparkling, wine)?")}</li>
                <li>${t(lang, "日常戴金饰、银饰，还是极简不戴？", "Metal or accessory style (gold, silver, minimalist)?")}</li>
                <li>${t(lang, "最怕收到哪类礼物（浓香/摆件/甜食/酒精）？", "Absolute no-go (heavy scent, clutter, sugar, alcohol)?")}</li>
              </ul>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" id="copyAskLinkBtn" class="action-btn">${t(lang, "💌 复制不破梗提问链接发微信", "💌 Copy No-Spoiler Link")}</button>
              <button type="button" id="previewAskQuizBtn" class="action-btn secondary">${t(lang, "👀 预览对方视角", "👀 Preview Recipient View")}</button>
            </div>
          </div>`
    }
  `;

  body.querySelectorAll<HTMLButtonElement>("[data-hint-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      hintModalMode = btn.dataset.hintMode as "profile" | "ask";
      renderHintCardModalBody(lang);
    });
  });

  if (hintModalMode === "profile") {
    const nameEl = document.getElementById("profNameInput") as HTMLInputElement | null;
    const metalEl = document.getElementById("profMetalInput") as HTMLInputElement | null;
    const drinkEl = document.getElementById("profDrinkInput") as HTMLInputElement | null;
    const noteEl = document.getElementById("profNoteInput") as HTMLInputElement | null;
    if (nameEl) nameEl.addEventListener("input", () => { draftProfile.name = nameEl.value; });
    if (metalEl) metalEl.addEventListener("input", () => { draftProfile.metalStyle = metalEl.value; });
    if (drinkEl) drinkEl.addEventListener("input", () => { draftProfile.drinkVibe = drinkEl.value; });
    if (noteEl) noteEl.addEventListener("input", () => { draftProfile.note = noteEl.value; });

    body.querySelectorAll<HTMLButtonElement>("[data-prof-pref]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftProfile.prefs = toggleArrayItem(draftProfile.prefs, btn.dataset.profPref!);
        renderHintCardModalBody(lang);
      });
    });
    body.querySelectorAll<HTMLButtonElement>("[data-prof-limit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftProfile.limits = toggleArrayItem(draftProfile.limits, btn.dataset.profLimit!);
        renderHintCardModalBody(lang);
      });
    });

    const copyBtn = document.getElementById("copyProfileWechatBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const url = buildProfileHashUrl(lang, draftProfile);
        const msg = t(
          lang,
          `这是我整理好的「防踩雷送礼说明书」，以后想送我小礼物可以直接照着挑，绝不踩坑👇\n${url}`,
          `Here is my quick Gifting Guide so you never have to guess 👇\n${url}`,
        );
        void copyTextSafe(msg).then((ok) => {
          if (ok) flashButtonLabel(copyBtn, t(lang, "✅ 已复制文案与链接！", "✅ Copied!"));
        });
      });
    }

    const pngBtn = document.getElementById("exportProfilePngBtn");
    if (pngBtn) {
      pngBtn.addEventListener("click", () => {
        openShareCardModal(lang, "profile-card", "gift-waymark-my-guide.png", draftProfile);
      });
    }

    const prevBtn = document.getElementById("previewProfileHashBtn");
    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        document.getElementById("hintCardModal")?.classList.remove("open");
        window.location.hash = `profile=${encodeBase64Url(draftProfile)}`;
      });
    }
  } else {
    const fromEl = document.getElementById("askFromInput") as HTMLInputElement | null;
    if (fromEl) fromEl.addEventListener("input", () => { draftQuizFrom = fromEl.value; });

    const copyAskBtn = document.getElementById("copyAskLinkBtn");
    if (copyAskBtn) {
      copyAskBtn.addEventListener("click", () => {
        const url = buildQuizInviteHashUrl(lang, draftQuizFrom);
        const msg = t(
          lang,
          `花 10 秒点完这 3 个小问题，帮我更新一下你的「送礼避雷指南」👇\n${url}`,
          `Take 10 seconds to tap these 3 quick questions so I know your style 👇\n${url}`,
        );
        void copyTextSafe(msg).then((ok) => {
          if (ok) flashButtonLabel(copyAskBtn, t(lang, "✅ 已复制！快发给 TA", "✅ Copied!"));
        });
      });
    }

    const prevAskBtn = document.getElementById("previewAskQuizBtn");
    if (prevAskBtn) {
      prevAskBtn.addEventListener("click", () => {
        document.getElementById("hintCardModal")?.classList.remove("open");
        const payload: SharedQuizInvitePayload = { v: 1, from: draftQuizFrom.trim(), lang };
        window.location.hash = `quiz=${encodeBase64Url(payload)}`;
      });
    }
  }
}

function openHintCardModal(lang: Lang, initialMode: "profile" | "ask" = "profile"): void {
  hintModalMode = initialMode;
  const modal = document.getElementById("hintCardModal");
  const titleEl = document.getElementById("hintCardModalTitle");
  if (!modal) return;
  if (titleEl) {
    titleEl.textContent = t(lang, "💌 悄悄问 TA / 我的送礼说明书", "💌 No-Spoiler Hint & Gifting Guide");
  }
  renderHintCardModalBody(lang);
  modal.classList.add("open");
}

// --- Dedicated Hash Views (#profile= and #quiz=) ---
let recipientQuizState = {
  name: "",
  drinkIdx: 0,
  metalIdx: 0,
  limitIdx: 0,
  note: "",
};

function renderHashOverlayIfNeeded(state: WorkbenchState): boolean {
  const hash = window.location.hash;
  const root = document.getElementById("hashViewRoot");
  const mainApp = document.getElementById("tabContent");
  if (!root || !mainApp) return false;

  if (hash.startsWith("#profile=")) {
    const prof = decodeBase64Url<SharedProfilePayload>(hash.slice("#profile=".length));
    if (prof) {
      const { lang } = state;
      const likeChips: string[] = [];
      if (prof.drinkVibe) likeChips.push(prof.drinkVibe);
      if (prof.metalStyle) likeChips.push(prof.metalStyle);
      prof.prefs.forEach((id) => {
        const f = PREFERENCE_OPTIONS.find((x) => x.id === id);
        if (f) likeChips.push(t(lang, f.zh, f.en));
      });
      const limitChips = prof.limits
        .map((id) => HARD_LIMIT_OPTIONS.find((x) => x.id === id))
        .filter((x): x is { id: string; zh: string; en: string } => Boolean(x))
        .map((x) => t(lang, x.zh, x.en));

      root.style.display = "block";
      mainApp.style.display = "none";
      root.innerHTML = `
        <section class="card share-hero-card">
          <div class="card-header">
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:4px;">${t(lang, "🎁 TA 的防踩雷送礼说明书", "🎁 THEIR GIFTING GUIDE · ZERO GUESSWORK")}</div>
              <h2 class="card-title" style="font-size:22px;">${esc(t(lang, `${prof.name || "好友"} 的送礼偏好`, `${prof.name || "Friend"}'s Gifting Preferences`))}</h2>
            </div>
            <button type="button" id="hashExportProfileBtn" class="action-btn secondary">${t(lang, "🖼️ 保存为 PNG 卡片", "🖼️ Save PNG Card")}</button>
          </div>

          <div class="grid-2" style="margin-top:10px;">
            <div class="callout ok">
              <strong>${t(lang, "💚 收到会很开心的方向：", "💚 Always happy to receive:")}</strong>
              <div class="pill-bar" style="margin-top:8px;">
                ${likeChips.map((c) => badge(c, "green")).join(" ") || badge(t(lang, "实用日常好物", "Practical everyday treats"), "green")}
              </div>
            </div>
            <div class="callout danger">
              <strong>${t(lang, "🚫 请避开这些雷区：", "🚫 Please skip:")}</strong>
              <div class="pill-bar" style="margin-top:8px;">
                ${limitChips.map((c) => badge(c, "red")).join(" ") || badge(t(lang, "高风险品类买前先问一句", "Check shades & scents first"), "amber")}
              </div>
              ${prof.note ? `<p style="margin:8px 0 0;font-size:12.5px;">“${esc(prof.note)}”</p>` : ""}
            </div>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">
            <button type="button" id="applyProfileToMatcherBtn" class="action-btn">${t(lang, "✨ 按 TA 的喜好直接挑 3 套方案 →", "✨ Match 3 Gift Ideas for Them →")}</button>
            <button type="button" id="makeMyOwnProfileBtn" class="action-btn secondary">${t(lang, "📋 我也做一张我的说明书", "📋 Make My Own Guide")}</button>
            <button type="button" id="exitHashViewBtn" class="action-btn secondary">${t(lang, "返回首页", "Back to App")}</button>
          </div>
        </section>
      `;

      document.getElementById("hashExportProfileBtn")?.addEventListener("click", () => {
        openShareCardModal(lang, "profile-card", "gift-waymark-profile.png", prof);
      });
      document.getElementById("applyProfileToMatcherBtn")?.addEventListener("click", () => {
        state.matcher = {
          ...state.matcher,
          personId: "custom",
          customName: prof.name || "",
          preferences: [...prof.prefs],
          hardLimits: [...prof.limits],
        };
        state.activeTab = "matcher";
        window.history.replaceState({}, "", window.location.href.split("#")[0]);
        root.style.display = "none";
        mainApp.style.display = "block";
        syncUrlParams();
        renderApp();
      });
      document.getElementById("makeMyOwnProfileBtn")?.addEventListener("click", () => {
        openHintCardModal(lang, "profile");
      });
      document.getElementById("exitHashViewBtn")?.addEventListener("click", () => {
        window.history.replaceState({}, "", window.location.href.split("#")[0]);
        root.style.display = "none";
        mainApp.style.display = "block";
        renderApp();
      });
      return true;
    }
  }

  if (hash.startsWith("#quiz=")) {
    const invite = decodeBase64Url<SharedQuizInvitePayload>(hash.slice("#quiz=".length));
    if (invite) {
      const { lang } = state;
      const drinkOpts = [
        { zh: "咖啡 / 乌龙茶 / 精品茶叶", en: "Coffee or loose-leaf tea", pref: "tea_coffee" },
        { zh: "小酌红酒 / 起泡酒", en: "Wine or sparkling bubbly", pref: "likes_wine" },
        { zh: "演出 / 展览 / 探店美食", en: "Shows, exhibits & dining", pref: "likes_shows_exhibits" },
      ];
      const metalOpts = [
        { zh: "平时偏爱金色系", en: "Fine gold jewelry", pref: "wears_gold" },
        { zh: "平时偏爱银色系", en: "Silver jewelry", pref: "wears_silver" },
        { zh: "极简风格 / 平时不戴首饰", en: "Minimalist / no jewelry", pref: "likes_music_creative" },
      ];
      const limitOpts = [
        { zh: "怕浓烈香水 / 花粉敏感", en: "Sensitive to strong scents / lilies", limit: "fragrance_sensitive" },
        { zh: "反感占地方的小摆件", en: "No shelf clutter / knick-knacks", limit: "no_clutter" },
        { zh: "控糖 / 不喝酒 / 不吃保健品", en: "Low sugar / no alcohol", limit: "low_sugar" },
      ];

      root.style.display = "block";
      mainApp.style.display = "none";
      root.innerHTML = `
        <section class="card share-hero-card">
          <div style="font-size:12px;font-weight:700;color:var(--primary);margin-bottom:4px;">${t(lang, "💌 悄悄小问卷 · 10 秒填完不破梗", "💌 10-SECOND NO-SPOILER QUIZ")}</div>
          <h2 class="card-title" style="font-size:20px;margin-bottom:6px;">
            ${esc(
              invite.from
                ? t(lang, `${invite.from} 想了解一下你的日常小偏好`, `${invite.from} wants to know your everyday favorites`)
                : t(lang, "有位朋友想了解一下你的日常小偏好", "A friend wants to know your everyday favorites"),
            )}
          </h2>
          <p class="card-subtitle" style="margin-bottom:14px;">${t(lang, "不用猜也不用客气，点选 3 个真实习惯，生成回执发回给 TA 就好。", "Tap 3 quick answers and send back your mini gifting guide.")}</p>

          <div class="field" style="margin-bottom:12px;max-width:300px;">
            <label for="recQuizName">${t(lang, "你的昵称（选填）", "Your nickname (optional)")}</label>
            <input id="recQuizName" type="text" value="${esc(recipientQuizState.name)}" placeholder="${t(lang, "比如：小满", "e.g. Alex")}" />
          </div>

          <div class="quiz-q-block">
            <div class="quiz-q-title">${t(lang, "1. 周末更喜欢哪种小确幸？", "1. Which weekend treat sounds best?")}</div>
            <div class="pill-bar">
              ${drinkOpts.map((o, i) => `<button type="button" class="pill-btn ${recipientQuizState.drinkIdx === i ? "active" : ""}" data-rq-drink="${i}">${esc(t(lang, o.zh, o.en))}</button>`).join("")}
            </div>
          </div>

          <div class="quiz-q-block">
            <div class="quiz-q-title">${t(lang, "2. 平时饰品/随身小物更偏爱？", "2. Everyday accessory style?")}</div>
            <div class="pill-bar">
              ${metalOpts.map((o, i) => `<button type="button" class="pill-btn ${recipientQuizState.metalIdx === i ? "active" : ""}" data-rq-metal="${i}">${esc(t(lang, o.zh, o.en))}</button>`).join("")}
            </div>
          </div>

          <div class="quiz-q-block">
            <div class="quiz-q-title">${t(lang, "3. 收到哪类东西最容易闲置？", "3. Which one usually collects dust?")}</div>
            <div class="pill-bar">
              ${limitOpts.map((o, i) => `<button type="button" class="pill-btn limit-chip ${recipientQuizState.limitIdx === i ? "active" : ""}" data-rq-limit="${i}">${esc(t(lang, o.zh, o.en))}</button>`).join("")}
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
            <button type="button" id="recQuizGenReplyBtn" class="action-btn">${t(lang, "💌 生成给 TA 的回执链接并复制", "💌 Copy Reply Guide Link")}</button>
            <button type="button" id="recQuizExportCardBtn" class="action-btn secondary">${t(lang, "🖼️ 生成我的说明书卡片 PNG", "🖼️ Save Guide Card PNG")}</button>
            <button type="button" id="exitHashQuizBtn" class="action-btn secondary">${t(lang, "逛逛送礼路标", "Explore App")}</button>
          </div>
          <div id="recQuizFeedback" style="margin-top:10px;"></div>
        </section>
      `;

      const nameEl = document.getElementById("recQuizName") as HTMLInputElement | null;
      if (nameEl) nameEl.addEventListener("input", () => { recipientQuizState.name = nameEl.value; });

      root.querySelectorAll<HTMLButtonElement>("[data-rq-drink]").forEach((btn) => {
        btn.addEventListener("click", () => {
          recipientQuizState.drinkIdx = Number(btn.dataset.rqDrink);
          renderHashOverlayIfNeeded(state);
        });
      });
      root.querySelectorAll<HTMLButtonElement>("[data-rq-metal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          recipientQuizState.metalIdx = Number(btn.dataset.rqMetal);
          renderHashOverlayIfNeeded(state);
        });
      });
      root.querySelectorAll<HTMLButtonElement>("[data-rq-limit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          recipientQuizState.limitIdx = Number(btn.dataset.rqLimit);
          renderHashOverlayIfNeeded(state);
        });
      });

      const buildReplyProfile = (): SharedProfilePayload => {
        const d = drinkOpts[recipientQuizState.drinkIdx];
        const m = metalOpts[recipientQuizState.metalIdx];
        const l = limitOpts[recipientQuizState.limitIdx];
        return {
          v: 1,
          name: recipientQuizState.name.trim() || t(lang, "我", "Me"),
          drinkVibe: t(lang, d.zh, d.en),
          metalStyle: t(lang, m.zh, m.en),
          prefs: [d.pref, m.pref],
          limits: [l.limit],
          note: "",
        };
      };

      document.getElementById("recQuizGenReplyBtn")?.addEventListener("click", () => {
        const prof = buildReplyProfile();
        const replyUrl = buildProfileHashUrl(lang, prof);
        const msg = t(lang, `我选好啦！这是我的防踩雷小回执👇\n${replyUrl}`, `Done! Here is my quick gifting guide 👇\n${replyUrl}`);
        void copyTextSafe(msg).then(() => {
          const fb = document.getElementById("recQuizFeedback");
          if (fb) {
            fb.innerHTML = `<div class="callout ok">${t(lang, "✅ 已复制回执链接！直接粘贴发回微信给 TA 就行啦。", "✅ Reply link copied! Paste it back in your chat.")}</div>`;
          }
        });
      });

      document.getElementById("recQuizExportCardBtn")?.addEventListener("click", () => {
        openShareCardModal(lang, "profile-card", "gift-waymark-reply-guide.png", buildReplyProfile());
      });

      document.getElementById("exitHashQuizBtn")?.addEventListener("click", () => {
        window.history.replaceState({}, "", window.location.href.split("#")[0]);
        root.style.display = "none";
        mainApp.style.display = "block";
        renderApp();
      });
      return true;
    }
  }

  root.style.display = "none";
  mainApp.style.display = "block";
  return false;
}

function applyPlanHashIfPresent(state: WorkbenchState): void {
  const hash = window.location.hash;
  if (!hash.startsWith("#plan=")) return;
  const plan = decodeBase64Url<SharedPlanPayload>(hash.slice("#plan=".length));
  if (!plan) return;
  state.activeTab = "matcher";
  state.matcher = {
    ...state.matcher,
    personId: "custom",
    customName: plan.name ?? "",
    relationship: plan.rel,
    occasion: plan.occ,
    budgetTier: plan.budget,
    daysLeft: plan.days,
    fitNeed: plan.fit,
    hasSharedMemory: plan.mem,
    preferences: [...plan.prefs],
    hardLimits: [...plan.limits],
  };
}

function bindGlobalModalClosers(): void {
  document.querySelectorAll<HTMLElement>("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.closeModal;
      if (id) document.getElementById(id)?.classList.remove("open");
    });
  });
  document.querySelectorAll<HTMLElement>(".gw-modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("open");
    });
  });
}
