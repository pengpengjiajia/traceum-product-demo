# 字体规范

> 字体 = 语气 × 层级 × 呼吸。层级靠字号区分，字重保持统一。

## 字体策略

```
精确数字  → Menlo / monospace（fontVariant: ['tabular-nums']）
其他一切  → 系统字体（不设 fontFamily）
          → iOS: SF Pro（英文）+ 苹方（中文）自动混排
          → Android: Roboto
```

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
| **mini** | 9–10 | 500 | `#8E8E93` | 0.2 | 极小标签（堆项数、badge 计数） |

### 功能控件数字（不纳入内容层级）

计时器滚轮、补打卡输入等**交互控件**可使用 28–32px，不受内容层级约束。

### 颜色系统

| 语义 | 浅色模式 | 用法 |
|---|---|---|
| **主文字** | `#111111` / `#1C1C1E` | 标题、正文 |
| **次级文字** | `#8E8E93` | 辅助说明、时间戳 |
| **三级文字** | `#C7C7CC` / `#AEAEB2` | 占位符、禁用态 |
| **弱化** | `opacity: 0.4–0.65` | 已完成、内容预览 |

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
| 想法卡片标题 (`thoughtTitle`) | 15 | 500 | `#1A1A1A` |
| 想法堆标题 (pile title) | 15 | 500 | `COLORS.primaryText` |
| 想法堆项数 (pile count) | 10 | 500 | `#8E8E93` |
| 想法内容预览 | 13 | — | opacity 0.65 |

### 仓库模块

| 组件 | fontSize | fontWeight | 颜色 |
|---|---|---|---|
| 实体卡片名称 (`ItemCard`) | 13 | 500 | `#1C1C1E` |
| 实体卡片副标题 | 10 | — | `#8E8E93` |
| DraggablePillRow 胶囊文字 | 14 | — | — |

### 规划模块

| 组件 | fontSize | fontWeight | 颜色 |
|---|---|---|---|
| 行动标题 (`actionTitle`) | 17 | 600 | `#1C1C1E` |
| 时间文字 (`timeText`) | 10 | 600 | `#8E8E93` |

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
