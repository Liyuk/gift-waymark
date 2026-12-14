# `gift-waymark`

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20零依赖-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-严格模式零CDN-3178c6.svg)](./tsconfig.json)

**中英双语、以人为先的送礼决策指南与本地备忘工具（`v2.0.0`）：** 直接解决送礼时最常卡住的三个真实痛点——**不知道有哪些东西适合拿来送礼**、**不知道送给 TA 什么最合适**、以及**定制礼物不知道有哪些玩法、要花多少钱、提前几天准备、耗多少精力**。

**[在线打开工作台（中文默认入口）](https://liyuk.github.io/gift-waymark/?tab=catalog&lang=zh)** · **[English Workbench](https://liyuk.github.io/gift-waymark/?tab=catalog&lang=en)** · **[English README](./README.md)** · **[竞品调研](./docs/COMPETITIVE_LANDSCAPE.md)** · **[项目手记](./docs/PROJECT_STORY.md)** · **[v2.0.0 发布说明](https://github.com/Liyuk/gift-waymark/releases/tag/v2.0.0)**

---

## v2.0.0 四大核心功能（支持顶栏一键切换 `中文 / EN`）

### 1. 礼物灵感库（`?tab=catalog&lang=zh`）
*解决痛点一：「不知道有哪些东西适合拿来送礼」*  
整理了 **44 个真实可落地的送礼方向**，覆盖通用好物（鲜花香薰、口红 vs 亲手帮画一次妆、喜欢的零食/好茶/红酒、肩颈按摩仪、金银/珍珠首饰、Jellycat/博物馆文创、单只杯子/冰箱贴/首饰收纳盒、已有习惯的数码 vs 严禁替买相机镜头、围巾帽子 vs 一起逛街买包）、定制纪念与共同体验，支持按 **送给谁 × 预算 × 类型 × 稳妥度** 即时筛选，并附上一句自然确认话术。

![Gift Waymark 礼物灵感库](docs/screenshots/hero-zh.png)

### 2. 30 秒挑合适方案（`?tab=matcher&lang=zh`）
*解决痛点二：「不知道送给 TA 什么最合适」*  
四步快速点选（关系与日子 → 预算与剩余天数 → 缺实用好物/想留纪念/什么都不缺 → 偏好与忌口禁忌），立刻给出 **通用好物 / 定制纪念 / 共同体验** 三路清晰方案，并用大白话告诉你**为什么适合 TA**、**怎么自然开口确认而不破坏惊喜**，外加一段**不肉麻的简短手写卡片草稿**。

![Gift Waymark 30 秒挑合适方案](docs/screenshots/quick-matcher.png)

### 3. 定制礼物成本与精力图鉴（`?tab=custom&lang=zh`）
*解决痛点三：「定制礼物不知道有哪些玩法、花多少钱、提前几天、耗多少精力」*  
把 **17 种常见定制玩法** 全部摊开摆在台面上：从当天可成的手写明信片、票根整理页、AI 写曲+自己填词、vibe coding 双人小网页（`¥0–¥150`），到提前 3–5 天的生日老报纸、定制月亮、减糖低甜好口味蛋糕，再到 1–3 周+ 的精选短相册、共同城市地图拼图、宠物肖像、油画、定制元素首饰（`¥300–¥1,200`）。拨动顶部的 **「还剩 X 天 / 预算上限 / 愿花精力 / 手头材料」**，立刻筛出今天还来得及做、不容易踩坑的方案。

![Gift Waymark 定制礼物成本与精力图鉴](docs/screenshots/custom-cost-matrix.png)

### 4. 人名与送礼备忘本（`?tab=memo&lang=zh`）
纯本地运行（保存在浏览器 `localStorage`，支持一键导出 `.json` 备份），自带 5 位典型亲友示例（伴侣、挚友、技术导师、妈妈、同事）。平时随手记下**戴金还是戴银、鞋码、讨厌的口味、去年送过什么、对方当时反应**；输入新想法时，后台会安静帮你做防重提醒和盲买/星座性别刻板印象避坑提示。

---

## 设计原则

基于文章[《送礼不是选商品：一套理解关系的提问框架》](https://liyuk.com/writing/2025/02/gifting-question-framework/)整理的三条朴素原则：

1. **先看人，再看品类**：看对方真正在用什么、喜欢什么、忌讳什么，不拿星座、生肖、性别或价格高低硬套。
2. **先确认需求，再制造惊喜**：粉底色号、香水、戒指尺码、相机镜头、保健品和不可退票务都很挑人，用自然问法先确认一句，别把“猜错”当默契测试。
3. **三类礼物各司其职**：通用好物解决日常实用；定制款必须携带两人独有的记忆线索，否则宁可写张真话卡片；对方什么都不缺时，选一段留白、允许改期或说“不”的共同体验。

---

## 本地运行与命令行工具

Python 端仅依赖 Python `>=3.12` 标准库（零第三方 `pip` 依赖）；前端打包依赖 Node `24` 与 `typescript`。

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. 运行 Python 单元测试与集成测试（19 项）
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. 命令行查看灵感库、定制成本表、30 秒匹配与规则校验
PYTHONPATH=src python3 -m gift_waymark catalog --who partner
PYTHONPATH=src python3 -m gift_waymark custom-matrix --days 5 --max-rmb 300
PYTHONPATH=src python3 -m gift_waymark match --who friend --fit experience
PYTHONPATH=src python3 -m gift_waymark verify

# 3. TypeScript 严格检查并重新打包单文件离线 docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

---

## 适用边界

完整竞品对比见 [`docs/COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md)。以下场景建议直接使用更专用的工具：

- **公司或大家庭多人抽签（Secret Santa）、匿名认领礼物**：使用 **Elfster**、**GiftList**、**Giftster** 或自托管 **Wishlist**。
- **收礼人自己列愿望单或婚礼/新生儿众筹**：使用 **Wishlist**、**MyRegistry** 或 **Giftful**。
- **需要自动同步微信/邮件/领英上千位商务人脉**：使用 **Dex**、**Mesh** 或 **Monica**。

---

## 协议

MIT © 2026 [Liyuk](https://github.com/Liyuk)
