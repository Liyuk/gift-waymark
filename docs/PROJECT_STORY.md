---
title: "gift-waymark：把送礼问题框架落成可审计的线索账本与三轨决策工作台"
seoTitle: "gift-waymark：线索分级与三轨送礼决策工作台"
description: "零第三方运行时依赖的 Python 3.12 标准库引擎与严格 TypeScript 单文件交互工作台，将送礼线索按证据等级拆解，配合反刻板印象校验、先确认后惊喜风险矩阵与通用/定制/体验三轨规划。"
primaryQuery: "送礼决策工具 线索分级与三轨规划"
searchIntent: project
relatedQueries:
  - "如何记录送礼偏好线索并避免盲猜踩雷"
  - "先确认后惊喜的礼物风险清单"
  - "定制礼物与体验礼物的适用边界"
  - "个人关系管理工具与 AI 送礼助手对比"
createdAt: 2026-12-14
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/gift-waymark
draft: true
tags: [relationships, gifts, decision-making, risk-management, python, typescript, open-source, agent-systems]
translationKey: 2026/12/gift-waymark
---

之前写过一篇[《送礼不是选商品：一套理解关系的提问框架》](/writing/2025/02/gifting-question-framework/)，后来也把它收进过一个给 AI Agent 调用的 `gift-planning` 技能。但真到亲友生日前几天打开个人笔记或者对话窗口时，卡住的地方往往不在“不知道有哪些道理”，而在于手头的软件几乎都在往反方向推你：要不让你填一张性别、星座加预算的表单，直接跳去商品返佣链接；要不给你一个空白文本框，把“她明确说过想要金饰”“我们路过橱窗看了一眼香水”“我猜她可能喜欢这个色号的粉底”混成同一行待办。

一旦底层的输入不区分确定性，上面挂再聪明的模型，最后吐出来的还是拍脑袋的购物清单。于是我把这套送礼判断规则单独写成了 [gift-waymark](https://github.com/Liyuk/gift-waymark)：用零第三方依赖的 Python 3.12 标准库和本地 SQLite 管住线索证据等级、反刻板印象校验、先确认门禁和三轨规划逻辑，再把一套严格模式 TypeScript 前端编进零外部 CDN 的单文件 HTML 里，方便在本地直接跑通 5 类典型关系样本，或者通过受限 MCP 接给本地助手调用。

## 把“看人下菜”拆成规则门禁，而不是一段长提示词

整套系统的处理顺序和人在现实里做判断一样：先把收礼人的已知线索和硬限制收进账本，过一道反刻板印象过滤，再经过按品类敏感到位率划分的风险矩阵，最后才决定通用、定制、体验三条轨道里哪几条真正站得住脚。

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

落成代码时，有几条规则如果只写在 `SKILL.md` 里靠大模型自觉遵守，跑不了几次就会漏掉，所以我故意把它们做成了会直接拦截的硬约束。

**把线索分成五级证据，并且用正则规则挡住人口统计和星座代餐。** 在 [`clues.py`](https://github.com/Liyuk/gift-waymark/blob/main/src/gift_waymark/clues.py) 里，每条线索必须显式标成 `ConfirmedLiked`（明确表达喜欢或想要）、`ObservedInUse`（持续使用中）、`MentionedWish`（随口提过或一起逛到）、`HardConstraint`（过敏、忌口、职场限额、反感囤物等硬边界）或者 `UnverifiedGuess`（纯粹猜测）。同时 `lint_clue()` 专门拦四类偷懒推论：按性别代指（如 `female`、`for her`、`送女生`）、按星座或生肖推气味与性格（只有在当事人明确收藏某图案且标为 `explicit_personal_motif=True` 时才放行）、按职业头衔硬套外设（如“Staff engineer 所以买机械键盘”），以及把“买贵一点”等同于“用心”。

**按品类风险分三档，不拿“猜错”当默契测试。** [`risk.py`](https://github.com/Liyuk/gift-waymark/blob/main/src/gift_waymark/risk.py) 把常见品类分成 `Low`、`Moderate` 和 `High-Gate` 三档。像粉底色号、香水气味、合身鞋服、戒指、相机镜头/数码外设、维生素保健品和不可退改票务，全部标成 `High-Gate`：只要没有带精确规格确认的 `ConfirmedLiked` 或 `ObservedInUse`，系统一律只给 **`Confirm First — Do Not Gamble`**，绝不标记成安全可买。同时针对每类高风险坑位，直接输出不尴尬的确认话术，以及把惊喜挪到陪逛挑款、替对方化一次妆或手写卡片的保底转轨方案。

**定制轨看共同记忆，体验轨强制保留说“不”的余地。** [`planner.py`](https://github.com/Liyuk/gift-waymark/blob/main/src/gift_waymark/planner.py) 刻意禁止强行凑齐三个方向的建议。只要收礼人名下的 `SharedMemoryAnchor`（车票电影票根、共同旅行记录、私密玩笑）数量为 0，定制轨直接锁死成 `DISABLED_INSUFFICIENT_SHARED_MEMORY`——没有两个人真实的共同素材，刻字或照片灯只会退化成尴尬的贴牌货。体验轨则专门服务“对方其实什么都不缺”或家里怕囤物的情况，要求必须有对方自己的兴趣线索（不能把送礼人的爱好包装成礼物），且输出里强制带一段允许对方改期或换选的退出条款（`opt_out_clause`）。

**为什么不在现成的 Monica 或 Wishlist 上直接套一层提示词，也不接实时商品抓取？** 动手前我对 2026 年 12 月能拿到的开源和商用送礼方案做过一轮同口径核对：

| 方案 | 协议 / 定价（2026-12） | 核心定位 | 实际约束与放弃原因 |
|---|---|---|---|
| **Monica** | AGPL-3.0（自托管 \$0 / 云版 \$9 月起） | 开源个人 CRM，支持 236 个 MCP 工具 | `gift_ideas` 只是平铺文本加链接，没有证据分级、风控拦截和读/提案隔离 |
| **Wishlist (`cmintey/wishlist`)** | MIT（自托管 \$0） | 家庭多人愿望清单与认领防重 | 强依赖收礼人自己填商品链接，碰到“不列清单/不缺东西”的关系直接失效 |
| **Giftmanager (`icbestCA/giftmanager`)** | MIT（Python Flask） | 送礼人侧的礼品点子与历史记录 | 虽支持为他人记录点子与历史送礼，但仍只有描述+链接+价格，缺判断门禁 |
| **Elfster / GiftList / Wishes / DreamGift** | 免费广告 / 联盟返佣 SaaS | 群体抽签或 AI 导购返佣工具 | 商业激励依赖联盟点击，普遍自带性别/星座分类筛选，与去商品化目标相悖 |
| **Dex** | 闭源订阅（\$12–\$40+/月） | 自动同步领英/邮件的人脉 CRM | 偏向数千个职场联系人跟进，按聊天片段自动入库而不做送礼证据分级 |
| **`gift-waymark`** | **MIT（Python 3.12 + 严格 TS）** | **本地优先的线索账本与三轨决策台** | **聚焦单人送礼决策门禁与零杜撰，刻意不做群抽签、愿望单和电商比价抓取** |

一开始我也试过把选礼逻辑留在聊天提示词里，只接一个本地 SQLite 增删改查工具。很快发现两个问题：一是大模型在帮用户整理聊天记录时，很容易把“对方路过看了一眼”直接升格成 `ConfirmedLiked`；二是离线状态下如果允许输出具体型号和参考价，模型很快就会编出不存在的商品名或过期链接。把逻辑写进静态检查过的 Python 引擎和受限 MCP（[`mcp_server.py`](https://github.com/Liyuk/gift-waymark/blob/main/src/gift_waymark/mcp_server.py) 强制把 Agent 提取的新线索锁在 `UnverifiedGuess` 挂起待人确认，且 [`planner.py`](https://github.com/Liyuk/gift-waymark/blob/main/src/gift_waymark/planner.py) 直接禁止离线输出任何 URL 或 ASIN/SKU），虽然少了一键下单的爽感，但守住了“不知道就先确认、不编造真实世界货架”的底线。

## 用 5 类典型关系样本跑一遍整个决策台

为了把每种边界情况同时跑出来，我在 [`demo_data.py`](https://github.com/Liyuk/gift-waymark/blob/main/src/gift_waymark/demo_data.py) 里用固定种子 `Seed = 20261214` 构造了 5 位典型收礼人档案（伴侣、挚友、技术导师、母亲、同事），一共 21 条分级线索、5 条带展示授权标记的共同记忆、7 条历史送礼与复盘记录，并故意保留了 2 条会触发反刻板印象拦截的反例。

![Gift Waymark 三轨决策规划看板：展示伴侣关系下通用、定制、体验三轨的并行对比，以及香水/粉底先确认门禁与共同记忆隐私标记](./screenshots/hero.png)
*Tab 1（`?tab=planner`）中，伴侣 Lin Wei（预算上限 \$180、距纪念日 12 天）依托 14k 金首饰偏好（`C-PTN-01`）和京都岚山车票存根（`M-PTN-01`）同时走通三条轨道；而另一条私密公寓草图（`M-PTN-02`）因为标了 `private_only`，系统明确限制只能用于私人卡片而不能做桌面摆件；同时把只凭猜测的粉底色号（`C-PTN-04`）和 2024 年送重踩雷的香水方向（`PG-PTN-02`）归入“先确认再送”。*

切到挚友 Maya Lin 时，因为档案里同时勾上了 `lacks_nothing = true` 和“极简独居、反感桌面摆件”的硬限制（`C-FRD-03`），通用实物轨自动退让为 `DISABLED_CONSTRAINT_CONFLICT`，把优先级让给独立演出与拉面夜宵体验轨，并且仅保留平铺纸质票根纪念页。再切到技术导师 David Chen 或同事 Alex Rivera 时，由于双方共同记忆数为 `0`，定制轨直接锁定不可用，把资源留在 \$50 职场限额或 \$35 通勤便利限额内的精品浅烘豆或柚子气泡水上。

![线索台账与实时反刻板印象校验：输入 Scorpio female 后即时弹出性别与星座双重拦截提示](./screenshots/clue-ledger.png)
*Tab 2（`?tab=clues`）专门验证输入层边界。切换到导师档案时可以看到，之前故意放进样本库的 `C-MNT-04`（“Staff engineer 所以送机械键盘轴”）已经被标成 `STEREOTYPE FLAGGED` 并降级为 `UnverifiedGuess`；在上方输入框点测试按钮输入 `"Scorpio female"` 时，前端镜像引擎会立刻拦截并给出 `STEREOTYPE_GENDER_PROXY` 与 `STEREOTYPE_ZODIAC_PROXY` 的修正提示；而如果在右下角补充一条真实的共同记忆锚点，Tab 1 里的定制轨会立刻解锁。*

![先确认后惊喜风险矩阵：展示按高门禁、中风险、低风险分类的实时拦截判定与保底话术](./screenshots/risk-matrix.png)
*Tab 3（`?tab=risk`）把 14 类常见礼物放在同一个风险矩阵里。对伴侣而言，百合花粉过敏（`C-PTN-05`）直接红牌拦截鲜花花束，粉底液与未确认香型触发琥珀色“先确认、别赌运气”，并直接在右侧给出低压力确认问法与“陪着挑色号/现场化妆”替代方案；而已有明确规格的黄金饰品和日常乌龙茶则保持绿灯。*

在 Tab 4（`?tab=retro`）里，时间轴用 SVG 直观标出了 7 天定制工期红线（像还有 5 天的导师答谢和 4 天的同事告别只允许零延迟单品或卡片），下方接上历史送礼防重与送后复盘日志，像 2024 年送母亲复合维生素却被闲置的记录（`PG-MOM-01`）会直接变成后续风险矩阵里的阻断依据。

## 目前的状态与边界限制

项目当前是 `v1.0.0`（`active` 状态）。15 项 Python 单元测试与集成测试（覆盖五级线索存储、SQLite 落盘往返、反刻板印象校验、高风险品类门禁、无共同记忆锁死定制轨、职场预算封顶、四眼审批 MCP 与编译后内联 JS 语法校验）、`tsc --noEmit` 严格类型检查、`PYTHONPATH=src python3 -m gift_waymark verify` 不变量校验，以及无头 Chromium 四页签交互和三张 1440×900 截图检查均已通过。

这个版本目前刻意保持轻量化，也有三项清楚的工程局限：第一，浏览器工作台（`web/src/engine.ts`）把样本数据与新增线索保存在页面内存会话里，方便零后端演示，持久化管理个人长年线索库仍需通过本地 Python CLI 或 SQLite 文件进行；第二，反刻板印象校验目前采用确定性词法与语义上下文规则，故意避免引入本地权重模型以维持零第三方依赖，对特别隐晦的反讽或绕弯表达可能漏判；第三，离线模式不会联网验证商品在售情况，真正下单前仍需要由人核对当地库存、退换窗口与总价。

最后把边界说清楚，以下事情 `gift-waymark` 刻意不做：

- 它不是多人家庭或公司活动的群组抽签、匿名认领与众筹工具（这类场景应该直接用 Wishlist、Elfster 或 GiftList）。
- 它不是通用个人/商务人脉 CRM，不会自动抓取你的邮件、领英或即时通讯聊天记录。
- 它不会在缺少明确偏好时替你盲选色号、香水、戒指尺寸或相机镜头，也不会自动下单、订票或代替你联系收礼人。
