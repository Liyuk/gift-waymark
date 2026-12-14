# 送礼不踩雷 · 送礼路标 (Gift Waymark)

**别再靠星座和网红榜单盲猜礼物了——30 秒看人选方案、拿到不破梗问法，一键生成可保存的手写礼卡图。**

> **[✨ 手机电脑零安装 · 打开就能用 →](https://liyuk.github.io/gift-waymark/?tab=matcher&lang=zh)**  
> **[English Version](./README.md)** · **[多平台分享文案库](./docs/SHARE_KIT.md)** · **[项目手记](./docs/PROJECT_STORY.md)**

纯本地运行在你的浏览器里：无广告、不卖货、无追踪、无需注册登录。

---

## 你打开就能用的 3 个核心场景

### 1. 30 秒挑礼：三路方案 + 自然问法 + 手写礼卡一键出图
选定送给谁、预算、剩余天数和 TA 现在最缺什么（*实用好物* / *留个纪念* / *什么都不缺*），不用填几十个复杂表单，立刻给出 **通用好物 / 定制纪念 / 共同体验** 三路清晰建议。每条都自带**怎么自然开口确认而不破坏惊喜**、**不肉麻的简短卡片赠言**，点一下就能生成 **3:4 暖纸手账礼卡 PNG**（无价格标签，方便保存发微信或打印）。

![Gift Waymark 30 秒挑礼](docs/screenshots/hero-zh.webp)

### 2. 双人互动不破梗：`#quiz=` 悄悄问 TA & `#profile=` 防踩雷说明书
- **💌 悄悄问 TA 3 个小问题（`#quiz=`）**：不知道买什么又怕直接问破梗？发一个 10 秒小链接给 TA（*日常饮品、金/银/极简风格、最怕收到什么*），对方点完就会生成回执说明书链接发回给你。
- **📋 我的防踩雷送礼说明书（`#profile=`）**：填好自己喜欢什么、避开什么，生成专属链接或 3:4 说明书卡片发朋友圈或对象，以后收礼再也不尴尬。
- **🎯 3 题防踩雷小测**：3 道真实送礼场景测试你的避坑直觉，并可一键生成结果海报 PNG。

### 3. 44 个经得起验证的礼物灵感、17 种定制工期红绿灯 & 本地备忘本
- **🎁 44 个经得起验证的灵感库**：按 **送给谁 × 预算 × 类型 × 稳妥度** 筛选——涵盖好茶、单品咖啡、金银饰品、文创等日常好物，也明确标出粉底色号、香水、戒指尺码、相机镜头等“千万别盲买”的高风险品类。

![44 个经得起验证的礼物灵感](docs/screenshots/quick-matcher.webp)

- **🛠️ 17 种定制工期红绿灯**：一眼分清 **🟢 当天就能搞定（0–1 天）**、**🟡 提前 3–5 天稳妥**、**🔴 需提前 1–3 周打样/制作**，标明真实花费、精力消耗与“来不及时怎么改备选”，支持一键导出图鉴 PNG。

![17 种定制礼物成本与工期图鉴](docs/screenshots/custom-cost-matrix.webp)

- **📒 本地人名与送礼备忘本**：把平时听到的金银偏好、鞋码、忌口、共同回忆和历年送礼反应保存在本地 `localStorage`，支持随时导出 `.json` 备份；输入新想法时安静提供防重与盲买避坑提醒。

---

## 为什么这样设计

基于文章[《送礼不是选商品：一套理解关系的提问框架》](https://liyuk.com/writing/2025/02/gifting-question-framework/)整理的三条朴素原则：

1. **先看人，再看品类**：看对方真正在用什么、喜欢什么、忌讳什么，不拿星座、生肖、性别或价格高低硬套。
2. **先确认需求，再制造惊喜**：粉底色号、香水、戒指尺码、相机镜头、保健品和不可退票务都很挑人，用自然问法先确认一句，别把“猜错”当默契测试。
3. **三类礼物各司其职**：通用好物解决日常实用；定制款必须携带两人独有的记忆线索，否则宁可写张真话卡片；对方什么都不缺时，选一段留白、允许改期或说“不”的共同体验。

---

## 适用边界

完整竞品对比见 [`docs/COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md)。以下场景建议直接使用更专用的工具：

- **公司或大家庭多人抽签（Secret Santa）、匿名认领礼物**：使用 **Elfster**、**GiftList**、**Giftster** 或自托管 **Wishlist**。
- **收礼人自己列愿望单或婚礼/新生儿众筹**：使用 **Wishlist**、**MyRegistry** 或 **Giftful**。
- **需要自动同步微信/邮件/领英上千位商务人脉**：使用 **Dex**、**Mesh** 或 **Monica**。

---

## 开发者与进阶用法（Python CLI & MCP）

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20零依赖-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-严格模式零CDN-3178c6.svg)](./tsconfig.json)

温暖界面之下，是一套零第三方 `pip` 依赖的 Python `>=3.12` 标准库引擎与严格 TypeScript 零 CDN 单文件构建产物（`docs/index.html`），严格执行 6 条核心约束：

1. **线索可信度分级**：严格区分 `ConfirmedLiked`、`ObservedInUse`、`MentionedWish`、`HardConstraint`、`UnverifiedGuess`。
2. **反刻板印象校验**：拦截基于星座、生肖、性别、职业或“越贵越用心”的盲猜。
3. **高风险先确认门禁**：粉底、香水、贴身鞋服、戒指、相机镜头、保健品、不可退体验必须核实精确规格，否则触发“先确认再买”。
4. **三轨证据门禁**：定制款强制要求至少 1 条真实共同回忆；体验款必须附带可改期/可拒绝的 `opt_out_clause`。
5. **整数分预算上限与反杜撰门禁**：禁用浮点预算，严格禁止编造商品链接、ASIN、SKU 或虚构实时报价。
6. **只读 + 提案隔离的 MCP 边界**：诊断工具全只读；`propose_clue_from_chat` 强制降级为待人工确认状态，必须由人类 `approver_id` 调用 `approve_proposal()` 方可入库。

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. 运行 Python 单元测试与集成测试
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. 运行 5 人示例演示、核心不变量核验与命令行工具
PYTHONPATH=src python3 -m gift_waymark demo
PYTHONPATH=src python3 -m gift_waymark verify
PYTHONPATH=src python3 -m gift_waymark catalog --who partner
PYTHONPATH=src python3 -m gift_waymark custom-matrix --days 5 --max-rmb 300
PYTHONPATH=src python3 -m gift_waymark match --who friend --fit experience

# 3. 启动本地只读 + 提案隔离 MCP stdio 服务
PYTHONPATH=src python3 -m gift_waymark mcp

# 4. TypeScript 严格检查并重新打包单文件离线 docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

## 协议

MIT © 2026 [Liyuk](https://github.com/Liyuk)
