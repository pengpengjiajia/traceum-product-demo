---
name: mod-time-river
description: 涉及时间河流(TimeRiver)组件修改时必须参照
---

# 时间河流 (TimeRiver)

> 核心可视化组件 — 回答「我的时间流向了哪里」。河流是包容生命波动的镜子，不是零和的仪表盘。

## UI 视图

### 首页模式（weekNav = true，DaseinView 内嵌）

```
┌──────────────────────────────────────────┐
│  D-4  D-3  D-2  D-1   ◉今   D+1   D+2  │ ← 7天固定窗口
│                                          │
│          ╱  ﹏   弹性河岸上界  ╲           │ ← 虚线 opacity 0.15
│       ╱ﾝ    ~~~~金色曲线~~~~●            │ ← Catmull-Rom + 呼吸光点
│     ╱         •  •    •                  │ ← 寄生珠 r=2
│    ╲﹏  弹性河岸下界  ╱                    │
│                                          │
│  248                                     │ ← EMA 基数值（极淡）
│ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─  │ ← 底线 opacity 0.03
└──────────────────────────────────────────┘
  后2天 = 虚线轨道（strokeDasharray="4 3", opacity 0.45）
```

### 全景模式（EnergyArcDetailScreen）

```
  [趋势文案：近7天均值 248m]    [14d] [30d] [90d]
  ┌──────────────────────────────────────┐
  │  （同首页，但天数可切换，支持双指捏合）   │
  │  （有趋势文案行 + 缩放档位按钮）        │
  └──────────────────────────────────────┘
```

---

## 金色曲线（The Action Trace）

### 视觉

- Catmull-Rom 平滑：`computeBezierPath()` 原生 SVG `C` 指令，禁止 `L` 折线
- 颜色：`RIVER_COLOR = '#F5A623'`，`strokeWidth: 2.5`
- 情绪呼吸：每天一段，`strokeOpacity` 按 `moodToOpacity()` 微调
- 呼吸光点：金色 `r=5` + 白色 `r=2.5`，`scale 1↔1.8`，`opacity 1↔0.5`，3000ms 循环
- 拓扑咬合：光点 = 曲线末端笔尖，X/Y 严格重合

### 操作逻辑

Tap 穿透跳转（→ onPress）。选天唯一路径 = 长按探索拖拽。

### 技术细节

**情绪→opacity 映射**：

| 🔥 花开 ≥4 | 😊 晴天 ≥3 | 😐 花落 ≥2 | 😣 霜降 <2 | 无数据 |
|---|---|---|---|---|
| 1.00 | 0.75 | 0.50 | 0.25 | 0.35 |

**后2天虚线轨道**：高度 = 规划行动的计划总分钟数，`strokeDasharray="4 3"`，`strokeOpacity: 0.45`

**坐标系**：
```
PAD_X = 6, PAD_TOP = 8, RIVER_COLOR = '#F5A623'
weekNav: colW = usableW / 7, 曲线点 = PAD_X + colW/2 + i*colW
全景:    stepX = usableW / (days-1), 曲线点 = PAD_X + i*stepX
```

**铁律**：曲线点 / 弹性带 / 寄生珠 / 触控层**共用同一套坐标公式**。

---

## 弹性河岸（The Homeostasis Tunnel）

### 视觉

半透明带状区域，上下界虚线 `strokeOpacity: 0.15`，填充渐变 `0.15/0.06/0.15`。

- 窄河道 = 节奏稳定（自律的证据）
- 宽河道 = 弹性范围大（有爆发有休息）
- 穿透上界 = 超越近期极限
- 跌破下界 = 低于近期底线

### 操作逻辑

纯展示，无交互。

### 技术细节

**算法**（Smoothed Min-Max Envelope）：
```
1. 惯性底盘:   EMA(α=0.25)，初始值=全局均值
2. 能力天花板: 7天 rollingMax → EMA(α=0.3)
3. 基线底线:   7天 rollingMin → EMA(α=0.3)
4. 最小宽度:   离中心至少 ±15min
5. 暖启动:     前3天 warmupScale = min(1, i/3)
```

**Y 轴哲学**：0 值在纵向中轴偏下（`bottomReserve`），不贴底。没做事 ≠ 失败。
- 首页(≤120px)：`bottomReserve = 22%`（不能低于 20%，否则曲线视觉贴底不高级）
- 全景：`bottomReserve = 25%`

**`safePeak` 必须取 `max(dataPeak, maxUpperEmaProjection)`**，否则河道被 clamp 形成平顶。

---

## 寄生珠（The Curve-Anchored Pearl）

### 视觉

想法/日记的意识纹理标记，寄生于曲线本体。`r=2`，`fillOpacity=0.65`，每条独立渲染，**不合并**。

### 操作逻辑

探索游标经过珠子命中区（≤12px）→ 浮现想法悬浮卡片：
- 标题（1行 12px 粗体）+ 摘要（2行 11px 浅灰）+ 时间类型（10px 金色圆点前缀）
- 180px 宽，`borderRadius: 12`，毛玻璃白色，金色阴影
- 点击卡片 → 跳转 BioDetailScreen，清除探索状态

### 技术细节

X = `created_at` 毫秒时间戳 → 窗口内进度 → 物理 X 坐标。
Y = 曲线在该 X 处的插值（遍历 `realPts` 线性插值）。

---

## 探索游标（Long-Press Exploration）

### 视觉

金色竖直高亮线 + 日期标签 + 曲线交点光点。fade in 200ms / fade out 300ms。

### 操作逻辑

**状态机**：
```
Idle ──[长按 400ms]──→ Exploring
  │                       │
  │                   [拖拽中]
  │                       ├── 游标三要素跟手（竖线 + 光点 + 时间标签）
  │                       ├── 跨天 → Haptics + 同步 selectedDate
  │                       ├── 命中寄生珠 → 浮现想法悬浮卡片
  │                       └── onExploreTime(mins) → TidalFlow 指针同步
  │                       │
  │                   [松手]
  │                       └── 驻留 2 秒 → fade out → Idle
  │
  └──[位移 > 6px 且未激活]──→ 取消长按（wasDrag = true）
  └──[< 400ms 松手]────────→ Tap 穿透跳转（onPress）
```

### 技术细节

- 单 PanResponder 统一处理 tap + 长按 + 探索，禁止多个点击区
- Ref-Sync：所有回调（onPress/onDayPress/onScrollLock/onExploreTime）通过 ref 读取
- `xToDateInfo(locationX)` → `{ date, dayIdx, dayProgress }`
- `findNearestPearl(lx)` → 12px 命中区查找

---

## 两种使用场景

| 场景 | 容器 | 天数 | 特性 |
|------|------|------|------|
| 首页倒影 | DaseinView GlassCard | 固定 7 天 | Pinch 禁用，compact 隐藏趋势文案 |
| 全景沉浸 | EnergyArcDetailScreen | 14/30/90 可切换 | Pinch 启用，有趋势文案 + ZOOM 按钮 |

---

## 组件树

```
<GestureDetector gesture={pinchGesture.enabled(!weekNav)}>
<View onLayout>
  {!compact && !weekNav && 趋势文案行}
  <View position="relative" height={height}>     ← 定位基准容器
    <SVG>
      L1: bandPath(弹性河岸)  L2: dayArcSegments(金色曲线)
      L3: 底线+刻度+EMA读数   L4: 寄生珠      L5: activeDot(呼吸光点)
    </SVG>
    <View touchLayer PanResponder />              ← left/right = PAD_X
    <Animated.View 探索游标 pointerEvents="none" />
    {explorePearl && <Animated.View 想法卡片 pointerEvents="box-none" />}
    <Animated.View 呼吸灯 />
  </View>
  {!hasData && "等待第一滴水"}
</View>
</GestureDetector>
```

## 数据管线

```
focusDailyData ──→ dayBars ──→ mapY ──→ sparseReal ──→ computeBezierPath ──→ realPath
moodDailyData  ──→ moodMap ──→ dayArcSegments（每天一段 opacity）
textureDetailedData ──→ created_at → X 进度 → interpolateYOnCurve → textureHitTargets
dayBars ──→ 滑动极值 EMA → sparseUpper/Lower → bandPath
```

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/shared/components/charts/TimeRiver.js` | 渲染层（SVG + 覆盖层 + 样式） |
| `src/shared/components/charts/useTimeRiverData.js` | 数据层（dayBars / 曲线 / 河岸 / 寄生珠 / 趋势文案） |
| `src/shared/components/charts/useTimeRiverExplore.js` | 交互层（PanResponder + 探索状态机） |
| `src/features/Schedule/components/DaseinView.js` | 首页宿主 |
| `src/features/Schedule/screens/EnergyArcDetailScreen.js` | 全景详情页 |

---

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **相对坐标基线** | 0 值在纵向中轴偏下，不贴底 | ← 没做事 ≠ 失败 |
| 🔴 | **无 Y 轴网格** | 只允许极淡底线或数字 | ← 河流 ≠ 数据图表 |
| 🔴 | **Tap = 穿透跳转** | tap 直接触发 onPress 跳转详情页 | ← 时间河流是流动感，非离散日历 |
| 🔴 | **Pinch 仅全景页** | `.enabled(!weekNav)` | ← 首页坐标系禁止突变 |
| 🔴 | **首页固定7天** | 禁止首页加天数切换 | ← 该功能独属全景页 |
| 🔴 | **曲线止于今天** | 金色曲线只画到今天光点，不延伸到未来；禁止 futurePathStr 虚线轨道 | ← 2026-04-03 用户决策 |
| 🔴 | **无缩放按钮** | 全景页天数切换仅通过捏合手势，禁止渲染 ZOOM_LEVELS 按钮 | ← 捏合已覆盖，按钮是冗余 UI |
| 🔴 | **无曲线下方淡影** | 禁止 focusWash 面积填充，曲线只画线不填面 | ← 面积图语义与河流矛盾 |
| 🔴 | **坐标系共用** | 曲线/弹性带/寄生珠/触控层同一套公式 | ← 偏移 |
| 🟡 | **今天◉永远可见** | 探索游标不覆盖 activeDot | ← 丢失锚点 |
| 🟡 | **零展示** | 无数据留空，沉默即表达 | ← 强迫感 |
| 🟡 | **寄生珠零合并** | 每条独立 `r=2` | ← 数据诚实 |
| 🟡 | **探索驻留 2s** | 松手后延迟 fade out | ← 给阅读时间 |
| 🟡 | **光点用 transform** | 禁用 `left/top` | ← LayoutAnimation 污染 |
| 🟡 | **safePeak 包含河道** | `max(dataPeak, maxUpperEmaProjection)` | ← 河道被砍平 |
| 🟡 | **单 PanResponder** | 统一 tap + 长按 + 探索 | ← 手势冲突 |
| 🟡 | **SVG+Overlay 隔离** | 包在 `position: relative` 容器 | ← 布局漂移 |
| 🟢 | **颜色统一** | `RIVER_COLOR` 常量 | ← 一致性 |

## 核查清单

- [ ] 🔴 无 Y 轴标注、无柱子？
- [ ] 🔴 坐标公式共用 `PAD_X + colOffset + i * stepX`？
- [ ] 🔴 首页 Pinch 已禁用？
- [ ] 🔴 Tap → 触发 onPress 跳转详情页（非选日，非切换状态）？
- [ ] 🔴 SVG + Overlay 在 relative 容器内？
- [ ] 🔴 高频元素用 transform 非 left/top？
- [ ] 🟡 曲线用 computeBezierPath 的 C 指令？
- [ ] 🟡 触控层是单 PanResponder？
- [ ] 🟡 safePeak 包含 maxUpperEmaProjection？
## 交叉引用

| 场景 | Skill |
|------|-------|
| 宿主容器 / TidalFlow 同步 | `mod-schedule-homepage` `mod-tidal-flow` |
| 手势（捏合） | `sys-gesture-principles` |
| 灵魂色 | `sys-ui-design` |
| 嵌入目标详情 | `mod-goal-system` |
