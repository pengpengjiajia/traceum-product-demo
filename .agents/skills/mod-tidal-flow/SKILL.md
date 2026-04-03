---
name: mod-tidal-flow
description: 涉及当下行动模块（时间轴 / 行动 / 意识指针）修改时必须参照
---

# 当下行动模块

> 当下页的核心区块。**时间轴、行动、指针**三者围绕时间有机统一。

## UI 视图

```
┌────────────────────────────────────┐
│  当下 ⏳              📖 日记   +   │ ← DawnHeader
│  ┈┈┈ TimeRiver 曲线 ┈┈┈┈┈┈┈┈┈┈   │ ← mod-time-river
│                                    │
│  时间列   轴列    内容列            │
│  52px    20px    flex              │
│                                    │
│  06:35   ● 5px   日出              │ ← 自然标记（装饰）
│           ┊                        │ ← 间隙（Ma 压缩）
│  09:00   ● 8px   ┌──────────────┐ │
│   2h      │      │ 读书  ████░  │ │ ← 行动卡片
│           │      └──────────────┘ │
│           ┊ 9h                    │ ← 间隙（标注时长）
│  18:00   ● 8px   ┌──────────────┐ │
│   1h      │      │ 哑铃  ██░░░  │ │ ← 行动卡片
│           │      └──────────────┘ │
│  18:30   ● 5px   日落              │ ← 自然标记（装饰）
│           ┊→透明                   │ ← 尾部留白（动态高度）
│                                    │
│  ────────●─── 14:30 ──────         │ ← 意识指针（absolute 覆盖层）
│                                    │
│  💬 MomentBubble                   │
│  黄昏终章                           │
│  📎 关联想法                        │
└────────────────────────────────────┘
```

---

## 时间轴

### 视觉

三种分段类型，均不参与坐标映射：

| 分段 | 渲染 | 高度 |
|------|------|------|
| 自然标记 | ●5px + 极淡色 + 标签 | 固定 |
| 间隙 | ┊1.5px #E0E0E4 虚线 + 白底时长标注 | Ma 公式 |
| 尾部留白 | ┊虚线→透明淡出 | `min(100, 20+h×16)` px |

**Ma 间距公式**：`spacing = 2 + 8·log₂(gap+1)`，cap 32px
`0min→2px | 30min→~18px | 60min→~24px | 120min+→32px`

**间隙压缩哲学**：没有行动的时间 = 没有「存在」的时间 → Ma 压缩正确。指针在 32px 间隙中滑过 11 小时，这本身就是在表达「这段时间没有被规划」。禁止为指针精度而展开间隙。

自然标记颜色：日出 #E8E0D0 / 日落 #D8D0E4

**轴点照亮**（指针驱动，意识是一束光）：

| 轴点与指针关系 | ●状态 | opacity |
|---------------|-------|--------|
| 已过（mins < pointerMins） | ● 实心亮起 | 1.0 |
| 正在（指针在此行动时间段内） | ◉ 外圈光晕脉冲 `scale 1↔1.4, 2s` | 1.0 |
| 未到（mins > pointerMins） | ○ 暗淡等待 | 0.35 |

自然标记同理：日出已过→暖色亮起，日落已过→柔紫亮起。
间隙中无行动「正在」→ 无脉冲，只有已过/未到。

### 操作逻辑

**自然标记（点击）** 🔮 规划：
1. 点击日出/日落 → 展开面板，显示附近自然光线时刻
2. 用户选择锚点（朝霞/蓝调/晚霞）+ 命名 + 设前后范围
3. 确定 → 时间轴渲染极淡氛围底色

自然光线时刻（从日出/日落偏移）：

| 时刻 | 计算 | 默认 |
|------|------|:---:|
| 朝霞 | sunrise - 30min | 隐藏 |
| 蓝调(昏) | sunset - 30min | 隐藏 |
| 晚霞 | sunset + 20min | 隐藏 |

时间氛围数据：`{ anchor: 'sunset', offsetBefore: 60, offsetAfter: 60, label: '冥想时间' }`

**间隙（长按）** 🔮 规划：
1. 长按 ≥500ms → haptic (selectionAsync)
2. 计算长按位置对应时间（间隙内线性插值）
3. 打开 ActionDetail，start_time 预填

约束：≥15min 间隙才响应，触控区 ≥44px

### 技术细节

- 日出/日落通过 `getSunTimes(month)` 按月查表，禁止 GPS
- 三列 Token：`TIME_W=52, AXIS_W=20, TIME_PR=12, CONTENT_PL=12`
- 间隙段：虚线 1.5px #E0E0E4，禁止实线
- 行动段：●8px 灵魂色 + 2px 实线渐变淡出，禁止灰色

---

## 行动

### 视觉

TimelineNode type="action" 三列布局：

| 左列 | 轴列 | 右列 |
|------|------|------|
| `18:00` (tabular-nums) | ●8px 灵魂色 | ActionContent（标题 + 能量条） |
| `1h` (持续时间) | │2px 灵魂色 | |

颜色用 `getSoulAttribute(color_type).color`，禁止硬编码。

**卡片照亮响应**（跟随指针状态，克制表达）：

| 卡片与指针关系 | 视觉 |
|---------------|------|
| 已过 | 正常渲染（完整色彩，过去是确定的事实） |
| 正在（指针在此行动时间段内） | 正常渲染 + 极淡灵魂色底部阴影 |
| 未到 | **opacity 0.7**（未来是模糊的） |

### 操作逻辑

| 手势 | 行为 |
|------|------|
| 点击 | 打开 ActionDetailModal |
| 右滑（未打卡） | 能量条填充 → 松手打卡 + 情绪选择器 |
| 右滑（已打卡） | ratio ≥ 0.9 进入取消区 → 松手取消 |
| 长按+左滑 | 聚光灯重现 → 左滑 > 60px 取消打卡 |

过滤规则：仅渲染 `start_time` 非空 + `timeEnabled=true` 的行动。

### 技术细节

**坐标映射**（行动是唯一的映射锚点）：

每个行动 onLayout 注册 `{id, y, h, startMins, endMins}`。

| 函数 | 入→出 | 用途 |
|------|-------|------|
| `timeToY(mins)` | 分钟→Y(px) | 行动内线性插值；间隙 Ma 压缩；后行动区→午夜 |
| `yToTimeMins(y)` | Y(px)→分钟 | 拖拽逆映射，含 padding 外推 |
| `getPointerBounds()` | →{minY, maxY} | 拖拽边界含 ±POINTER_PADDING(24px) |
| `findZoneForMins(mins)` | 分钟→zoneId | 边界穿越触觉反馈判定 |

后行动区：`postEndMins = 1439`（午夜），基于 `last.endMins` 计算。

**自动定位 vs 拖拽边界**：

| | 自动 (`timeToY`) | 拖拽 (`getPointerBounds`) |
|---|---|---|
| 行动前 | 钳位色条顶部 | 延伸 -POINTER_PADDING |
| 行动后 | 钳位色条底部 | 延伸 +POINTER_PADDING |

**边缘案例**：

| 场景 | 行为 |
|------|------|
| 当前时间 < 第一个行动 | 指针钳位色条顶部 |
| 当前时间 > 最后行动结束 | 沿后行动区线性移动至午夜 |
| 行动间隙 0min | Ma = 2px，快速穿越 |
| 行动间隙 120min+ | Ma cap 32px + 标注 |
| 拖拽超出 padding | 钳位 bounds |
| 非今天 | 固定第一行动顶部，可拖拽探索 |
| 无定时行动 | 指针不渲染 (pointerY = null) |

---

## 意识指针

### 视觉

`position: absolute` 覆盖层：圆点在左 → 横线居中 → 时间药丸在右。
`POINTER_PADDING = 24px`，`BAR_INSET = 18`。

指针是光源，自身不被照亮。保持现有表达。

### 操作逻辑

| 模式 | 行为 |
|------|------|
| 自动 | `pointerY = timeToY(当前时间)` |
| 拖拽 | 跟手，穿越行动边界时 haptic (selectionAsync) |
| 松手 | 弹回 → 今天弹出 MomentBubble / 其他天仅弹回 |
| 点击 | 今天打开日记 / 其他天无操作 |

MomentBubble 扩展（🔮 规划）：`[记录想法] [添加行动] [标记氛围]`

### 技术细节

**照亮判定函数**：`getNodeState(nodeMins, pointerMins, actionStartMins?, actionEndMins?)` → `'past' | 'active' | 'future'`
- 行动节点：`pointerMins ∈ [startMins, endMins]` → `active`
- 自然标记/间隙边界：`nodeMins < pointerMins` → `past`
- 间隙中无 `active`，只有 `past` / `future`

**TimeRiver 联动**：`exploreTimeMins` 驱动指针位置 + 药丸文字 + 标题切换 + **照亮状态更新**，松手时同时还原。

⚠️ `exploreTimeMins` 必须在 `titleAnim useEffect` 依赖数组中。

---

## 三组件联动

### 时间真相源

```
effectiveMins = isDragging   ? yToTimeMins(dragY)
              : exploreTimeMins ?? currentTimeMins
```

**唯一值**。指针位置、照亮状态、时间标签三者都从这一个值派生。不存在三套独立状态。

### 数据流

```
effectiveMins
  ├─→ timeToY(effectiveMins)  →  pointerY         （指针位置）
  ├─→ getNodeState(*, effectiveMins)  →  各节点 illuminationState
  │     ├─ sunrise:  'past' | 'future'
  │     ├─ action_A: 'past' | 'active' | 'future'
  │     ├─ sunset:   'past' | 'future'
  │     └─ action_B: 'past' | 'active' | 'future'
  └─→ formatTime(effectiveMins)  →  药丸文字        （时间标签）
```

### 非今天的照亮行为

| 场景 | 照亮 | 理由 |
|------|------|------|
| 今天（自动） | 正常三态 | 意识在流动 |
| 今天（拖拽/探索） | 随 effectiveMins 变 | 主动探索 |
| 非今天（初始） | **全部 opacity 1.0，无照亮分区** | 那天没有活的意识 |
| 非今天（拖拽探索） | **随拖拽位置照亮** | 用户在回顾那天 |

### 架构决策

| 决策 | 选择 | 理由 |
|------|------|------|
| 照亮状态谁算？ | **父组件算好，prop 传入** | 只差一层，Context 无额外收益且增加调试难度 |
| 状态过渡动画？ | **无。直接 snap** | 自动模式切换在视线焦点处（自然）；探索模式快速滑动，动画会拖泥带水 |
| active 脉冲光晕？ | `state==='active'` 时渲染 Animated.View | 持续动画（表达正在），不是过渡动画 |

### TimeRiver 探索联动链

```
用户长按 TimeRiver 拖拽
  → onExploreTime(mins)
  → effectiveMins = exploreTimeMins
  → pointerY 移动 + 照亮状态全部重算 + 药丸文字更新

用户松手
  → onExploreTime(null)
  → effectiveMins = currentTimeMins
  → 全部还原
```

---

## 组件树与文件

```
<ScrollView>
  <DawnHeader />
  <TimeRiver />
  <View style={position: relative}>      ← ⛔ 必须 relative
    [时间轴分段: sunrise → gaps → actions → sunset → trailing]
    <NowPointerOverlay />                 ← ⛔ 必须在此容器内
  </View>
  <MomentBubble />
  <LinkedThoughtsSection />
</ScrollView>
```

### 目标目录

```
breathing-timeline/
├── BreathingTimeline.constants.js   设计 Token
├── TimelineNode.js                  三列节点 × N 形态
├── ActionContent.js                 行动内容
├── NowPointerOverlay.js             意识指针
└── usePointerSystem.js              指针数学 + 手势
```

提取优先级：P0 usePointerSystem → P1 NowPointerOverlay → P2 TimelineNode → P3 constants

### 关键文件

| 文件 | 职责 | 状态 |
|------|------|------|
| `TidalFlowSection.js` | 主编排（含指针，待拆） | ~1200行 |
| `TidalEnergyRow.js` | 行动卡片 + 轴线段 | 现存 |
| `MomentBubble.js` | 指针松手气泡 | 现存 |
| `DaseinView.js` | 父容器 | 现存 |
| `sunTimes.js` | 日出日落查表 | 现存 |

### 技术决策

| 决策 | 理由 |
|------|------|
| FlexBox 行模型 | 够用；absolute 有首帧闪烁 |
| 不用 SVG/Canvas | 依赖重，映射复杂 |
| TimelineNode children slot | 行动内容作为 children 传入 |
| 保留 TidalEnergyRow | 朝向视角/不定时行动仍需 |

---

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **行动=唯一映射锚点** | 自然标记不参与 timeToY/yToTimeMins | ← 跨日落指针卡死 |
| 🔴 | **后行动映射至午夜** | `postEndMins=1439`，基于 `last.endMins` | ← 深夜 clamp |
| 🔴 | **指针在行动容器内** | absolute 在 relative 内部 | ← top 偏移 |
| 🔴 | **Ref-Sync** | PanResponder 回调通过 ref 读 state | ← 闭包跳位 |
| 🔴 | **Token 唯一性** | 三列尺寸/颜色引用 AXIS，禁止魔数 | ← 对齐崩溃 |
| 🟡 | **灵魂色着色** | `getSoulAttribute(color_type).color` | ← 硬编码 |
| 🟡 | **BAR_INSET=18** | 改 padding/margin 必须同步 | ← 色条偏移 |
| 🟡 | **后行动动态空间** | `min(100, 20+h×16)` px | ← 固定20px不动 |
| 🟡 | **自然标记近似法** | getSunTimes(month) 查表，禁止 GPS | ← 权限摩擦 |
| 🟡 | **间隙最小触控** | ≥15min + 触控区 ≥44px | ← 误触 |
| 🟡 | **轴线样式** | 行动段灵魂色●8px；间隙段虚线1.5px | ← 打破整体 |
| 🟡 | **自然标记左列对齐** | 时间在 timeCol，标签在 contentCol | ← 视觉统一 |
| 🟡 | **指针方向** | 圆点左、横线中、药丸右 | ← 曾放反 |
| 🟡 | **间隙不展开** | Ma 压缩即哲学，禁止为指针精度展开间隙 | ← 无行动=无存在 |
| 🟡 | **effectiveMins 单源** | 指针位置/照亮/标签都从一个值派生 | ← 状态分裂 |
| 🟡 | **照亮无过渡动画** | 状态变化直接 snap，禁止 fade | ← 探索模式拖泥带水 |

## 核查清单

- [ ] 🔴 坐标映射只用行动（自然标记不参与）？
- [ ] 🔴 `postEndMins=1439`，基于 `last.endMins`？
- [ ] 🔴 指针在 relative 容器内部？
- [ ] 🔴 PanResponder 用 ref？
- [ ] 🔴 AXIS Token，无魔数？
- [ ] 🟡 灵魂色，非硬编码？
- [ ] 🟡 BAR_INSET 同步？
- [ ] 🟡 后行动空间动态？
- [ ] 🟡 轴线样式对？指针方向对？
- [ ] 🟡 effectiveMins 是唯一时间真相源？
- [ ] 🟡 照亮状态父组件算好 prop 传入？

## 交叉引用

| 场景 | Skill |
|------|-------|
| 当下页编排 / 弹窗 | `mod-schedule-homepage` |
| TimeRiver | `mod-time-river` |
| 回调转发 | `mod-schedule-homepage` §跨模块数据流 |
| 拖拽手势 | `sys-gesture-principles` |
| UI 样式 | `sys-ui-design` |
