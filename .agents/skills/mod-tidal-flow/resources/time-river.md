# 时间河流 (TimeRiver)

> 核心可视化组件 — 回答「我的时间流向了哪里」。渲染引擎 `react-native-svg`。
> **文件**：`shared/components/charts/TimeRiver.js` + `useTimeRiverData.js` + `useTimeRiverExplore.js`

## 两种使用场景

| 场景 | 容器 | 天数 | Pinch |
|------|------|------|-------|
| 首页倒影 | DaseinView GlassCard | 固定 7 天 | 禁用 |
| 全景沉浸 | EnergyArcDetailScreen | 14/30/90 可切换 | 启用 |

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
  │                       └── onExploreTime(mins) → TidalFlow 指针同步
  │                   [松手] → 驻留 2 秒 → fade out → Idle
  └──[位移 > 6px]────→ 取消长按
  └──[< 400ms]────────→ Tap 穿透跳转（onPress）
```

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **渲染 = SVG** | react-native-svg 渲染静态图形；交互覆盖层用 RN View | ← 分层 |
| 🔴 | **0 值不贴底** | `bottomReserve` 首页≥22%，全景 25%。没做事 ≠ 失败 | ← 哲学 |
| 🔴 | **无 Y 轴网格** | 只允许极淡底线或数字 | ← 河流 ≠ 图表 |
| 🔴 | **Tap = 穿透跳转** | tap 直接触发 onPress，非选日 | ← 流动感 |
| 🔴 | **Pinch 仅全景页** | `.enabled(!weekNav)` | ← 首页坐标禁突变 |
| 🔴 | **首页固定7天** | 禁首页加天数切换 | ← 全景页专属 |
| 🔴 | **曲线止于今天** | 不延伸到未来 | ← 用户决策 |
| 🔴 | **无曲线下方面积填充** | 曲线只画线不填面 | ← 面积图语义矛盾 |
| 🔴 | **坐标系共用** | 曲线/弹性带/寄生珠/触控层同一套公式 | ← 偏移 |
| 🔴 | **safePeak 包含河道** | `max(dataPeak, maxUpperEmaProjection)` | ← 河道被砍平 |
| 🔴 | **单 PanResponder** | 统一 tap + 长按 + 探索 | ← 手势冲突 |
| 🔴 | **sync useEffect 禁含 pointerY** | 首帧 pointerY=null 时 TimeRiver 就需要收到 progress | ← 首帧丢失 |
| 🟡 | **今天◉永远可见** | 探索游标不覆盖 activeDot | ← 丢失锚点 |
| 🟡 | **寄生珠零合并** | 每条独立 r=2 | ← 数据诚实 |
| 🟡 | **探索驻留 2s** | 松手后延迟 fade out | ← 给阅读时间 |
| 🟡 | **光点用 transform** | 呼吸灯 overlay 禁用 left/top | ← LayoutAnimation 污染 |
