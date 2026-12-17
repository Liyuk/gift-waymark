# `gift-waymark`

[![CI](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/gift-waymark/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Python 3.12 Stdlib](https://img.shields.io/badge/Python-3.12%20零依赖-3776ab.svg)](./pyproject.toml)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-严格模式零CDN-3178c6.svg)](./tsconfig.json)

**中英双语、暖色纸质手账风的四步送礼决策工作台与本地人情档案（`v2.2.0`）：** 彻底打通“划边界 → 4×3 礼物宇宙 → 对比排雷台 → 交付与归档”的 MECE 四步漏斗，无广告返佣、不靠星座性别盲猜。

**[在线打开中文工作台（`?lang=zh`）](https://liyuk.github.io/gift-waymark/?tab=universe&lang=zh)** · **[English Workbench](https://liyuk.github.io/gift-waymark/?tab=universe&lang=en)** · **[English README](./README.md)** · **[竞品调研](./docs/COMPETITIVE_LANDSCAPE.md)** · **[项目手记](./docs/PROJECT_STORY.md)** · **[v2.2.0 发布说明](https://github.com/Liyuk/gift-waymark/releases/tag/v2.2.0)**

---

## v2.2.0 MECE 四步送礼决策漏斗

### 01 · 划边界（`?tab=context&lang=zh`）
从本地人情档案载入对象（伴侣、挚友、导师、妈妈、同事或自定义新人），点选 **8 个真实场景（含 4 个高痛点场景）**——**48 小时急救 / 明天就要送**、**刚认识 / 暧昧期防越界**、**见家长 / 长辈礼数**、**职场离职 / 乔迁 / 婚礼 / 新生儿**，设定**预算上限**、**剩余天数**（硬过滤长工期定制）、日常金属偏好与红线禁忌。

### 02 · 统一 4×3（12 格）礼物宇宙（`?tab=universe&lang=zh`）
将全部送礼方向重构为一张严格 **MECE 的 4×3 十二宫格**（**114 个去重实操方向**，每格 7–14 项，无重复无遗漏）：
- **消耗享乐与个护健康（`32`）**：`食品茶酒 (12)` · `鲜花绿植与香氛 (8)` · `美妆个护与健康仪器 (12)`
- **长期器物与兴趣装备（`33`）**：`家居软装与厨房小家电 (9)` · `服饰鞋包与珠宝配饰 (10)` · `数码办公、兴趣文创与专项人群 (14)`
- **专属定制与共创纪念（`25`）**：`手写纸品与时间锚点 (8)` · `影像地理与专属器物 (10)` · `共创作品与仪式定制 (7)`
- **体验时间、生活服务与权益卡（`24`）**：`观演看展与艺文活动 (7)` · `疗愈放松、运动与手作课 (7)` · `饭局出行、生活代劳与自由权益 (10)`

支持按**对象人群**（`全部对象 / 伴侣 / 朋友 / 父母长辈 / 职场同事 / 新手爸妈与宠物主`）、**预算**、**风险**、**期限**、**场景**与搜索筛选；每张卡片统一标明 **4 个硬决策指标**（**预算范围 · 最晚提前 · 耗费精力 · 盲买风险：`闭眼买 / 先确认 / 禁盲猜`**），支持一键 **`＋ 加入对比台`**。

![Gift Waymark 统一 4×3 礼物宇宙](docs/screenshots/hero-zh.png)

### 03 · 候选对比与排雷台（`?tab=shortlist&lang=zh`）
自动根据 Step 1 情境预填 3 个合理候选（并在 Step 2 点选后实时同步），同一张桌面横向比对 **预算匹配 · 截止期限 · 个人精力 · 待确认缺口与红线**，每张卡片附带**可复制的一句话自然确认话术**、**Plan B 自动兜底方案**（对方已有/婉拒/来不及时立刻换什么）以及**不肉麻的手写卡片草稿**。

![Gift Waymark 候选对比与排雷台](docs/screenshots/shortlist-desk.png)

### 04 · 交付清单与人情档案（`?tab=archive&lang=zh`）
送出前 1 分钟交互式核对（撕价格标签、留退换凭证、体验类留改期余地、查携带重量与保质期），**一键把选定方案记入 TA 的本地人情档案**（`localStorage` + JSON 导出备份），防止明年送重并安静提示历史踩坑。

---

## 本地运行与命令行工具

Python 端仅依赖 Python `>=3.12` 标准库（零第三方 `pip` 依赖）；前端打包依赖 Node `24` 与 `typescript`。

```bash
git clone https://github.com/Liyuk/gift-waymark.git
cd gift-waymark

# 1. 运行 Python 单元测试与集成测试
PYTHONPATH=src python3 -m unittest discover -s tests -v

# 2. 可选：本地安装 waymark 命令
pip install -e . --no-build-isolation --no-deps
waymark --help
waymark verify

# 3. 命令行按十二宫格分类、专项人群或高痛点场景筛选
PYTHONPATH=src python3 -m gift_waymark catalog --col food_tea_drink --scenario 48h_emergency
PYTHONPATH=src python3 -m gift_waymark catalog --who special
PYTHONPATH=src python3 -m gift_waymark match --who friend --scenario early_ambiguous

# 4. TypeScript 严格检查并重新打包单文件离线 docs/index.html
npm ci
npm run typecheck
npm run build:demo
```

---

## 适用边界与参与贡献

完整竞品对比见 [`docs/COMPETITIVE_LANDSCAPE.md`](./docs/COMPETITIVE_LANDSCAPE.md)。欢迎通过 [`CONTRIBUTING.md`](./CONTRIBUTING.md) 提交新的 4×3 礼物方向（禁止返佣链接与星座性别刻板印象），隐私与安全边界见 [`SECURITY.md`](./SECURITY.md)。

## 协议

MIT © 2026 [Liyuk](https://github.com/Liyuk)
