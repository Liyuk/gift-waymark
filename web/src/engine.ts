const MEMO_STORAGE_KEY = "gift-waymark-memo-v2";
const CHECKLIST_STORAGE_KEY = "gift-waymark-checklist-v21";

const ZODIAC_CHECK_RE =
  /(?:\b(?:aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|zodiac|horoscope|astrology)\b|白羊座?|金牛座?|双子座?|巨蟹座?|狮子座?|处女座?|天秤座?|天蝎座?|射手座?|摩羯座?|水瓶座?|双鱼座?|星座|生肖|属相)/i;
const GENDER_CHECK_RE =
  /(?:\b(?:female|male|for\s+her|for\s+him|girlfriend\s+type|boyfriend\s+type)\b|女生|男生|直男|女神|送女生|送男生)/i;
const JOB_CHECK_RE =
  /(?:\b(?:software\s+engineer|staff\s+engineer|engineer|programmer|developer|designer|product\s+manager|doctor|lawyer|boss)\b|程序员|工程师|设计师|产品经理|医生|律师|老板)/i;
const PRICE_CHECK_RE =
  /(?:\b(?:more\s+expensive|expensive\s+means|buy\s+luxury)\b|买贵的|贵就代表用心|越贵越好|价格代表心意)/i;

function buildDefaultMemoPeople(lang: Lang): MemoPerson[] {
  const isZh = lang === "zh";
  return [
    {
      id: "mp_partner",
      name: isZh ? "林薇（伴侣）" : "Lin Wei (Partner)",
      relationship: "partner",
      occasionTitle: isZh ? "纪念日" : "Anniversary",
      scenario: "anniversary",
      daysLeft: 12,
      budgetTier: "500_2000",
      budgetCapRmb: 1500,
      lacksNothing: false,
      metalPref: "gold",
      shoeOrSizeNote: isZh ? "上衣 S · 日常戴 14k 细金饰（不戴银）" : "Tops S · Wears minimal 14k yellow gold daily (no silver)",
      dislikesAndLimits: isZh ? "百合花粉过敏；玫瑰香护手霜曾刺鼻闲置；粉底色号未问过前别盲买" : "Lily pollen allergy; rose hand cream triggered scent sensitivity; never guess foundation shade",
      sharedMemories: [
        isZh ? "2024 京都岚山雨天小火车票根与抹茶店小票" : "2024 Kyoto Randen train stub & rainy matcha cafe receipt",
        isZh ? "第一次租房用餐厅餐巾纸画的厨房尺寸草图" : "Hand-sketched first apartment kitchen plan on a napkin",
      ],
      preferences: ["wears_gold", "tea_coffee", "likes_travel_photos", "likes_shows_exhibits", "likes_makeup"],
      hardLimits: ["fragrance_sensitive"],
      notes: [
        {
          id: "n1",
          kind: "liked",
          category: "jewelry",
          text: isZh ? "平时常戴 14k 极简金耳钉和细项链，明确不喜欢银饰" : "Wears minimal 14k yellow gold studs and fine necklaces; never silver",
          exactConfirmed: true,
          date: "2026-10-18",
        },
        {
          id: "n2",
          kind: "using",
          category: "tea_coffee",
          text: isZh ? "每天早上在书桌用陶瓷随行杯泡高山花香乌龙茶" : "Brews high-mountain floral oolong in a ceramic tumbler every morning",
          exactConfirmed: true,
          date: "2026-11-29",
        },
        {
          id: "n3",
          kind: "mentioned",
          category: "fragrance",
          text: isZh ? "路过橱窗停下来看了一款琥珀木质香水，但没试过贴肤味道" : "Paused at an amber-wood perfume tester, never tested full wear on skin",
          exactConfirmed: false,
          date: "2026-11-12",
        },
        {
          id: "n4",
          kind: "avoid",
          category: "fragrance",
          text: isZh ? "对百合花粉敏感，室内花束避开百合" : "Sensitive to heavy lily pollen — skip lilies indoors",
          exactConfirmed: true,
          date: "2025-02-14",
        },
      ],
      pastGifts: [
        {
          id: "pg1",
          date: "2025-12-26",
          occasion: isZh ? "纪念日" : "Anniversary",
          title: isZh ? "燕麦色羊绒围巾" : "Oatmeal cashmere winter scarf",
          category: "apparel",
          costLabel: isZh ? "¥680" : "$115",
          outcome: "loved",
          reaction: isZh ? "颜色百搭，整个冬天通勤几乎天天戴" : "Neutral color worn weekly all winter",
        },
        {
          id: "pg2",
          date: "2024-05-10",
          occasion: isZh ? "春日小惊喜" : "Spring Surprise",
          title: isZh ? "玫瑰香护手霜礼盒" : "Rose-scented hand cream set",
          category: "fragrance",
          costLabel: isZh ? "¥320" : "$48",
          outcome: "missed",
          reaction: isZh ? "玫瑰香太浓容易头晕，以后绝不盲买香氛" : "Strong rose fragrance felt overwhelming — never buy scent blind",
        },
      ],
    },
    {
      id: "mp_friend",
      name: isZh ? "Maya（挚友）" : "Maya Lin (Best Friend)",
      relationship: "friend",
      occasionTitle: isZh ? "30 岁生日" : "30th Birthday",
      scenario: "birthday",
      daysLeft: 9,
      budgetTier: "500_2000",
      budgetCapRmb: 1000,
      lacksNothing: true,
      metalPref: "silver",
      shoeOrSizeNote: isZh ? "极简一居室，日用品自己随手就买了，反感占桌面的小摆件" : "Minimalist 1BR studio; buys her own gear and dislikes shelf clutter",
      dislikesAndLimits: isZh ? "绝对别送招灰摆件、大相框；相机镜头焦段极挑人，不要替她选" : "No knick-knacks or wall frames; never pick camera lenses for her",
      sharedMemories: [
        isZh ? "2023 温哥华暴雨天轮渡甲板吃薯条的船票与共享歌单" : "2023 rainy Vancouver ferry ticket stub & shared playlist",
      ],
      preferences: ["likes_shows_exhibits", "likes_travel_photos", "has_pet"],
      hardLimits: ["no_clutter"],
      notes: [
        {
          id: "fn1",
          kind: "liked",
          category: "experience",
          text: isZh ? "喜欢小型独立民谣现场、安静的深夜拉面和咖啡馆聊天" : "Loves intimate acoustic shows, late-night ramen, and quiet cafe talks",
          exactConfirmed: true,
          date: "2026-11-22",
        },
        {
          id: "fn2",
          kind: "using",
          category: "digital",
          text: isZh ? "常用 35mm 定焦街头摄影，不确定下一颗想换什么焦段" : "Shoots street photos on a 35mm prime; unsure which focal length next",
          exactConfirmed: false,
          date: "2026-10-05",
        },
        {
          id: "fn3",
          kind: "avoid",
          category: "other",
          text: isZh ? "反感占用桌面或墙面的摆件、手办和大型相框" : "Actively dislikes desk figurines, clutter, and bulky frames",
          exactConfirmed: true,
          date: "2026-08-14",
        },
      ],
      pastGifts: [
        {
          id: "fpg1",
          date: "2025-11-04",
          occasion: isZh ? "生日" : "Birthday",
          title: isZh ? "手冲咖啡风味品鉴 + 书店半日" : "Pour-over coffee tasting & bookstore afternoon",
          category: "experience",
          costLabel: isZh ? "¥520" : "$84",
          outcome: "loved",
          reaction: isZh ? "零占地、聊天很放松，比送实物开心得多" : "Zero clutter and relaxed catch-up time landed far better than objects",
        },
      ],
    },
    {
      id: "mp_mentor",
      name: isZh ? "陈老师（技术导师）" : "David Chen (Tech Mentor)",
      relationship: "mentor",
      occasionTitle: isZh ? "年末致谢" : "Year-End Thank-You",
      scenario: "thank_you",
      daysLeft: 5,
      budgetTier: "under_200",
      budgetCapRmb: 350,
      lacksNothing: true,
      metalPref: "none",
      shoeOrSizeNote: isZh ? "职场合规上限 ¥350 / $50，拒绝回礼压力" : "Workplace cap $50 / ¥350; keep zero reciprocity pressure",
      dislikesAndLimits: isZh ? "无私人共同旅行/生活记忆，不适合煽情定制；不盲买键盘外设" : "No shared personal memories — skip sentimental keepsakes; never guess keyboard switches",
      sharedMemories: [],
      preferences: ["tea_coffee"],
      hardLimits: ["workplace_cap"],
      notes: [
        {
          id: "mn1",
          kind: "liked",
          category: "tea_coffee",
          text: isZh ? "每天早上喝埃塞俄比亚浅烘手冲单品咖啡" : "Drinks single-origin Ethiopian light-roast pour-over every morning",
          exactConfirmed: true,
          date: "2026-11-19",
        },
        {
          id: "mn2",
          kind: "avoid",
          category: "other",
          text: isZh ? "公司礼仪规定导师礼物不超过 ¥350（$50）且不送现金券" : "Company policy caps mentor gifts at $50 and prohibits cash equivalents",
          exactConfirmed: true,
          date: "2026-09-01",
        },
      ],
      pastGifts: [
        {
          id: "mpg1",
          date: "2025-12-18",
          occasion: isZh ? "年末感谢" : "Year-End",
          title: isZh ? "单品浅烘咖啡豆 + 真诚手写感谢卡" : "Single-origin whole-bean bag + thank-you card",
          category: "tea_coffee",
          costLabel: isZh ? "¥180" : "$28",
          outcome: "loved",
          reaction: isZh ? "卡片里写了他帮你做代码评审的细节，轻巧体面没压力" : "Appreciated the specific thank-you note; easy to share at office",
        },
      ],
    },
    {
      id: "mp_mom",
      name: isZh ? "妈妈（父母长辈）" : "Mei-Ling (Mom)",
      relationship: "parents",
      occasionTitle: isZh ? "生日" : "Mom's Birthday",
      scenario: "partner_parents",
      daysLeft: 18,
      budgetTier: "200_500",
      budgetCapRmb: 500,
      lacksNothing: false,
      metalPref: "pearls",
      shoeOrSizeNote: isZh ? "平时穿 38 码（但宽脚需试穿，不盲买鞋）" : "EU 38 (needs wide-fit check — shop together for shoes)",
      dislikesAndLimits: isZh ? "控糖饮食：别送高糖蛋糕；未医嘱前绝不买维生素/鱼油保健品" : "Low-sugar diet: skip sweet cakes and unrequested vitamins/fish oil",
      sharedMemories: [
        isZh ? "2024 春天杭州西湖柳荫散步与湖边茶馆合影" : "2024 Hangzhou West Lake spring walk & tea house photo",
      ],
      preferences: ["tea_coffee", "needs_rest", "likes_travel_photos"],
      hardLimits: ["low_sugar"],
      notes: [
        {
          id: "mom1",
          kind: "liked",
          category: "health",
          text: isZh ? "提过想要一个轻便无线、按几下就能用的肩颈热敷按摩仪" : "Confirmed wanting a lightweight heated neck/shoulder wrap for evening TV",
          exactConfirmed: true,
          date: "2026-12-02",
        },
        {
          id: "mom2",
          kind: "using",
          category: "tea_coffee",
          text: isZh ? "晚饭后喜欢泡老白茶，把家人的明信片收在一个铁盒里" : "Drinks aged white tea after dinner and keeps family postcards in a tin",
          exactConfirmed: true,
          date: "2026-11-15",
        },
        {
          id: "mom3",
          kind: "avoid",
          category: "health",
          text: isZh ? "控糖中，忌高糖蛋糕与未经确认的保健品" : "Low-sugar diet; avoid sweet cakes and unprescribed supplements",
          exactConfirmed: true,
          date: "2026-06-20",
        },
      ],
      pastGifts: [
        {
          id: "mopg1",
          date: "2024-05-12",
          occasion: isZh ? "母亲节" : "Mother's Day",
          title: isZh ? "进口复合维生素与鱼油礼盒" : "Imported multivitamin & fish-oil box",
          category: "health",
          costLabel: isZh ? "¥580" : "$92",
          outcome: "missed",
          reaction: isZh ? "一直没拆封，因为不知道成分能不能和平时饮食一起吃" : "Stayed sealed — never guess supplements without asking",
        },
        {
          id: "mopg2",
          date: "2025-05-11",
          occasion: isZh ? "母亲节" : "Mother's Day",
          title: isZh ? "安静的茶室低糖午茶 + 手写明信片" : "Quiet botanical tea lunch + postcard",
          category: "experience",
          costLabel: isZh ? "¥480" : "$76",
          outcome: "loved",
          reaction: isZh ? "节奏慢、点心不甜腻，聊得很开心" : "Unhurried pace and low-sugar menu worked seamlessly",
        },
      ],
    },
    {
      id: "mp_colleague",
      name: isZh ? "Alex（团队同事）" : "Alex Rivera (Colleague)",
      relationship: "colleague",
      occasionTitle: isZh ? "转岗告别" : "Team Farewell",
      scenario: "workplace_milestone",
      daysLeft: 4,
      budgetTier: "under_200",
      budgetCapRmb: 250,
      lacksNothing: false,
      metalPref: "none",
      shoeOrSizeNote: isZh ? "每天坐地铁通勤，大件易碎盆栽不好带回家" : "Subway commuter — keep gifts compact and unbreakable",
      dislikesAndLimits: isZh ? "严格不喝酒（零酒精）；别送星座香薰蜡烛；不适合私人定制摆件" : "Strict non-drinker (zero alcohol); skip zodiac candles or heavy desk pots",
      sharedMemories: [],
      preferences: ["tea_coffee"],
      hardLimits: ["non_drinker", "no_clutter", "workplace_cap"],
      notes: [
        {
          id: "col1",
          kind: "using",
          category: "tea_coffee",
          text: isZh ? "每周开会都会带柚子气泡水和深烘冷萃咖啡" : "Brings sparkling yuzu water and dark-roast cold brew to team syncs",
          exactConfirmed: true,
          date: "2026-12-04",
        },
        {
          id: "col2",
          kind: "avoid",
          category: "fragrance",
          text: isZh ? "不喝酒，且上次地铁拎陶瓷多肉盆栽回家很累" : "Non-drinker; carrying fragile desk plants on crowded train was awkward",
          exactConfirmed: true,
          date: "2026-07-15",
        },
      ],
      pastGifts: [
        {
          id: "cpg1",
          date: "2025-12-18",
          occasion: isZh ? "团队年底交换" : "Team Exchange",
          title: isZh ? "陶瓷小盆栽多肉" : "Potted ceramic desk succulent",
          category: "other",
          costLabel: isZh ? "¥160" : "$24",
          outcome: "neutral",
          reaction: isZh ? "心意到了，但挤地铁捧回家实在不方便" : "Polite gesture, though awkward to carry home on crowded subway",
        },
      ],
    },
  ];
}

function loadMemoPeople(lang: Lang): MemoPerson[] {
  try {
    const raw = window.localStorage.getItem(MEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MemoPerson[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p) => ({
          ...p,
          scenario: p.scenario ?? (p.relationship === "mentor" ? "thank_you" : p.relationship === "colleague" ? "workplace_milestone" : p.relationship === "parents" ? "partner_parents" : p.relationship === "partner" ? "anniversary" : "birthday"),
          budgetCapRmb: p.budgetCapRmb ?? BUDGET_LABELS[p.budgetTier ?? "200_500"].capRmb,
        }));
      }
    }
  } catch {
    // ignore storage read error
  }
  return buildDefaultMemoPeople(lang);
}

function saveMemoPeople(people: MemoPerson[]): void {
  try {
    window.localStorage.setItem(MEMO_STORAGE_KEY, JSON.stringify(people));
  } catch {
    // ignore storage write error
  }
}

function loadChecklistDone(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, boolean>;
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {
    // ignore
  }
  return {};
}

function saveChecklistDone(done: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(done));
  } catch {
    // ignore
  }
}

function findIdea(catalog: GiftIdea[], id: string): GiftIdea {
  return catalog.find((item) => item.id === id) ?? catalog[0];
}

function getContextDisplayName(state: WorkbenchState): string {
  const { lang, context, memoPeople } = state;
  if (context.personId === "custom") {
    return context.customName.trim() || t(lang, WHO_LABELS[context.relationship].zh, WHO_LABELS[context.relationship].en);
  }
  const found = memoPeople.find((p) => p.id === context.personId);
  if (!found) return t(lang, "TA", "Them");
  return found.name.split("（")[0].split(" (")[0];
}

function getContextScenarioMeta(state: WorkbenchState): ScenarioMeta {
  return state.scenarios.find((s) => s.id === state.context.scenario) ?? state.scenarios[0];
}

function ideaConflictsWithContext(lang: Lang, idea: GiftIdea, ctx: ContextState): string[] {
  const conflicts: string[] = [];
  const limitSet = new Set(ctx.hardLimits);

  if (limitSet.has("fragrance_sensitive") && (idea.tags.includes("fragrance_sensitive") || idea.id === "GI-01")) {
    conflicts.push(t(lang, "对方怕香精或花粉敏感，买前需避开浓香或改送无香款。", "Fragrance/pollen sensitivity set — skip scents or lilies."));
  }
  if (limitSet.has("no_clutter") && idea.tags.includes("clutter_risk")) {
    conflicts.push(t(lang, "对方反感占桌面或墙面的摆件，优先考虑消耗品或薄页/体验。", "Minimalist redline: avoid shelf figurines or wall frames."));
  }
  if (limitSet.has("low_sugar") && (idea.tags.includes("sugar_check") || idea.id === "GI-14")) {
    conflicts.push(t(lang, "控糖/不乱送保健品提醒：务必选减糖无糖或换成纯茶。", "Low-sugar / no-supplements redline active."));
  }
  if (limitSet.has("non_drinker") && idea.tags.includes("alcohol")) {
    conflicts.push(t(lang, "对方严格不喝酒，请直接切换到 Plan B（无酒精茶饮/咖啡）。", "Non-drinker redline: switch to Plan B zero-proof tea/coffee."));
  }
  if ((limitSet.has("workplace_cap") || ctx.relationship === "mentor" || ctx.relationship === "colleague") && idea.min_rmb > 350) {
    conflicts.push(t(lang, "可能超出职场礼仪限额（约 ¥350 / $50），建议控制在轻巧消耗品。", "May exceed workplace gift cap (~$50 / ¥350)."));
  }
  if (ctx.scenario === "early_ambiguous" && (idea.tags.includes("high_commitment") || idea.id === "GI-17" || idea.id === "GI-03" || idea.min_rmb >= 600)) {
    conflicts.push(t(lang, "刚认识 / 暧昧期送高承诺或高价礼物容易造成压力，建议降级为轻巧方案。", "High-commitment or high-price gift risks overstepping in early stages."));
  }
  if (idea.gift_type === "custom_keepsake" && !ctx.hasSharedMemory && idea.tags.includes("needs_shared_memory")) {
    conflicts.push(t(lang, "暂无共同私密回忆素材，建议先选「认真手写信/明信片」避免硬凹煽情。", "No shared memories marked yet — use a sincere letter or postcard instead."));
  }
  if (ctx.metalPref === "none" && idea.tags.includes("jewelry")) {
    conflicts.push(t(lang, "对方平时不戴首饰，建议换成日用好物或体验。", "Marked as rarely wearing jewelry — consider daily utility or experiences."));
  }
  return conflicts;
}

function filterUniverseIdeas(state: WorkbenchState): GiftIdea[] {
  const { giftCatalog, context } = state;
  const searchLower = state.universeSearch.trim().toLowerCase();

  return giftCatalog.filter((item) => {
    if (state.universeRow !== "all" && item.gift_type !== state.universeRow) return false;
    if (state.universeCol !== "all" && item.col !== state.universeCol) return false;
    if (state.universeRisk !== "all" && item.risk_tier !== state.universeRisk) return false;
    if (state.universeTimelineOnly && item.lead_days > context.daysLeft) return false;
    if (state.universeScenarioOnly && !item.scenarios.includes(context.scenario)) return false;

    if (state.universeWho !== "all") {
      if (state.universeWho === "colleague") {
        if (!item.who.includes("colleague") && !item.who.includes("mentor")) return false;
      } else if (state.universeWho === "special") {
        if (!item.tags.some((tag) => tag === "pets" || tag === "kids" || tag === "new_parents")) return false;
      } else if (!item.who.includes(state.universeWho)) {
        return false;
      }
    }

    if (state.universeBudget === "within_context") {
      if (item.min_rmb > context.budgetCapRmb) return false;
    } else if (state.universeBudget !== "all") {
      if (item.budget_tier !== state.universeBudget) return false;
    }

    if (searchLower) {
      const hay =
        `${item.title_zh} ${item.title_en} ${item.advice_zh} ${item.advice_en} ${item.col} ${item.tags.join(" ")} ${item.scenarios.join(" ")}`.toLowerCase();
      if (!hay.includes(searchLower)) return false;
    }
    return true;
  });
}

function computeDefaultShortlist(state: WorkbenchState): string[] {
  const { context, giftCatalog } = state;
  const prefSet = new Set(context.preferences);
  const limitSet = new Set(context.hardLimits);
  const isWorkplace =
    context.relationship === "mentor" ||
    context.relationship === "colleague" ||
    limitSet.has("workplace_cap") ||
    context.scenario === "workplace_milestone";
  const isMinimalist = limitSet.has("no_clutter");
  const isFragranceSensitive = limitSet.has("fragrance_sensitive");
  const isLowSugar = limitSet.has("low_sugar");
  const isNonDrinker = limitSet.has("non_drinker");

  let everydayId = "GI-07";
  let customId = "GI-28";
  let expId = "GI-41";

  // High-pain scenario defaults first
  if (context.scenario === "48h_emergency") {
    everydayId = isWorkplace || isLowSugar ? "GI-10" : context.budgetCapRmb <= 200 ? "GI-07" : "GI-46";
    customId = context.hasSharedMemory && !isWorkplace ? "GI-29" : "GI-44";
    expId = isWorkplace ? "GI-43" : "GI-38";
  } else if (context.scenario === "early_ambiguous") {
    everydayId = prefSet.has("tea_coffee") ? "GI-10" : "GI-48";
    customId = "GI-49";
    expId = "GI-38";
  } else if (context.scenario === "partner_parents") {
    everydayId = isLowSugar ? "GI-09" : isMinimalist ? "GI-45" : "GI-12";
    customId = "GI-28";
    expId = "GI-41";
  } else if (context.scenario === "workplace_milestone") {
    everydayId = context.relationship === "mentor" || context.relationship === "colleague" ? "GI-10" : "GI-46";
    if (isMinimalist) everydayId = "GI-10";
    customId = "GI-28";
    expId = context.relationship === "mentor" || context.relationship === "colleague" ? "GI-43" : "GI-59";
  } else {
    // Classic Birthday / Anniversary / Holiday / Thank-You
    if (isWorkplace) {
      everydayId = prefSet.has("tea_coffee") ? (context.relationship === "mentor" ? "GI-09" : "GI-10") : "GI-64";
    } else if (context.relationship === "parents") {
      everydayId = prefSet.has("tea_coffee") && isMinimalist ? "GI-09" : !isMinimalist ? "GI-12" : "GI-45";
    } else if ((prefSet.has("wears_gold") || prefSet.has("wears_silver") || context.metalPref === "gold" || context.metalPref === "silver") && context.metalPref !== "none") {
      everydayId = context.budgetCapRmb >= 500 ? "GI-15" : isMinimalist ? "GI-21" : "GI-23";
    } else if (prefSet.has("tea_coffee")) {
      everydayId = context.budgetCapRmb <= 200 ? "GI-21" : "GI-09";
    } else if (prefSet.has("likes_makeup") && context.relationship === "partner" && !isFragranceSensitive) {
      everydayId = "GI-04";
    } else if (prefSet.has("likes_plush_cute") && !isMinimalist) {
      everydayId = "GI-18";
    } else if (isMinimalist) {
      everydayId = isLowSugar ? "GI-09" : "GI-07";
    } else if (context.budgetCapRmb <= 200) {
      everydayId = isLowSugar ? "GI-21" : "GI-07";
    } else if (!isNonDrinker && prefSet.has("likes_wine")) {
      everydayId = "GI-11";
    } else {
      everydayId = isFragranceSensitive ? "GI-23" : "GI-26";
    }

    if (context.hasSharedMemory && !isWorkplace) {
      if (context.daysLeft < 7 || isMinimalist) {
        customId = prefSet.has("likes_music_creative") ? "GI-35" : context.daysLeft >= 1 ? "GI-29" : "GI-28";
      } else if (prefSet.has("has_pet") && context.budgetCapRmb >= 500) {
        customId = "GI-55";
      } else if (prefSet.has("likes_travel_photos")) {
        customId = context.daysLeft >= 3 ? "GI-33" : "GI-29";
      } else {
        customId = context.daysLeft >= 7 ? "GI-32" : "GI-29";
      }
    }

    if (isWorkplace) {
      expId = "GI-43";
    } else if (prefSet.has("likes_shows_exhibits")) {
      expId = context.budgetCapRmb >= 500 && context.daysLeft >= 5 ? "GI-37" : "GI-38";
    } else if (context.relationship === "parents") {
      expId = "GI-41";
    } else if (context.budgetCapRmb >= 2000 && context.relationship === "partner" && context.daysLeft >= 7) {
      expId = "GI-42";
    } else if (prefSet.has("needs_rest") && context.budgetCapRmb >= 500) {
      expId = "GI-39";
    } else if (context.budgetCapRmb <= 200) {
      expId = "GI-38";
    }
  }

  const picks = [everydayId, customId, expId].filter((id, i, arr) => arr.indexOf(id) === i);
  // Ensure all IDs exist in catalog
  return picks.filter((id) => giftCatalog.some((g) => g.id === id));
}

function evaluateShortlistCandidate(idea: GiftIdea, state: WorkbenchState): ShortlistEvaluation {
  const { lang, context } = state;
  const displayName = getContextDisplayName(state);
  const occTitle = context.occasion.trim() || t(lang, "这个特别的日子", "this occasion");

  const effectiveCap =
    context.hardLimits.includes("workplace_cap") || context.relationship === "mentor" || context.relationship === "colleague"
      ? Math.min(context.budgetCapRmb, 350)
      : context.budgetCapRmb;

  let budgetStatus: "fit" | "tight" | "over" = "fit";
  let budgetNote = t(lang, `符合 ¥${effectiveCap} 预算`, `Fits within ¥${effectiveCap} cap`);
  if (idea.min_rmb > effectiveCap) {
    budgetStatus = "over";
    budgetNote = t(lang, `起步约 ${idea.budget_rmb}，超出当前 ¥${effectiveCap} 预算`, `Starts around ${idea.budget_usd}, over current cap`);
  } else if (idea.max_rmb > effectiveCap) {
    budgetStatus = "tight";
    budgetNote = t(lang, `可选入门档控制在 ¥${effectiveCap} 内`, `Keep choice near lower end of range`);
  }

  const deadlineOk = idea.lead_days <= context.daysLeft;
  const deadlineNote = deadlineOk
    ? t(lang, `来得及（${idea.lead_label_zh} ≤ 剩 ${context.daysLeft} 天）`, `Fits timeline (${idea.lead_label_en} ≤ ${context.daysLeft}d left)`)
    : t(lang, `时间偏紧：需 ${idea.lead_label_zh}，当前仅剩 ${context.daysLeft} 天`, `Too tight: needs ${idea.lead_label_en}, only ${context.daysLeft}d left`);

  const conflicts = ideaConflictsWithContext(lang, idea, context);
  const missingInfo = lang === "zh" ? idea.missing_info_zh : idea.missing_info_en;
  const askScript = lang === "zh" ? idea.ask_script_zh : idea.ask_script_en;
  const pivotText = lang === "zh" ? idea.pivot_zh : idea.pivot_en;
  const snippet = lang === "zh" ? idea.card_snippet_zh : idea.card_snippet_en;
  const cardDraft =
    lang === "zh"
      ? `${displayName}，${occTitle}快乐！${snippet}`
      : `Happy ${occTitle}, ${displayName}! ${snippet}`;

  const isRecommendedFit = budgetStatus !== "over" && deadlineOk && conflicts.length === 0 && idea.risk_tier !== "never_guess";

  return {
    idea,
    budgetStatus,
    budgetNote,
    deadlineOk,
    deadlineNote,
    conflicts,
    missingInfo,
    askScript,
    pivotText,
    cardDraft,
    isRecommendedFit,
  };
}

function runMemoSanityChecks(
  lang: Lang,
  person: MemoPerson,
  text: string,
  category: string,
  kind: MemoNote["kind"],
  exactConfirmed: boolean,
): SanityWarning[] {
  const warnings: SanityWarning[] = [];
  const trimmed = text.trim();
  if (!trimmed) return warnings;

  if (ZODIAC_CHECK_RE.test(trimmed) || GENDER_CHECK_RE.test(trimmed) || JOB_CHECK_RE.test(trimmed) || PRICE_CHECK_RE.test(trimmed)) {
    warnings.push({
      tone: "danger",
      title: t(lang, "别靠星座、性别、职业或价签去猜", "Skip zodiac, gender, job-title & price guesses"),
      message: t(
        lang,
        "这些标签很容易让人送出千篇一律的“安全牌”却踩雷。改成记下 TA 平时真正在用的东西，或自然问一句偏好会稳得多。",
        "Labels like zodiac, gender, or job title often miss the actual person. Write down something they truly use, or ask one casual question.",
      ),
    });
  }

  const highRiskCats = ["skincare_makeup", "fragrance", "apparel", "digital"];
  if ((highRiskCats.includes(category) || /粉底|香水|镜头|戒指|保健品|维生素|foundation|perfume|lens|vitamin/i.test(trimmed)) && (!exactConfirmed || kind === "guess" || kind === "mentioned")) {
    warnings.push({
      tone: "warn",
      title: t(lang, "这一类非常挑人，买前先问一句", "Personal specs here — check before buying"),
      message: t(
        lang,
        "粉底/香水/尺码/相机镜头/保健品很挑肤质、口味和型号，千万别拿“猜错”当默契测试。先顺嘴问到精确色号/型号，或挑 TA 正在用的同款。",
        "Makeup shades, scents, sizing, lenses, and supplements are high-miss blind buys. Confirm the exact staple or pick it out together.",
      ),
    });
  }

  const lower = trimmed.toLowerCase();
  for (const pg of person.pastGifts) {
    const sameCategory = pg.category === category;
    const keywordOverlap =
      (pg.title.includes("玫瑰") && trimmed.includes("玫瑰")) ||
      (pg.title.includes("护手霜") && trimmed.includes("护手霜")) ||
      (pg.title.includes("维生素") && /维生素|保健品|鱼油/.test(trimmed)) ||
      (pg.title.toLowerCase().includes("rose") && lower.includes("rose")) ||
      (pg.title.toLowerCase().includes("vitamin") && lower.includes("vitamin"));

    if (pg.outcome === "missed" && (sameCategory || keywordOverlap)) {
      warnings.push({
        tone: "danger",
        title: t(lang, `避雷提醒：${pg.date} 送过同类「${pg.title}」曾踩坑`, `Heads-up: "${pg.title}" (${pg.date}) missed before`),
        message: pg.reaction,
      });
    } else if (pg.outcome === "loved" && (sameCategory || keywordOverlap)) {
      warnings.push({
        tone: "warn",
        title: t(lang, `防重提醒：${pg.date} 送过「${pg.title}」`, `Repeat check: gifted "${pg.title}" on ${pg.date}`),
        message: t(
          lang,
          `上次对方很喜欢（${pg.reaction}），这次可以顺着这个偏好换个新方向，避免送重。`,
          `They loved it (${pg.reaction}) — keep the taste insight, just vary the exact item so it doesn't repeat.`,
        ),
      });
    }
  }

  return warnings;
}
