# 时间河流 (TimeRiver)

> 核心可视化组件 — 回答「我的时间流向了哪里」。渲染引擎 `react-native-svg`。
> **文件**：`shared/components/charts/TimeRiver.js` + `useTimeRiverData.js` + `useTimeRiverExplore.js`

## 两种使用场景

| 场景 | 容器 | 天数 | Pinch |
|------|------|------|-------|
| 首页倒影 | DaseinView GlassCard | 固定 7 天 | 禁用 |
| 详情回放 | EnergyArcDetailScreen | 默认 30 天 | 启用但非主控件 |

## EnergyArcDetail UI 合同

> `EnergyArcDetailScreen` 的产品语义是「时间河流详情页」：回看过去时间里真实发生过的行动、想法、日记和此刻。
> 它不是统计仪表盘，也不是首页 TimeRiver 卡片的等比放大。

### 页面结构

| 区块 | 合同 |
|------|------|
| 导航标题 | 由 route header 显示「时间河流」 |
| 首张图表卡 | 标题使用「流动概览」，只作为过去 30 天的紧凑轮廓 |
| 主体列表 | 标题使用「过去的时间」，按日期倒序分组 |
| 时间条目 | 行动专注、想法、日记、此刻都必须落为可读条目 |

### 空态

- `focusDailyData` 没有真实分钟，且无想法/日记/此刻记录时，视为空态。
- 空态也必须显示静默河床；时间仍在流动，不能因为用户没记录就把河流拿掉。
- 空态禁止显示 `0m / 0m` 统计卡；除非显式关闭 `showIdleRiver`，否则不显示覆盖式「等待第一滴水」文案。

### 数据态

- 图表区只表达轮廓，默认高度保持紧凑；详细信息交给下方日期回放。
- 不再常驻显示日均、最高记录、时间密度等统计控件；统计不是本页主语义。
- 日期分组必须能回答：「这一天具体发生过哪些行动和想法？」
- 行动条目读取 `focus_sessions`；想法/日记读取 `thoughts`；此刻读取 `moment_meta`。
- 只有想法/日记/此刻而没有行动时，也必须画出过去时间河流：记录密度可作为视觉流量，但必须隐藏 `min` 指标标签，避免伪装成专注分钟。
- 字号遵守系统阶梯：区块标题 `17/24/600`，条目标题 `15/24/500`，说明 `13/18/500`，时间戳 `11/14/500`。
- 卡片圆角统一 `20`，边界只用 `hairline + adaptive color`，阴影保持 L1。

## 金色曲线

- Catmull-Rom 平滑 → SVG `C` cubicTo，禁止 `lineTo` 折线
- 辉光底层：`strokeWidth: 8`，`rgba(245,166,35,0.15)`
- 主曲线：`strokeWidth: 2.5`，SVG LinearGradient `['#E8963C', '#F5A623', '#FFD700']`
- 呼吸光点：金色 r=10 + 白色 r=2.5，scale 1↔1.8，3000ms 循环，拓扑咬合曲线末端

## 弹性河岸算法

```
1. 惯性底盘:   EMA(α=0.25)，初始值=全局均值
2. 能力天花板: 7天 rollingMax → EMA(α=0.3)
3. 基线底线:   7天 rollingMin → EMA(α=0.3)
4. 最小宽度:   离中心至少 ±15min
5. 暖启动:     前3天 warmupScale = min(1, i/3)
```

## 探索游标状态机

```
Idle ──[长按 400ms]──→ Exploring
  │                       ├── 游标跟手（竖线 + 光点 + 时间标签）
  │                       ├── 跨天 → Haptics + 同步 selectedDate
  │                       ├── 命中寄生珠(≤12px) → 想法悬浮卡片
  │                       └── onExploreTime(mins) → TidalFlow 指针/胶囊同步（不得改变行动排版）
  │                   [松手] → 驻留 2 秒 → fade out → Idle
  └──[位移 > 6px]────→ 取消长按
  └──[< 400ms]────────→ Tap 穿透跳转（onPress）
```

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **渲染 = SVG** | react-native-svg 渲染静态图形；交互覆盖层用 RN View | ← 分层 |
| 🔴 | **0 值不贴底** | `bottomReserve` 首页≥22%，全景 25%。没做事 ≠ 失败 | ← 哲学 |
| 🔴 | **无记录也有河床** | `TimeRiver` 默认 `showIdleRiver=true`：没有专注/记录时仍画低位静默河流，不盖空态文案 | ← 时间仍流动 |
| 🔴 | **无 Y 轴网格** | 只允许极淡底线或数字 | ← 河流 ≠ 图表 |
| 🔴 | **Tap = 穿透跳转** | tap 直接触发 onPress，非选日 | ← 流动感 |
| 🔴 | **Pinch 仅全景页** | `.enabled(!weekNav)` | ← 首页坐标禁突变 |
| 🔴 | **首页固定7天** | 禁首页加天数切换 | ← 全景页专属 |
| 🔴 | **曲线止于今天** | 不延伸到未来 | ← 用户决策 |
| 🔴 | **河岸与金线同地平线** | 首页 7 天视图即使含未来占位，河岸带也必须和金线一样止于今天，不得在右侧继续长出“空河道” | ← 视觉分裂 |
| 🔴 | **河岸必须包住金线** | 弹性带可以表达稳态区间，但几何上必须包含金色主曲线；禁止出现峰值或低谷冲出河道 | ← 河流失真 |
| 🔴 | **河岸包络要按密集曲线二次收口** | 不能只在稀疏控制点上做 `±minWidth` 后直接平滑；必须先插值出 dense river，再按金线对上/下河岸做二次包络 | ← 尖峰穿模 |
| 🔴 | **无曲线下方面积填充** | 曲线只画线不填面 | ← 面积图语义矛盾 |
| 🔴 | **坐标系共用** | 曲线/弹性带/寄生珠/触控层同一套公式 | ← 偏移 |
| 🔴 | **safePeak 包含河道** | `max(dataPeak, maxUpperEmaProjection)` | ← 河道被砍平 |
| 🔴 | **单 PanResponder** | 统一 tap + 长按 + 探索 | ← 手势冲突 |
| 🔴 | **sync useEffect 禁含 pointerY** | 首帧 pointerY=null 时 TimeRiver 就需要收到 progress | ← 首帧丢失 |
| 🔴 | **探索只驱动指针层** | `onExploreTime(mins)` 只能进入 `NowPointerOverlay` / 胶囊状态；禁止作为 `packProjectedActionRows` 或行动 labelTop 的输入 | ← 指针推动行动 |
| 🟡 | **今天◉永远可见** | 探索游标不覆盖 activeDot | ← 丢失锚点 |
| 🟡 | **寄生珠零合并** | 每条独立 r=2 | ← 数据诚实 |
| 🟡 | **探索驻留 2s** | 松手后延迟 fade out | ← 给阅读时间 |
| 🟡 | **光点用 transform** | 呼吸灯 overlay 禁用 left/top | ← LayoutAnimation 污染 |
