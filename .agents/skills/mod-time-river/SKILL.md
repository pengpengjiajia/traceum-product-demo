---
name: mod-time-river
description: 涉及时间河流(TimeRiver)组件修改时必须参照
---

# 时间河流 (TimeRiver)

> **定位**：核心可视化 — 回答「我的时间流向了哪里？」。河流是镜子，不是仪表盘。
>
> **哲学锚点**：`product_philosophy.md` §4 能力弧线 — 「弧线不是数据图表。弧线是**时间的镜子**」

## 模块职责

- ✅ 7 日/14/30/90 日专注趋势的有机可视化
- ✅ 弹性河岸（变构稳态带）反映生活弹性
- ✅ 情绪驱动的每天曲线分段透明度
- ✅ 生命纹理标记（想法/日记）
- ✅ 趋势微文案（连续 N 天上升/下降、近 7 天均值）
- ✅ 统一触控层（单 Pressable + 坐标命中检测）
- ❌ 不做具体数值标注（无 Y 轴刻度）
- ❌ 不做柱状图（已删除 — 铁律 #7）

## 视觉骨架 (UI Topology)

```text
┌────────────────────────────────────────────────────────┐
│ [💧 TimeRiver 画布区域]                                 │
│                                                        │
│                    (最高点)                            │
│                       ╭─╮                              │
│  L1 弹性河岸带 ┈┈┈┈┈┈╱ ░ ╲┈┈┈┈ L3纹理标记 (♦想法 / ●日记)│
│               ┈┈┈┈┈╭──░──╮┈┈┈┈┈                       │
│   L2 主曲线 ────╮  │ ░  ╰─╮                            │
│                 ╰─╯        ╰────────                   │
│ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │
│ [坐标锚点]: (11日) (12日)                               │
└────────────────────────────────────────────────────────┘
```
*(注：没有任何 Y 轴数值标签、没有柱状图，纯粹的有机曲线与光点沉浸表达)*

## 操作映射 (Interaction Map)

### 全局手势交互
- **[双指捏合 / 展开]**：触发 PinchGestureHandler。横向捏合/放大可在 `7天 / 14天 / 30天 / 90天` 的时间跨度（`dateRange`）内进行平滑切换，伴随 `Haptics.Light` 确认感反馈。
- **[长按组件整体]**：触发 `onLongPress` → 跳转到专用的 **EnergyArcDetail**（能量弧线独立详情页）以供分析。

### 局部点击交互
- **[点击横坐标某天位置]**：触发 `onDayPress(dateStr)`，借助 `LayoutAnimation` 过渡，底部宿主页面（如 DaseinView 当下页）的所选日期会被切换为当天，并同步刷新下方的行动列表。
- **[点击纹理标记 (L3)]**：若某天曲线上悬浮有对应的菱形(♦)或圆点(●)，触发 `onPress` 将在原位附近弹出一个优雅的遮罩卡片，预览当天的想法记录或日记内文。

## 三层视觉结构

| 层 | 元素 | 核心参数 |
|----|------|----------|
| L1 | 弹性河岸 | 滚动 σ（7 天窗口），极淡金色渐变 `opacity: 0.04~0.06` |
| L2 | 金色主曲线 | `RIVER_COLOR = '#F5A623'`，Catmull-Rom 平滑，按天分段渲染 |
| L3 | 纹理标记 | 想法 = 菱形 `#5AC8FA`，日记 = 圆点 `#FF9F0A` |
| — | 端点光点 | 金色呼吸灯 `duration: 3000ms`，存在感锚点 |

## 坐标系统

```
// 7 日模式（weekNav）
colW = usableW / 7
position(i) = PAD_X + colW/2 + i * colW

// 全景模式（14/30/90 日）
stepX = usableW / (days - 1)
position(i) = PAD_X + i * stepX
```

> **铁律**：SVG 曲线点 / 弹性带 / 纹理标记 / 日期药丸 **共用同一套坐标公式**。

## 数据流

```
Props 输入:
  streamData        → [{ date, colorType, minutes }]  → 主导灵魂色
  focusDailyData    → [{ date, minutes }]              → 曲线高度
  moodDailyData     → [{ date, avgMood }]              → 情绪 opacity
  lifeTextureData   → [{ date, thoughts, diaries }]    → L3 标记

计算管线:
  dateWindow → dayBars(聚合) → mapY(缩放) → sparseReal → Catmull-Rom → realPath
                                          → σ 计算 → sparseUpper/Lower → bandPath
  dayArcSegments: 每天一段 Path，opacity = moodToOpacity(mood)
```

## 情绪→opacity 映射

| 情绪 | avgMood | opacity |
|------|---------|---------|
| 🔥 花开 | ≥ 4 | 1.00 |
| 😊 晴天 | ≥ 3 | 0.75 |
| 😐 花落 | ≥ 2 | 0.50 |
| 😣 霜降 | < 2 | 0.25 |
| 无数据 | null | 0.35 |

## 弹性河岸计算

```
σ[i] = sqrt(Σ(actual[j] - mean)² / n),  j ∈ [max(0,i-6), i]
upper[i] = mapY(actual[i]) - σ_pixels
lower[i] = mapY(actual[i]) + σ_pixels
bandPath = upperPath + reverse(lowerPath) + Z
```

## 约束

1. **河流 ≠ 图表** — 不加 Y 轴、不加数值标注、不加柱子
2. **颜色统一** — 曲线/渐变/光点全部使用 `RIVER_COLOR`
3. **曲线必须 Catmull-Rom** — `computeSmoothPoints()`，禁用折线
4. **坐标必须对齐** — 日期药丸、曲线点、触控层共用 `PAD_X + colOffset + i * stepX`
5. **零展示** — 无数据的天不要造假，留空就是表达
6. **触控层统一** — 单 Pressable 处理日期 + 纹理命中，禁止 N 个绝对定位 TouchableOpacity
7. **趋势检测用 `totalMin`** — 不是 `emaVal`（字段不存在）

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/shared/components/charts/TimeRiver.js` | 组件本体（~825 行） |
| `src/shared/components/charts/EnergyArc.js` | 能量弧线组件 |
| `src/features/Schedule/components/DaseinView.js` | 宿主容器，传入 props |
| `src/features/Schedule/screens/EnergyArcDetailScreen.js` | 弧线详情独立页 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 宿主容器 DaseinView | `mod-tidal-flow` |
| 嵌入在目标详情中 | `mod-goal-system` |
| 涉及手势（捏合缩放） | `sys-gesture-principles` |
| 涉及灵魂色 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 河流不加 Y 轴、数值标注、柱子？
- [ ] 🔴 坐标公式 SVG/弹性带/纹理/药丸全部对齐？
- [ ] 🟡 曲线用 Catmull-Rom `computeSmoothPoints()`？
- [ ] 🟡 趋势检测用 `totalMin` 不是 `emaVal`？
- [ ] 🟡 触控层是单 Pressable，不是 N 个 TouchableOpacity？
