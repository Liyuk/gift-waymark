const MEMO_STORAGE_KEY = "gift-waymark-memo-v2";
const MEMO_CUSTOMIZED_KEY = "gift_waymark_memo_custom_v3";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function isMemoCustomized(): boolean {
  try {
    return window.localStorage.getItem(MEMO_CUSTOMIZED_KEY) === "1";
  } catch {
    return false;
  }
}

function markMemoCustomized(flag = true): void {
  try {
    if (flag) window.localStorage.setItem(MEMO_CUSTOMIZED_KEY, "1");
    else window.localStorage.removeItem(MEMO_CUSTOMIZED_KEY);
  } catch {
    // ignore
  }
}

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
      daysLeft: 12,
      budgetTier: "500_2000",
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
      occasionTitle: isZh ? "30岁生日" : "30th Birthday",
      daysLeft: 9,
      budgetTier: "500_2000",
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
      daysLeft: 5,
      budgetTier: "under_200",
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
      daysLeft: 18,
      budgetTier: "200_500",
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
      daysLeft: 4,
      budgetTier: "under_200",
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
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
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

function findIdea(catalog: GiftIdea[], id: string): GiftIdea {
  return catalog.find((item) => item.id === id) ?? catalog[0];
}

function runQuickMatcher(state: WorkbenchState): QuickMatchResult {
  const { lang, giftCatalog, matcher } = state;
  const prefSet = new Set(matcher.preferences);
  const limitSet = new Set(matcher.hardLimits);
  const isWorkplace = matcher.relationship === "mentor" || matcher.relationship === "colleague" || limitSet.has("workplace_cap");
  const isMinimalist = limitSet.has("no_clutter");
  const isFragranceSensitive = limitSet.has("fragrance_sensitive");
  const isLowSugar = limitSet.has("low_sugar");
  const isNonDrinker = limitSet.has("non_drinker");

  // 1. Everyday Gift
  let everydayId = "GI-07";
  if (isWorkplace) {
    everydayId = prefSet.has("tea_coffee") ? (matcher.relationship === "mentor" ? "GI-09" : "GI-10") : isMinimalist ? "GI-44" : "GI-10";
  } else if (matcher.relationship === "parents") {
    if (prefSet.has("tea_coffee") && isMinimalist) everydayId = "GI-09";
    else if ((matcher.budgetTier === "500_2000" || matcher.budgetTier === "2000_plus") && prefSet.has("wears_gold")) everydayId = "GI-16";
    else if (!isMinimalist) everydayId = "GI-12";
    else everydayId = "GI-09";
  } else if (prefSet.has("wears_gold") || prefSet.has("wears_silver")) {
    everydayId = matcher.budgetTier === "500_2000" || matcher.budgetTier === "2000_plus" ? "GI-15" : isMinimalist ? "GI-21" : "GI-23";
  } else if (prefSet.has("tea_coffee")) {
    everydayId = matcher.budgetTier === "under_200" ? "GI-21" : "GI-09";
  } else if (prefSet.has("likes_makeup") && matcher.relationship === "partner" && !isFragranceSensitive) {
    everydayId = "GI-06";
  } else if (prefSet.has("likes_plush_cute") && !isMinimalist) {
    everydayId = "GI-18";
  } else if (isMinimalist) {
    everydayId = isLowSugar ? "GI-09" : "GI-07";
  } else if (matcher.budgetTier === "under_200") {
    everydayId = isLowSugar ? "GI-21" : "GI-07";
  } else if (matcher.budgetTier === "200_500") {
    everydayId = isFragranceSensitive ? "GI-23" : "GI-26";
  } else if (!isNonDrinker && prefSet.has("likes_wine")) {
    everydayId = "GI-11";
  } else {
    everydayId = "GI-16";
  }

  // 2. Custom Keepsake
  let customId = "GI-28";
  if (matcher.hasSharedMemory && !isWorkplace) {
    if (matcher.daysLeft < 7 || isMinimalist) {
      if (prefSet.has("likes_music_creative")) customId = "GI-35";
      else if (matcher.daysLeft >= 2) customId = "GI-29";
      else customId = "GI-28";
    } else if (prefSet.has("has_pet") && (matcher.budgetTier === "500_2000" || matcher.budgetTier === "2000_plus")) {
      customId = "GI-34";
    } else if (prefSet.has("likes_travel_photos")) {
      customId = "GI-33";
    } else {
      customId = "GI-32";
    }
  }

  // 3. Shared Experience
  let expId = "GI-41";
  if (isWorkplace) {
    expId = "GI-43";
  } else if (prefSet.has("likes_shows_exhibits")) {
    expId = matcher.budgetTier === "500_2000" || matcher.budgetTier === "2000_plus" ? "GI-37" : "GI-38";
  } else if (matcher.relationship === "parents") {
    expId = matcher.budgetTier === "200_500" ? "GI-41" : "GI-38";
  } else if (matcher.budgetTier === "2000_plus" && matcher.relationship === "partner") {
    expId = "GI-42";
  } else if (prefSet.has("needs_rest") && (matcher.budgetTier === "500_2000" || matcher.budgetTier === "2000_plus")) {
    expId = "GI-39";
  } else if (matcher.budgetTier === "under_200") {
    expId = "GI-38";
  }

  const everydayIdea = findIdea(giftCatalog, everydayId);
  const customIdea = findIdea(giftCatalog, customId);
  const expIdea = findIdea(giftCatalog, expId);

  const priorityTrack: QuickMatchResult["priorityTrack"] =
    matcher.fitNeed === "experience" || (isMinimalist && matcher.relationship !== "colleague")
      ? "experience"
      : matcher.fitNeed === "keepsake" && matcher.hasSharedMemory && !isWorkplace
        ? "custom"
        : "everyday";

  const personObj = state.memoPeople.find((p) => p.id === matcher.personId);
  const displayName =
    matcher.personId === "custom"
      ? matcher.customName.trim() || t(lang, WHO_LABELS[matcher.relationship].zh, WHO_LABELS[matcher.relationship].en)
      : (personObj?.name.split("（")[0].split(" (")[0] ?? t(lang, "你", "you"));

  const occTitle = matcher.occasion.trim() || t(lang, "这个特别的日子", "this occasion");

  const reminders: string[] = [];
  if (isFragranceSensitive) {
    reminders.push(t(lang, "已自动避开香水、浓香香薰与百合花束，避免引起不适。", "Filtered out blind perfume, heavy scents, and lilies."));
  }
  if (isMinimalist) {
    reminders.push(t(lang, "对方反感占地方的小摆件：已优先推荐消耗品、薄页纪念或共同体验。", "Prioritized consumables, flat paper keepsakes, or shared time over shelf clutter."));
  }
  if (isLowSugar) {
    reminders.push(t(lang, "已开启控糖与保健品避坑：不盲买甜腻蛋糕或未确认的维生素/鱼油。", "Avoided sugary treats and unconfirmed vitamins/fish oil."));
  }
  if (isNonDrinker) {
    reminders.push(t(lang, "已自动过滤红酒/起泡酒，改为好茶、单品咖啡或无酒精饮品。", "Excluded alcohol in favor of tea, coffee, or zero-proof options."));
  }
  if (matcher.daysLeft < 7) {
    reminders.push(t(lang, `距今只剩 ${matcher.daysLeft} 天：需要 1–3 周的实体定制已自动换成当天或短期可做的方案。`, `Only ${matcher.daysLeft} day(s) left: shifted custom ideas to fast-turnaround options.`));
  }
  if (!matcher.hasSharedMemory && !isWorkplace) {
    reminders.push(t(lang, "你们还没有记下具体共同经历：定制方案先用一张写满真话的卡片，不硬套刻字。", "No shared story noted yet — keeping custom warm and honest with a handwritten card."));
  }
  if (reminders.length === 0) {
    reminders.push(t(lang, "遇上粉底色号、香水、尺码或镜头，用下面“怎么自然问”的话术确认一句，远胜过盲猜。", "For shades, scents, sizing, or camera gear, one casual check beats a blind guess."));
  }

  const makeCard = (
    track: "everyday" | "custom" | "experience",
    idea: GiftIdea,
  ): QuickMatchCard => {
    let why = ideaAdvice(lang, idea);
    if (track === "custom" && (!matcher.hasSharedMemory || isWorkplace)) {
      why = t(
        lang,
        "你们之间暂时没有共同旅行/票根等私密素材，与其送尴尬的刻字小摆件，不如手写几句具体的感谢，得体又有分量。",
        "Without shared personal history here, custom trinkets feel generic — a specific handwritten note lands far better.",
      );
    } else if (track === "experience") {
      why += t(lang, " 记得提前留出“那天累了随时改期或换喝杯咖啡”的余地。", " Keep dates flexible so they always feel free to reschedule.");
    }

    const prefix = lang === "zh" ? `${displayName}，${occTitle}快乐！` : `Happy ${occTitle}, ${displayName}! `;
    const snippet = lang === "zh" ? idea.card_snippet_zh : idea.card_snippet_en;

    return {
      track,
      trackLabel: t(lang, TYPE_LABELS[track].zh, TYPE_LABELS[track].en),
      isPriority: track === priorityTrack,
      idea,
      feasibleOnTime: idea.lead_days <= matcher.daysLeft,
      whyFits: why,
      askScript: lang === "zh" ? idea.ask_script_zh : idea.ask_script_en,
      cardDraft: `${prefix}${snippet}`,
    };
  };

  return {
    priorityTrack,
    reminders,
    cards: [
      makeCard("everyday", everydayIdea),
      makeCard("custom", customIdea),
      makeCard("experience", expIdea),
    ],
  };
}

function evaluateCustomFormats(state: WorkbenchState): Array<CustomFormatSpec & {
  timeOk: boolean;
  budgetOk: boolean;
  effortOk: boolean;
  materialOk: boolean;
  realistic: boolean;
}> {
  return state.customFormats.map((cf) => {
    const timeOk = cf.lead_days_min <= state.customDaysLeft;
    const budgetOk = cf.min_rmb <= state.customMaxBudgetRmb;
    const effortOk = state.customEffort === "all" || cf.effort_tier === state.customEffort;

    let materialOk = true;
    if (state.customMaterial === "photos") {
      materialOk = cf.id === "CF-10" || cf.id === "CF-12" || cf.id === "CF-13" || cf.id === "CF-14" || cf.id === "CF-15" || cf.id === "CF-05" || cf.id === "CF-17";
    } else if (state.customMaterial === "city_stubs") {
      materialOk = cf.id === "CF-03" || cf.id === "CF-09" || cf.id === "CF-11" || cf.id === "CF-17";
    } else if (state.customMaterial === "zero_prep") {
      materialOk = !cf.requires_shared_memory && cf.lead_days_min <= 4;
    }

    return {
      ...cf,
      timeOk,
      budgetOk,
      effortOk,
      materialOk,
      realistic: timeOk && budgetOk && effortOk && materialOk,
    };
  });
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

  // Anti-repeat & past miss check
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
