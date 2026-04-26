---
name: mod-tidal-flow
description: 涉及当下行动模块（时间轴 / 行动 / 意识指针 / 当下记录）修改时必须参照
---

# 当下行动模块

> **Rail 时间轴是行动布局真相源；时间指针是上层意识 UI。**
> 指针可以读取 `effectiveMins` 并覆盖在 Rail 上，但绝不能反向推动行动卡片或投影文字层移动。
> 行动圆点、指针刻痕通过 `ACTION_DOT_CENTER = 20` 这一唯一常数锁定对齐。

## 四个子模块

| # | 子模块 | 职责 |
|---|--------|------|
| 1 | **Rail 时间轴** | 静态时间轨迹，行动圆点锚点，日出/落自然标记 |
| 2 | **行动（TidalEnergyRow）** | 行动卡片 + 右滑打卡 + 能量进度条 |
| 3 | **时间指针（NowPointerOverlay）** | 意识指针，胶囊状态机，拖拽手势 |
| 4 | **当下记录（DayRecordCard）** | 日记 + 想法双 Tab，点击 notebook 或「记录」触发 |

## 最小稳定模型

> 后续实现必须先守住这个模型，再谈视觉和交互细节。

```
DaseinView
  ├─ 只负责日期 / 数据 / 顶层 overlay / nowStr
  ├─ TimeRiver 只负责日期探索与趋势图
  └─ TidalFlowSection 只负责在「时间轴」和「当下记录」之间切换

TidalFlowSection
  ├─ useTidalTimelineModel → sunTimes / timeRange / timelineHeight / currentIdx / daseinGroups
  ├─ usePointerSystem → effectiveMins / pointerY / drag 手势
  ├─ useTidalCapsuleState → 胶囊文案与点击行为
  ├─ useTidalRecordPanel → 日记 / 想法面板显隐与切换动画
  ├─ useTidalHeaderState → 当下 / 朝向 / 日期探索标题动画
  ├─ useTidalMomentState → nearMoment 匹配
  └─ TidalTimelinePane → 只做无行动 / 朝向 / 无定时 / 有定时四种分支路由

TidalTimelinePane
  ├─ QuietTimelinePane → 无行动 / 无定时行动的空河床
  ├─ TimedTimelinePane → 定时行动 Rail 投影 + 指针 overlay
  ├─ UntimedActionsPanel → 未定时行动列表
  └─ TidalDaseinGroupsView → 朝向分组
```

### 单一真相源

| 真相源 | 唯一拥有者 | 禁止 |
|--------|------------|------|
| 当前有效时间 `effectiveMins` | `usePointerSystem` | 在 `TidalFlowSection` / `NowPointerOverlay` 重新拼 `nowStr/explore/drag/fallback` |
| 时间轴模型 `sunTimes/timeRange/timelineHeight/currentIdx/daseinGroups` | `useTidalTimelineModel` | 在 `DaseinViewContent` 或渲染组件里重复计算动态高度、日期标签、当前行动、朝向分组 |
| Rail 坐标 | `timeMapping.js` | 根据行动卡 layout 反推坐标 |
| 行动文字避让 | `packProjectedActionRows` | 读取 pointer / explore / effective time |
| 时间轴分支路由 | `TidalTimelinePane` | 在路由组件里直接渲染 `TidalEnergyRow/ProjectedTimelineAction/Rail/NowPointerOverlay` |
| 胶囊语义 | `useTidalCapsuleState` | 在 `NowPointerOverlay` 或 `TidalFlowSection` 内写 mode/label 判断 |
| 当下记录面板显隐 | `useTidalRecordPanel` | 在 `TidalFlowSection` 内新增 `setIsDiaryView/setRecordCardTab` 状态分叉 |
| 标题展示状态 | `useTidalHeaderState` | 在 `TidalFlowSection` 内写 `targetTitle/displayedTitle/Animated.timing` |
| Moment 近邻 | `useTidalMomentState` | 在 `TidalFlowSection` 内扫描 `todayMoments`、持有 `showMomentBubble` 或挂回旧式 `MomentBubble` |
| 当下记录保存 | `DayRecordCard` 及其 hooks | 在时间轴组件里写保存逻辑 |

## 改动分区门禁

> 每次修改前必须先选择一个分区。除非用户明确要求重构，否则一次只改一个分区；跨分区修改必须在收尾说明原因和影响面。

| 分区 | 可以改 | 默认不能改 | 必跑门禁 |
|------|--------|------------|----------|
| Rail 坐标 / 高度 / 左右位置 | `BreathingTimeline.constants.js`, `timeMapping.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js`, `src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js` | `DayRecordCard`, `TimeRiver`, 数据保存, 胶囊业务 | `npm run audit:tidal-pointer-layout` |
| 指针拖拽 / 当前时间 | `usePointerSystem.js`, `NowPointerOverlay.js` | 行动排版、未定时行动、日记/想法保存 | `npm run audit:tidal-pointer-layout` |
| 行动投影 / 文字避让 | `ProjectedTimelineAction.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js` 的 `packProjectedActionRows` | 指针时间、TimeRiver 探索、DayRecord | `npm run audit:tidal-pointer-layout` |
| 当下记录 | `DayRecordCard.js`, `day-record/*` | Rail 坐标、行动排版、TimeRiver | `npm run audit:day-record-submit && npm run audit:day-record-empty-close` |
| TimeRiver 探索 | `TimeRiver.js`, `useTimeRiverData.js`, `useTimeRiverExplore.js` | Rail 高度、行动排版、DayRecord 保存 | `npm run audit:tidal-pointer-layout` |
| 朝向分组 | `TidalDaseinGroupsView.js` 与分组 model | Rail 坐标、指针、记录器 | `npm run audit:tidal-pointer-layout` |

### 禁止的补丁方式

- 禁止为了修一个显示问题，在 `TidalFlowSection` 同时改指针、记录器、TimeRiver、朝向分组。
- 禁止把“空态”“未定时行动”“今天无行动”写成三套时间轴。
- 禁止在渲染组件里新增业务真相源；渲染组件只能消费 model。
- 禁止用局部魔数移动 Rail、指针或行动文字；必须改 token 或纯布局函数。
- 禁止 `DaseinViewContent` import `resolveTimelineHeight`；父容器只能传入基础最小高度 token，动态高度由 `useTidalTimelineModel` 决定。
- 禁止恢复 `TidalTimelinePane.parts.js` 这种混合文件；布局、marker、空河床必须分文件持有。
- 禁止 `TidalTimelinePane.js` 直接渲染 `TidalEnergyRow`、`ProjectedTimelineAction`、`FullDayRail`、`NaturalMarker`、`MomentMarker` 或 `NowPointerOverlay`；它只能做分支路由。
- 禁止 `TidalFlowSection.js` 内联标题 fade、日期探索标题切换、Moment 近邻扫描或挂回旧式 `MomentBubble`；当前胶囊记录入口走 `DayRecordCard` 想法 Tab。
- 禁止在 Skill 里继续堆历史修补说明；新规则必须归入上面的分区门禁。

## 核心对齐架构

### ACTION_DOT_CENTER = 20（唯一锚点）

| 派生常数 | 公式 | 值 | 控制什么 |
|---------|------|-----|---------
| `RAIL_DOT_TOP` | CENTER - RADIUS(4) | 16 | 圆点 top |
| `CARD_PADDING_TOP` | CENTER - lineHeight/2(11) | 9 | 卡片 paddingTop |
| `AXIS_LINE_TOP` | CENTER + RADIUS(4) | 24 | 轴线 top |

**修改对齐 → 只改 ACTION_DOT_CENTER，其余自动派生。**

### X 轴：行动圆点 x=32，指针圆点 x=32，金线起点 x=39

### 坐标映射

| 函数 | 逻辑 |
|------|------|
| `dayTimeToY(mins, height, range)` | 日出前短缓冲 → 23:59 映射到完整 Rail 高度，凌晨睡眠不占主轴；行动只是投影节点 |
| `dayYToTime(y, height)` | `dayTimeToY` 的直接逆映射，拖拽时间必须从这里来 |
| `buildAnchors(actions, layouts)` | 仅用于跨越行动边界的触感，不再作为坐标真相源 |
| `getNodeState(start, effective, end)` | → past/active/future，仅用于指针胶囊 |

### 投影排版层

- **真实时间点和文字可读层必须分离**：行动圆点、自然标记、Moment、指针继续严格落在 `dayTimeToY`；行动标题/标签是投影文字层，必须经过避让排版。
- 密集时间点（如 18:00/18:30/18:50）只允许圆点真实聚集，文字不得叠在一起；必须用最小行距堆叠，并用轻连接线表达“文字属于哪个真实点”。
- 时间指针是上层 overlay：指针胶囊/金线移动时不得参与 `packProjectedActionRows`，不得改变行动标题/标签的 `labelTop`；若发生遮挡，只能调整指针视觉层（透明度、长度、zIndex），不能移动行动。
- Rail 左侧时间标签在密集点中只保留必要标签；隐藏的时间必须在投影文字层中补充，避免左列数字互压。
- 禁止把完整 `TidalEnergyRow` 直接 absolute 到时间点上作为定时行动渲染；定时行动应使用专门的投影组件，未定时行动才使用普通行动行。

### 时间真相源

```
effectiveMins = isDragging ? dayYToTime(dragY, railHeight)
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
- DayRecordCard 日记 Tab：iOS 工具栏必须贴键盘顶部；空内容不落空日记；选中文本时只出现一个轻量「摘成想法」动作，不弹重型二次面板；右上角是“完成提交”勾，不是取消关闭 X
- DayRecordCard 的“空内容”判断必须走共享 helper（`hasMeaningfulMarkdownContent`），禁止本地再写 `trim().length > 0`；纯 Markdown scaffold（如 `##`、`- [ ]`、`---`）只算空壳，不得落库
- DayRecordCard 显式点击“完成提交”后，卸载 cleanup 只能做兜底，不能再次 flush 同一份内容；否则会出现二次保存、二次刷新和键盘/焦点闪动
- `DayRecordCard` / `MomentBubble` 若需要 `KeyboardAvoidingView` 平台差异，必须读取 `@shared/platform/platformCapabilities`，禁止组件内继续写 `Platform.OS`

## 当下卡片与日内河床

- 首页「当下」卡片不是普通列表卡片，而是**今日时间画布**：时间轴有基础高度下限；定时行动越多，Rail 按行动密度继续增长，长到超过首屏时交给页面纵向滚动。
- `DaseinViewContent` 只负责 ScrollView 与玻璃卡片壳层；不得知道 Rail 动态增长算法。`TidalFlowSection → useTidalTimelineModel` 才能决定真实 `timelineHeight`。
- 时间轴不是由行动列表和 spacer 撑出来的：**Rail 先存在，行动、自然标记、moment、指针统一投影到 Rail**。
- 行动之间的时间间隔必须有真实高度：定时行动圆点始终通过 `dayTimeToY` 映射到 Rail；行动多到当前首屏高度无法保持最小可读间距时，只允许扩展 Rail 高度并交给页面滚动，禁止把定时行动压成普通列表。
- 今天没有行动时，**只渲染整日 Rail、自然标记、当前指针**；禁止显示居中文案、空态按钮或压力提示，禁止让 Rail 因无记录而消失。
- 有行动但没有定时行动时，仍渲染空河床，并把未定时行动放在下方；禁止把“未排进时间轴”误写成“没有行动”。
- 空河床也必须接入同一个指针手势：用户可以把指针拖到任意时间点，再记录想法或安排行动。
- 空河床提示只服务于“有行动但没有定时行动”的状态；完全没有行动时不得显示中心提示或 CTA。若显示 CTA，材质必须使用共享 token，禁止局部手写玻璃色值。

## 铁律

| # | 级 | 铁律 | 约束 | ← 违反后果 |
|---|---|------|------|-----------
| 1 | 🔴 | **ACTION_DOT_CENTER 唯一来源** | 所有对齐值从此常数派生，禁本地魔数 | Y 不一致 |
| 2 | 🔴 | **onLayout 在最外层 View** | 注册在 TidalEnergyRow 最外层。layout.y 相对直接父容器 | 指针偏高 |
| 3 | 🔴 | **指针 marginTop = -18** | height:36, marginTop:-18 垂直居中，禁改 | 偏高/偏低 |
| 4 | 🔴 | **自然标记 absolute** | 日出/落 position:absolute，禁嵌入 flex 行 | 坐标分裂 |
| 5 | 🔴 | **Rail = 唯一映射锚点** | 行动/自然标记/moment/指针全部通过 `dayTimeToY` 投影到清醒日 Rail；行动布局只做触感锚点 | 时间轴被列表撑坏 |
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
| 17 | 🔴 | **清醒日画布映射** | Rail 起点=日出前短缓冲，终点=23:59；禁止把 00:00 到日出前的睡眠时间完整计入主轴 | 日出被压到中段 / 行动挤在下半屏 |
| 18 | 🔴 | **Rail = 静态双层线** | 弥散光+核线，全局统一，不随指针变化 | Rail 断裂 |
| 19 | 🔴 | **行动卡无照亮** | 无 past/active/future 分区，无 opacity 变化 | 圆点消失 |
| 20 | 🔴 | **间隙无文字标签** | Ma 间隙只有空白+Rail，禁显示时长文字 | 噪音 |
| 21 | 🔴 | **时间轴对齐标题基准线** | actionsContainer 无额外 paddingHorizontal | 不对齐 |
| 22 | 🔴 | **当下记录 = 四子模块之一** | DayRecordCard 和 Rail/行动/指针平级 | 散乱 |
| 23 | 🔴 | **两个入口对应 Tab** | notebook→日记；指针「记录」→想法 | 意图混淆 |
| 24 | 🔴 | **三模块分离** | 指针(usePointerSystem)/映射(timeMapping)/视觉(NowPointerOverlay)/业务(TidalFlowSection) | 上帝hook |
| 25 | 🔴 | **拖拽 = 跟手指 + Rail 逆映射** | 视觉跟手指，时间用 `dayYToTime`；禁止根据行动行布局反推时间 | 时间视觉脱节 |
| 26 | 🟡 | **灵魂色引用 Token** | getSoulAttribute(color_type).color | 色彩不一致 |
| 27 | 🔴 | **当下模块按钮合同不可混写** | `GraphOverlay` 浮动收起钮用 `GlassAddButton`；`RetroactiveForm` 步进/日期箭头用 `InlineIconButton`；局部 modal 头部关闭/返回用 `ToolbarIconButton` | 再次长出第五类按钮 |
| 28 | 🔴 | **当下记录的富化只能是上下文增强，不是控件堆叠** | 优先使用 `diaryHintText`、选中摘录、轻反馈；禁止再长出第二排常驻操作区或重型确认弹窗 | 记录器变成小型编辑器面板 |
| 29 | 🔴 | **当下记录右上角 = 完成提交，不是取消** | 点击勾时必须按真实数据模型提交：日记 → `cat_thought_diary`；想法草稿 → `cat_thought_uncategorized`；两边都空时只收起，不生成记录 | 语义错位 / 数据不入真相源 |
| 30 | 🔴 | **无行动空河床不显示 CTA** | 完全没有行动时只留 Rail、自然标记、指针；有未定时行动时若显示 CTA，必须读取共享 token（如 `GLASS.surfaceDark`） | 再长出局部空态 |
| 31 | 🔴 | **当下记录空内容语义必须共用 helper** | 日记/想法/提交按钮态/卸载兜底四处统一使用 `hasMeaningfulMarkdownContent`，禁止四套判定 | 空壳 Markdown 被误存 |
| 32 | 🔴 | **显式提交后 cleanup 只兜底不重放** | `DayRecordCard` 点击勾后必须跳过卸载二次 flush；cleanup 只服务于异常离场/系统回收 | 二次落库 / 二次刷新 |
| 33 | 🔴 | **定时行动 = 真实点 + 稳定文字** | 圆点必须真实落在 `dayTimeToY`；文字层只对行动彼此和自然标签做碰撞避让，禁止把 pointerY / exploreTimeMins 作为行动排版输入 | 时间指针推动行动 |
| 34 | 🔴 | **指针不驱动行动排版** | TimeRiver 探索、指针拖拽、当前时间跳动只允许改变 NowPointerOverlay / 胶囊状态；不得重排 `ProjectedTimelineAction` | 上层 UI 干扰行为层 |

## Resources 子文件路由

| 工作场景 | 必读文件 |
|---------|---------|
| TimeRiver 曲线/弹性带/探索手势 | `resources/time-river.md` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/features/Schedule/components/TidalFlowSection.js` | 编排层 |
| `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 时间轴模型：日出范围、动态高度、当前行动、日期标签、朝向分组 |
| `src/features/Schedule/components/tidal-flow/useTidalCapsuleState.js` | 胶囊上下文状态机与点击行为 |
| `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` | 当下记录面板显隐、Tab 选择与淡入淡出动画 |
| `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` | 当下 / 朝向 / 日期探索标题动画 |
| `src/features/Schedule/components/tidal-flow/useTidalMomentState.js` | Moment 近邻匹配 |
| `src/features/Schedule/components/tidal-flow/timelineLayout.js` | 时间轴纯布局：动态高度、行动投影避让、聚簇标签规则 |
| `src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js` | Rail、自然标记、Moment 标记渲染 |
| `src/features/Schedule/components/tidal-flow/QuietTimelinePane.js` | 无定时行动/空河床渲染 |
| `src/features/Schedule/components/tidal-flow/TimedTimelinePane.js` | 定时行动 Rail 投影、自然标记、Moment、指针 overlay |
| `src/features/Schedule/components/tidal-flow/UntimedActionsPanel.js` | 未定时行动列表 |
| `src/features/Schedule/components/TidalEnergyRow.js` | 行动卡片 + Rail 轴线段 |
| `src/features/Schedule/components/DayRecordCard.js` | 当下记录面板 |
| `src/features/Schedule/components/breathing-timeline/BreathingTimeline.constants.js` | 对齐常数 + 工具函数 |
| `src/features/Schedule/components/breathing-timeline/timeMapping.js` | 纯函数映射 |
| `src/features/Schedule/components/breathing-timeline/usePointerSystem.js` | 指针位置 + 手势 |
| `src/features/Schedule/components/breathing-timeline/NowPointerOverlay.js` | 指针 UI |
| `src/features/Schedule/components/DaseinView.js` | 父容器 |
| `src/shared/components/charts/TimeRiver.js` | 时间河流渲染 |
| `src/shared/components/charts/useTimeRiverData.js` | 时间河流数据 |
| `src/shared/components/charts/useTimeRiverExplore.js` | 时间河流交互 |

## 回归门禁

- `npm run audit:tidal-pointer-layout`
- `npm run audit:day-record-submit`
- `npm run audit:day-record-empty-close`

## 交叉引用

| 场景 | Skill |
|------|-------|
| 当下页编排 / 弹窗 | `mod-schedule-homepage` |
| 拖拽手势原则 | `sys-gesture-principles` |
| UI 样式系统 | `sys-ui-design` |
| 想法编辑器引擎 | `eng-thought-template` |
