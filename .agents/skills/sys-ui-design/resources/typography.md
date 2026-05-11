# 字体规范

> 字体 = 语气 × 层级 × 呼吸。层级靠字号区分，字重保持统一。

## 字体策略

```
精确数字  → Menlo / monospace（fontVariant: ['tabular-nums']）
其他一切  → 系统字体（不设 fontFamily）
          → iOS: SF Pro（英文）+ 苹方（中文）自动混排
          → Android: Roboto
```

### Android 光学校正

Android 中文系统字体在同一 `fontSize/fontWeight` 下视觉更粗、更撑。为保证双端气质一致，平台差异只允许收口在：

- `src/shared/theme/designTokens.js`：Android 的 h1/h2/h3/micro 小半档，`semibold` 光学校正为 `500`
- `src/shared/platform/configureTypographyDefaults.js`：Android 全局 `maxFontSizeMultiplier = 1.1`
- Android 自定义系统弹窗宿主：按钮高度、标题字号、字重按同一光学校正收口

禁止在业务页面里为“Android 字看起来大”新增零散 `Platform.OS` 字号补丁。

> 🔴 NotoSerifSC_700Bold（宋体）已全局废弃，禁止再引入。

---

## 排版 5 维度

每个文字节点必须从这 5 个轴上取值。禁止只定 fontSize 而漏掉其余维度。

| 维度 | 属性 | 作用 |
|---|---|---|
| **大小** | `fontSize` | 视觉层级 |
| **字重** | `fontWeight` | 力度 / 重要性 |
| **颜色** | `color` | 主次关系 |
| **透明度** | `opacity` | 退场感 |
| **字间距** | `letterSpacing` | 气质（舒朗 vs 内聚） |

---

## 7 级字号阶梯

> **核心原则**：层级靠字号递减区分，字重全线 ≤ 600。禁止低级别比高级别更重。

| 级别 | px | 字重 | 颜色 | letterSpacing | 用途 |
|---|---|---|---|---|---|
| **h1** | 25 | 600 | `#111111` | 0 | 页面主标题（仓库、想法、当下、日期） |
| **h2** | 20 | 600 | `#111111` | -0.3 | 弹窗标题、目标标题 |
| **h3** | 17 | 600 | `#1C1C1E` | -0.3 | 行动标题、列表项标题、菜单项 |
| **body** | 15 | 500 | `#1C1C1E` | 0 | 正文、想法卡片标题、项目标题 |
| **caption** | 13 | 500 | `#1C1C1E` / `#8E8E93` | 0 ~ 0.3 | 仓库卡片名、辅助描述 |
| **micro** | 10–11 | 500 | `#8E8E93` | 0.2 | 时间戳、badge 文字 |
| **mini** | 9–10 | 500 | `#8E8E93` | 0.2 | 极小标签（想法堆项数、badge 计数） |

## 长文阅读合同

> 以「对旅行的期待」阅读页为基准。  
> 这不是普通列表页排版，而是长文阅读页的专用合同。  
> 对象：想法详情、教程页、说明文、沉思长文、知识卡正文。

| 元素 | px / lineHeight | 字重 | 颜色 | letterSpacing | 用途 |
|---|---|---|---|---|---|
| **readingMeta** | `13 / 18` | 500 | `#8E8E93` | 0 | 日期、时间、作者等元信息 |
| **readingTitle** | `25 / 33` | 600 | `#111111` | -0.3 | 页面主标题 |
| **readingLead** | `20 / 30` | 600 | `#111111` | -0.3 | 导语、大段开场句、重点段标题 |
| **readingBody** | `17 / 28` | 400 | `#2C2C2E` | 0 | 正文段落 |
| **readingSignature** | `17 / 27` | 500 | `#1C1C1E` | 0 | 落款、结尾署名 |

### 使用原则

- 长文页标题和正文必须明显分层，但不靠 `700/800/900` 硬撑。
- 正文颜色不用纯黑，统一收敛到 `#2C2C2E`，字重用 `400`，避免一整屏发硬、发黑。
- 长文页的第一段大句子默认走 `readingLead`，不要直接复用普通 `h2`。
- 当页面以“阅读”而不是“操作”为主时，优先使用 `READING` 合同，而不是普通 `h1/h2/h3/body` 混搭。

### 功能控件数字（不纳入内容层级）

计时器滚轮、补打卡输入等**交互控件**可使用 28–32px，不受内容层级约束。

### 颜色系统

| 语义 | 浅色模式 | 用法 |
|---|---|---|
| **主文字** | `#111111` / `#1C1C1E` | 标题、正文 |
| **次级文字** | `#8E8E93` | 辅助说明、时间戳 |
| **三级文字** | `#C7C7CC` / `#AEAEB2` | 占位符、禁用态 |
| **弱化** | `opacity: 0.4–0.65` | 已完成、内容预览 |

> 长文阅读页允许使用 `READING.body.color = #2C2C2E` 作为正文色。  
> 这是全局批准的阅读语气色，不是业务自造灰。

---

## 组件对照速查

### 页面主标题（h1）

| 页面 | 组件 | fontSize | fontWeight | color | letterSpacing |
|---|---|---|---|---|---|
| 仓库 | `WarehouseHeader` | 25 | 600 | `#111111` | 0 |
| 想法 | `WarehouseHeader` | 25 | 600 | `#111111` | 0 |
| 当下/朝向 | `DaseinView.sectionTitle` | 25 | 600 | `#111111` | 0 |
| 日期标题 | `DaseinView.headerMonth` | 25 | 600 | `#1C1C1E` | 0 |
| 规划全景 | `PlanPanoramaScreen.pageTitle` | 25 | 600 | `ac.text1` | 0 |

## 首页合同

> 仓库 / 想法 / 当下 三个主首页面，禁止各写一套标题语气。

| 层级 | 真值 | 用途 |
|---|---|---|
| **pageTitle** | `25 / 31 / 600 / #111111 / -0.2` | 首页页头标题 |
| **sectionTitle** | `17 / 24 / 600 / #111111 / -0.2` | 首页分区标题 |
| **cardTitle** | `17 / 24 / 600 / #1C1C1E / -0.2` | 首页大卡标题、全景卡片标题 |
| **compactCardTitle** | `15(iOS)/14(Android) / 22(iOS)/21(Android) / semibold / #1C1C1E / 0` | 当下行动卡标题、想法卡片标题 |
| **compactCardBody** | `13(iOS)/12(Android) / 18(iOS)/17(Android) / 500 / #8E8E93 / 0` | 当下行动卡正文预览 |
| **timeAnchor** | `13(iOS)/12(Android) / 17(iOS)/16(Android) / 500 / #8E8E93 / 0.4` | 当下行动时间锚点 |
| **timeAnchorDuration** | `12(iOS)/11(Android) / 17(iOS)/16(Android) / 500 / #C7C7CC / 0` | 当下行动持续时长 |
| **cardBody** | `15 / 24 / 500 / #2C2C2E / 0` | 首页卡片正文、关联想法正文 |
| **caption** | `13 / 18 / 500 / #8E8E93 / 0.1` | 副文案、返回提示、辅助说明 |
| **micro** | `10 / 14 / 500 / #8E8E93 / 0.2` | 时间戳、数量、实体副标题 |

### 弹窗标题（h2）

| 弹窗 | 组件 | fontSize | fontWeight |
|---|---|---|---|
| 行动详情 | `ActionDetailModal.titleText` | 20 | 600 |
| 项目详情 | `ProjectDetailModal` | 20 | 600 |
| 愿景详情 | `VisionDetailModal.goalTitle` | 20 | 600 |
| 规划详情 | `PlanDetailModal` | 20 | 600 |

### 想法模块

| 组件 | fontSize | fontWeight | 颜色 |
|---|---|---|---|
| 想法卡片标题 (`thoughtTitle`) | 15 | 600 | `#1A1A1A` |
| 想法堆卡片堆标题 (`ThoughtPileStackCard`) | 15 | 600 | `#1A1A1A` |
| 想法堆卡片堆项数 (`ThoughtPileStackCard`) | 10 | 500 | `#8E8E93` |
| 想法内容预览 | 13 | 400 | 跟随 `READING.body`：`#2C2C2E`，opacity 1 |

### 仓库模块

| 组件 | fontSize | fontWeight | 颜色 |
|---|---|---|---|
| 实体卡片名称 (`ItemCard`) | 13 | 400 | 跟随 `READING.body`：`#2C2C2E` |
| 实体卡片副标题 | 10 | — | `#8E8E93` |
| 实体小记标题 (`NotesList`) | 13 | 600 | `#1C1C1E` |
| 实体小记日期 / 正文预览 | 13 | 500 | 日期 `#8E8E93`；正文 `#2C2C2E` |
| 实体状态按钮 label | 11 | 500 / 600 | 未选中 `#8E8E93`；选中 `#1C1C1E` |
| DraggablePillRow 未选中胶囊文字 | 13 | 500 | `#8E8E93` |
| DraggablePillRow 选中 / 高亮胶囊文字 | 13 | 600 | `#1C1C1E` / 对比色 |

### 规划模块

| 组件 | fontSize | fontWeight | 颜色 |
|---|---|---|---|
| 详情顶部上下文胶囊 (`ScheduleDetailContextBadge`) | 13 / 18 | 500 | 灵魂色 |
| 详情主标题（目标 / 项目 / 行动） | 20 / 28 | 600 | `ac.text1`，水平居中 |
| 详情想法预览卡标题 (`ScheduleThoughtPreviewCard`) | 15 | 600 | `ac.text1` |
| 详情想法预览卡正文 | 13 | 400 | `ac.text3`，仅一行 |
| 规划详情属性行 label/value | 15 / 22 | 500 | label `ac.text2`，value `ac.text1` |
| 规划详情上下文 / 空态 | 13 / 18 | 500 | `ac.text2/ac.text3` |
| 当下行动卡标题 (`DaseinView.actionTitle`) | `HOME_TEXT.compactCardTitle` | `HOME_TEXT.compactCardTitle.fontWeight` | `#1C1C1E` |
| 当下行动卡正文预览 (`DaseinView.actionDescription`) | `HOME_TEXT.compactCardBody` | `HOME_TEXT.compactCardBody.fontWeight` | 跟随行动正文状态色 |
| 当下时间锚点 (`DaseinView.timeText/durationText`) | `HOME_TEXT.timeAnchor/timeAnchorDuration` | 500 | `#8E8E93/#C7C7CC` |

---

## 数字排版

- 所有数字：`fontVariant: ['tabular-nums']`（等宽数字，防止布局跳动）
- 精确计时：`fontFamily: 'Menlo'`
- 大数字标题：`letterSpacing: -0.5 ~ -1`
- 小标签数字：`letterSpacing: 0.2 ~ 0.5`

---

## 铁律

| 级别 | 铁律 | 约束 | ← 违反后果 |
|---|---|---|---|
| 🔴 | **字体统一** | 禁止引入外部字体包，全部用系统字体 | 增大包体积 + 渲染不一致 |
| 🔴 | **字重递减** | 低级别字重 ≤ 高级别字重（h2 ≤ h1） | 层级倒挂、视觉混乱 |
| 🔴 | **行高保护** | 严禁对 h1/h2 使用 `includeFontPadding: false` | Flex 容器高度坍塌 |
| 🟡 | **5 维度完整** | 新增文字节点必须 fontSize + fontWeight + color + letterSpacing 四项齐全 | 隐性继承导致不可预期样式 |
| 🟡 | **禁止 fontSize 孤岛** | 不得使用阶梯表外的字号（如 12, 14, 16, 18, 19, 22 等） | 层级模糊 |
| 🟢 | **负字间距仅限大字** | letterSpacing < 0 仅用于 ≥ 20px 的标题 | 小字负间距会粘连 |
| 🟢 | **SKILL 同步** | 任何字体微调必须同步更新本文档 | 下次对话无法对齐 |
