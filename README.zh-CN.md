# `gift-waymark`

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20零依赖-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-严格模式零CDN-3178c6.svg)](./tsconfig.json)

**本地优先、AI-Harness 原生的关系线索笔记本与三轨送礼决策工作台：** 严格区分线索证据等级（`ConfirmedLiked` / `ObservedInUse` / `MentionedWish` / `HardConstraint` / `UnverifiedGuess`），内置**反刻板印象校验**、**先确认后惊喜风险矩阵**、基于真实线索触发的**通用 / 定制 / 体验三轨规划器**，以及**零外部 CDN 的严格模式 TypeScript** 单文件交互工作台与只读/仅提案 MCP 服务。

**[在线体验交互工作台（GitHub Pages）](https://liyuk.github.io/gift-waymark/)** · **[English README](./README.md)** · **[竞品全景与定位边界](./docs/COMPETITIVE_LANDSCAPE.md)** · **[项目构建手记](./docs/PROJECT_STORY.md)** · **[v1.0.0 发布说明](https://github.com/Liyuk/gift-waymark/releases/tag/v1.0.0)**

---

## 交互工作台预览

### 1. 三轨决策规划看板（`?tab=planner`）
*按人切换，实时调节预算上限与剩余天数，同步对比「通用 / 定制 / 体验」三类方案、引用线索与共同记忆 ID、先确认门禁提示以及仅引用真实素材的卡片赠言草稿。*

![Gift Waymark 三轨决策规划看板](docs/screenshots/hero.png)

### 2. 线索台账、共同记忆锚点与实时反刻板印象校验（`?tab=clues`）
*管理五级证据线索与 `display_consent` 共同记忆；在浏览器里输入「Scorpio female」或「Guessed foundation」，即可实时看到反刻板印象规则与高风险门禁拦截效果。*

![线索台账与实时反刻板印象校验](docs/screenshots/clue-ledger.png)

### 3. 先确认后惊喜风险矩阵（`?tab=risk`）
*覆盖粉底色号、香水气味、合身穿搭、戒指、相机镜头、保健品与不可退票务的确定性风险表，直接给出低尴尬度确认话术与保留惊喜的替代转轨方案。*

![先确认后惊喜风险矩阵](docs/screenshots/risk-matrix.png)

---

## 为什么做这个工具

市面上的送礼工具大多落在两个极端：一类是给**收礼者自己列愿望清单**的软件（`Wishlist`、`GiftList`、`Giftster`、`Wishes`），遇到不愿列清单的亲友或「其实不缺东西」的人就立刻失效；另一类是按**性别、星座、价格带筛选并导流到亚马逊返佣商品**的 AI 选礼器（`DreamGift`、`Elfster`、`GiftList Genie`）。

`gift-waymark` 把文章[《送礼不是选商品：一套理解关系的提问框架》](https://liyuk.com/writing/2025/02/gifting-question-framework/)与 [`gift-planning`](https://github.com/Liyuk/skills/blob/main/skills/gift-planning/SKILL.md) 技能中的判断边界落成可执行的 Python 规则引擎：

```mermaid
flowchart LR
    Clues["Person Clues & Constraints\n(Confirmed / Observed / Mentioned / HardConstraint / Guess)"] --> Lint["Anti-Stereotype Lint\n(Reject Gender, Zodiac, Job-Title & Price Proxies)"]
    Lint --> Risk["Confirm-Before-Surprise Matrix\n(High-Gate Spec Checks & Fallback Pivots)"]
    Risk --> Tracks["Evidence-Gated 3-Track Planner"]
    Tracks --> G["Generic Track\n(Single Everyday Fit)"]
    Tracks --> C["Custom Track\n(Hard-Gated on >=1 Shared Memory)"]
    Tracks --> E["Experience Track\n(Interest + Schedule + Opt-Out Room)"]
    Tracks --> Card["Grounded Card Note & Offline Checklist\n(0 Fabricated SKUs or URLs)"]
    Tracks --> MCP["Scoped Read + Proposal-Only MCP\n(Clamps AI Clues to UnverifiedGuess)"]
```

---

## 五项核心能力

1. **证据分级的线索与共同记忆账本（`src/gift_waymark/clues.py`）**
   - 零外部依赖 SQLite 存储，严格区分 `ConfirmedLiked`、`ObservedInUse`、`MentionedWish`、`HardConstraint` 与 `UnverifiedGuess`。
   - 为共同经历建立 `SharedMemoryAnchor`（票根、旅行日志、私密玩笑、宠物瞬间）并标记 `display_consent`（`yes` / `private_only` / `unknown`）。
   - **反刻板印象校验（Anti-Stereotype Lint）**：明确拦截基于性别、星座/生肖、职位标签或「买贵等于用心」的猜测，仅在本人明确收藏或喜欢某一主题时放行具体图案线索。
2. **先确认后惊喜风险矩阵（`src/gift_waymark/risk.py`）**
   - 对强个人偏好或不可逆品类（粉底/护肤色号、香水气味、合身鞋服、戒指、相机镜头/外设、维生素保健品、不可退改票务）在缺乏精确确认规格时强制触发 **`Confirm First — Do Not Gamble`**。
   - 自动输出低尴尬度的确认提问，以及将惊喜从「盲猜规格」转移到「陪逛挑选、手写卡片、包装与时机」的替代方案。
3. **证据门控的三轨规划器与反杜撰门禁（`src/gift_waymark/planner.py`）**
   - **通用轨**：围绕已确认的日常偏好选一件顺手单品，拒绝凑数大礼包，严格遵守整数分预算上限与职场合规限额。
   - **定制轨**：**硬性要求至少 1 条真实 `SharedMemoryAnchor`**；共同记忆为 0 时自动禁用（`DISABLED_INSUFFICIENT_SHARED_MEMORY`），绝不编造虚情假意的定制故事。
   - **体验轨**：在「不缺东西」或反感囤物时自动抬升优先级，核查真实兴趣与日程，并强制附加**允许对方拒绝或换选的退出条款（`opt_out_clause`）**。
   - **离线反杜撰与复盘回路**：禁止在未联机核验时编造商品 SKU、价格或商店链接；支持记录「哪些送对了、哪些踩坑、下次希望怎么庆祝」的送后复盘。
4. **5 类关系确定性演示数据（`Seed = 20261214`）、CLI 与局部受限 MCP（`demo_data.py`、`cli.py`、`mcp_server.py`）**
   - 覆盖伴侣、挚友、技术导师、母亲、团队同事 5 个完整人物档案；内置 JSON-RPC 2.0 `stdio` MCP 服务，AI 提取的线索一律降级挂起为 `UnverifiedGuess`（`PENDING_HUMAN_CONFIRMATION`）等待人工确认。
5. **零 CDN 严格 TypeScript 四页签工作台（`web/`、`scripts/build_demo.py`、`docs/index.html`）**
   - 单文件离线 HTML，支持切换 4 套视觉主题与浏览器内实时增删线索/共同记忆。

---

## 快速上手

Python 端仅依赖 Python `>=3.12` 标准库；前端打包依赖 Node `24` 与单一 `typescript` 开发依赖。

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. 运行 Python 单元测试与集成测试（15 项）
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. 运行 5 类人物确定性演练与不变量校验
PYTHONPATH=src python3 -m gift_waymark demo
PYTHONPATH=src python3 -m gift_waymark verify

# 3. 命令行单独检查方案、风险矩阵与反刻板印象规则
PYTHONPATH=src python3 -m gift_waymark plan p_mentor
PYTHONPATH=src python3 -m gift_waymark risk skincare_foundation --recipient p_partner
PYTHONPATH=src python3 -m gift_waymark lint "Scorpio female"

# 4. 严格 TypeScript 类型检查并重新生成离线零 CDN docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

---

## 适用边界（哪些人不适合用它）

- **需要组织多人群体抽签（Secret Santa / White Elephant）或多人匿名认领防止买重**：请使用 **Elfster**、**GiftList**、**Giftster**、**Wishes** 或自托管的 **Wishlist（`cmintey/wishlist`）**。
- **需要婚礼/新生儿清单或多人众筹资金池**：请使用 **GiftList**、**MyRegistry** 或 **Giftful**。
- **只想按性别与价格段 10 秒弹出亚马逊直购链接**：请使用 **DreamGift** 或 **Cisco Outshift Gift Search**。
- **需要自动抓取 LinkedIn / 邮件 / 微信聊天记录维护上千位商务人脉**：请使用 **Dex**、**Mesh** 或 **Monica**。

---

## 协议

MIT © 2026 [Liyuk](https://github.com/Liyuk)
