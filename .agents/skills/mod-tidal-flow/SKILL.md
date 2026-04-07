---
name: mod-tidal-flow
description: 涉及当下行动模块（时间轴 / 行动 / 意识指针 / 当下记录）修改时必须参照
---

# 当下行动模块

> **时间指针是核心真相源**。Rail 时间轴匹配指针，行动卡片匹配时间轴。
> 三者通过 `ACTION_DOT_CENTER = 20` 这一唯一常数锁定对齐。

## 四个子模块

| # | 子模块 | 职责 |
|---|--------|------|
| 1 | **Rail 时间轴** | 静态时间轨迹，行动圆点锚点，日出/落自然标记 |
| 2 | **行动（TidalEnergyRow）** | 行动卡片 + 右滑打卡 + 能量进度条 |
| 3 | **时间指针（NowPointerOverlay）** | 意识指针，胶囊状态机，拖拽手势 |
| 4 | **当下记录（DayRecordCard）** | 日记 + 想法双 Tab，点击 notebook 或「记录」触发 |

## 核心对齐架构

### ACTION_DOT_CENTER = 20（唯一锚点）

| 派生常数 | 公式 | 值 | 控制什么 |
|---------|------|-----|---------
| `RAIL_DOT_TOP` | CENTER - RADIUS(4) | 16 | 圆点 top |
| `CARD_PADDING_TOP` | CENTER - lineHeight/2(11) | 9 | 卡片 paddingTop |
| `AXIS_LINE_TOP` | CENTER + RADIUS(4) | 24 | 轴线 top |

**修改对齐 → 只改 ACTION_DOT_CENTER，其余自动派生。**

### X 轴：行动圆点 x=40，指针圆点 x=40，金线起点 x=47

### 坐标映射

| 函数 | 逻辑 |
|------|------|
| `timeToY(mins)` | anchor.y + ACTION_DOT_CENTER + 行动间线性插值 |
| `yToTimeMins(y)` | 二分搜索逆映射（15次迭代），禁手写逆 |
| `getNodeState(start, effective, end)` | → past/active/future，仅用于指针胶囊 |

### 时间真相源

```
effectiveMins = isDragging ? yToTimeMins(dragY)
              : exploreTimeMins ?? currentTimeMins
```

唯一值。指针位置、时间标签、胶囊状态全部从此派生。

## 胶囊状态机

```
1. 当下（未拖拽 && isToday）: 时间 | 记录想法 → openThoughtsTab()
2. 拖到某时段 · nearMoment(±15min): 时间 | {想法标题} ◇ → 查看该想法
3. 拖到过去 · 无 nearMoment: 时间 | 记录行动 → 添加行动(预填时间)
4. 拖到未来 · 无 nearMoment: 时间 | 安排行动 → 添加行动(预填时间)
```

## 当下记录

| 入口 | 触发 | 打开 Tab |
|------|------|---------|
| 右上角 notebook 图标 | onPress | 日记 |
| 指针胶囊「记录想法」 | onCapture | 想法 |

- 日记：`cat_thought_diary` 分类下的 thought，debounce 1.5s 保存
- 想法：普通 `type='thought'`，快速输入行
- `isDiaryView=true` 时完全替换行动列表区域

## 铁律

| # | 级 | 铁律 | 约束 | ← 违反后果 |
|---|---|------|------|-----------
| 1 | 🔴 | **ACTION_DOT_CENTER 唯一来源** | 所有对齐值从此常数派生，禁本地魔数 | Y 不一致 |
| 2 | 🔴 | **onLayout 在最外层 View** | 注册在 TidalEnergyRow 最外层。layout.y 相对直接父容器 | 指针偏高 |
| 3 | 🔴 | **指针 marginTop = -18** | height:36, marginTop:-18 垂直居中，禁改 | 偏高/偏低 |
| 4 | 🔴 | **自然标记 absolute** | 日出/落 position:absolute，禁嵌入 flex 行 | 坐标分裂 |
| 5 | 🔴 | **行动 = 唯一映射锚点** | 自然标记不参与 timeToY | 指针卡死 |
| 6 | 🔴 | **effectiveMins 单源** | 指针/标签/胶囊全从一个值派生 | 三套状态 |
| 7 | 🔴 | **getNodeState 仅用于胶囊** | 禁用于行动卡片样式 | 胶囊错误 |
| 8 | 🔴 | **Ref-Sync** | PanResponder 回调通过 ref 读 state | 闭包跳位 |
| 9 | 🔴 | **actionsContainer overflow:visible** | 指针金线需溢出 | 截断 |
| 10 | 🔴 | **凌晨 +1440 有条件** | 仅最后行动 >22:00 结束时启用 | 指针跑底 |
| 11 | 🔴 | **胶囊 = 上下文状态机** | 四种状态映射（见上方） | 意图混淆 |
| 12 | 🔴 | **Moment 存储** | type='thought', parent_id='此刻书单' + moment_meta | 查询不命中 |
| 13 | 🔴 | **指针 = 三层针线** | 辉光底影+主针线+刻入点，禁止圆珠/胶囊 | 视觉不统一 |
| 14 | 🔴 | **Rim Highlight = 渐变内嵌** | 白色高光混入主针线渐变，禁外起独立高光层 | D1.B |
| 15 | 🔴 | **今天/非今天 UI 一致** | 指针无动画区分 | D2.B |
| 16 | 🔴 | **拖拽 setState 150ms 节流** | setDragTimeStr 节流。指针视觉 Animated 不受影响 | 掉帧 |
| 17 | 🔴 | **Ma 压缩 + 对称 spacer** | maSpacing=min(20,4+2.5·log₂(gap+1))。timeToY 终点=1439 | 底部时间不到 23:59 |
| 18 | 🔴 | **Rail = 静态双层线** | 弥散光+核线，全局统一，不随指针变化 | Rail 断裂 |
| 19 | 🔴 | **行动卡无照亮** | 无 past/active/future 分区，无 opacity 变化 | 圆点消失 |
| 20 | 🔴 | **间隙无文字标签** | Ma 间隙只有空白+Rail，禁显示时长文字 | 噪音 |
| 21 | 🔴 | **时间轴对齐标题基准线** | actionsContainer 无额外 paddingHorizontal | 不对齐 |
| 22 | 🔴 | **当下记录 = 四子模块之一** | DayRecordCard 和 Rail/行动/指针平级 | 散乱 |
| 23 | 🔴 | **两个入口对应 Tab** | notebook→日记；指针「记录」→想法 | 意图混淆 |
| 24 | 🔴 | **三模块分离** | 指针(usePointerSystem)/映射(timeMapping)/视觉(NowPointerOverlay)/业务(TidalFlowSection) | 上帝hook |
| 25 | 🔴 | **拖拽 = 跟手指 + 二分搜索** | 视觉跟手指，时间用 yToTime 二分逆。禁手写逆/纯数学 minsPerPx | 时间视觉脱节 |
| 26 | 🟡 | **灵魂色引用 Token** | getSoulAttribute(color_type).color | 色彩不一致 |

## Resources 子文件路由

| 工作场景 | 必读文件 |
|---------|---------|
| TimeRiver 曲线/弹性带/探索手势 | `resources/time-river.md` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `TidalFlowSection.js` | 编排层 |
| `TidalEnergyRow.js` | 行动卡片 + Rail 轴线段 |
| `DayRecordCard.js` | 当下记录面板 |
| `breathing-timeline/BreathingTimeline.constants.js` | 对齐常数 + 工具函数 |
| `breathing-timeline/timeMapping.js` | 纯函数映射 |
| `breathing-timeline/usePointerSystem.js` | 指针位置 + 手势 |
| `breathing-timeline/NowPointerOverlay.js` | 指针 UI |
| `DaseinView.js` | 父容器 |
| `shared/components/charts/TimeRiver.js` | 时间河流渲染 |
| `shared/components/charts/useTimeRiverData.js` | 时间河流数据 |
| `shared/components/charts/useTimeRiverExplore.js` | 时间河流交互 |

## 交叉引用

| 场景 | Skill |
|------|-------|
| 当下页编排 / 弹窗 | `mod-schedule-homepage` |
| 拖拽手势原则 | `sys-gesture-principles` |
| UI 样式系统 | `sys-ui-design` |
| 想法编辑器引擎 | `eng-thought-template` |
