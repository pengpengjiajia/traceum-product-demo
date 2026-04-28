---
name: mod-tidal-flow
description: 涉及当下行动模块（具体行动投影 / 行动时长 Scrubber / 专注番茄钟 / 朝向 / 当下记录）修改时必须参照
---

# 当下行动模块

> 当下模块 = 具体行动投影 + 行动时长入口 + 专注番茄钟 + 朝向视图 + 当下记录入口。

这个模块的核心不是“时间轴组件”，而是用户当天的行动场。行动行承载开始时间、时长、灵魂色和行动名称；番茄钟只负责专注执行，朝向只是一种目标视角。

## 子模块边界

| 子模块 | 唯一职责 | 主文件 |
|---|---|---|
| 时间坐标工具 | 历史 Rail、自然标记、Moment 标记、时间坐标映射 | `src/features/Schedule/components/breathing-timeline/timeMapping.js`, `src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js` |
| 具体行动投影 | 当下横条列表、定时/未定时行动排序、行动文字稳定展示 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/DaseinView.actionStyles.js` |
| 行动时长 Scrubber | 横向拖动记录/调整本次投入时长，松手提交，情绪只做轻量后续反馈 | `src/features/Schedule/hooks/useActionDurationScrub.js`, `src/features/Schedule/components/ActionDurationScrubber.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/ProjectedTimelineAction.js`, `src/features/Schedule/components/DaseinView.actionStyles.js` |
| 专注番茄钟 | 专注入口、计时、完成保存 | `src/features/Schedule/components/FocusTimer.js`, `src/features/Schedule/hooks/useDaseinHandlers.js` |
| 朝向视图 | 按目标/项目重新组织同一批行动 | `src/features/Schedule/components/TidalDaseinGroupsView.js`, `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` |
| 当下记录 | 日记/想法输入、保存、记录面板动画 | `src/features/Schedule/components/DayRecordCard.js`, `src/features/Schedule/components/day-record/useDayRecordDiaryState.js`, `src/features/Schedule/components/day-record/dayRecordShared.js`, `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` |
| 图谱 / 设置覆盖层 | 下拉/上滑手势、图谱节点水合跳转 | `src/features/Schedule/hooks/useOverlayGesture.js`, `src/features/Schedule/hooks/useGraphNodeNavigation.js` |
| 头部模式 | 当下/朝向切换、探索标题、右侧入口 | `src/features/Schedule/components/TidalFlowHeader.js`, `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` |
| 周日期条 | 首页日期选择，只改变 `selectedDate` | `src/features/Schedule/components/WeekDateStrip.js`, `src/features/Schedule/components/DaseinView.js` |

## 稳定状态模型

| 状态 | 含义 | 当前拥有者 |
|---|---|---|
| `viewMode` | `now` / `direction`，当前代码中对应 `isDaseinView` | `src/features/Schedule/components/DaseinView.js` |
| `recordMode` | `null` / `diary` / `thought` | `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` |
| `focusMode` | `null` / `setup` / `running` | `src/features/Schedule/hooks/useDaseinHandlers.js` + `src/features/Schedule/components/FocusTimer.js` |
| `durationScrubMode` | `idle` / `scrubbing` / `feedback`，当前代码中由 `isScrubbing/showMoodPicker` 表达 | `src/features/Schedule/hooks/useActionDurationScrub.js` |
| `contextTitle` | 日期上下文提示标题，不是视图模式 | `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` |

必须遵守：视图模式只能由 `viewMode/isDaseinView` 决定，不能由标题字符串、日期探索文案或 UI 文案反推。

## 单一真相源

| 真相 | 唯一拥有者 | 禁止 |
|---|---|---|
| Rail 坐标 | `src/features/Schedule/components/breathing-timeline/timeMapping.js` | 根据行动行 layout 反推时间 |
| 时间轴高度/分组 | `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 在 `DaseinViewContent` 或 pane 里重复计算 |
| 当下行动排序 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js` | 用 Rail layout 反推动作排序或高度 |
| 行动时长调整 | `src/features/Schedule/hooks/useActionDurationScrub.js` + `src/features/Schedule/components/DaseinView.actionStyles.js` | 在行动卡片内部渲染进度填充、右滑取消区、或拖动中改变行动排版 |
| 时间轴分支 | `src/features/Schedule/components/TidalTimelinePane.js` | 在路由组件里直接渲染 Rail、指针或行动卡 |
| 记录面板 | `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` | 在 `TidalFlowSection` 新增并行记录状态 |
| 模式切换 | `src/features/Schedule/components/DaseinView.js` + `src/features/Schedule/components/TidalFlowHeader.js` | 用 `displayedTitle === "当下/朝向"` 判断按钮行为 |

## 模块不变量

- 具体行动是当下页的一等公民：没有行动时当下区域保持安静空白；有行动时必须能看见行动时间锚点列表。
- 专注番茄钟是执行入口：入口属于“当下”标题态；标题旁入口使用小号浅色内联计时胶囊（沙漏 icon + `00:00`），禁止退回裸沙漏图标，也禁止放大成主按钮；日期探索标题态按首页规范只展示日期上下文，不混入模式工具。
- 朝向视图是同一批行动的目标视角：禁止复制数据源、禁止另写一套行动状态。
- 首页周日期条只改变 `selectedDate` 与日期标题，不得改变 `viewMode` 或行动布局。
- 首页周日期条必须横向等宽铺满 7 天；选中日期使用圆角方块/胶囊方块，不使用圆形日期按钮。未选中的今天只能轻描边或文字强调，不能抢过选中日期。
- 完全无行动时禁止显示居中文案、空态按钮或压力提示；空白本身就是可记录的时间。
- 周日期条和当下/朝向区域不再使用大卡片包裹；页面背景直接承载时间上下文，只有具体行动本身可以是独立悬浮卡。
- 当下主视图只使用行动时间锚点列表；禁止在卡片顶部额外渲染横向时间河床、当前指针胶囊或“记录想法”胶囊。
- 当下与朝向的行动行必须复用同一个 `ActionRow` 视觉合同：左侧是轻时间锚点（极淡竖线/行动点 + 开始时间/时长），右侧是逐个独立悬浮的行动卡片（灵魂色竖条 + 行动名称/标签）；完成态只允许内容浮卡轻底色，不显示额外勾选标记；禁止恢复独立大轨道或两边各做一套行动卡。
- 行动卡片必须承载完整行动预览：标题=行动名称，正文优先取行动自身内容/想法模板，缺失时可取当天关联想法摘要；底部元信息行展示地点、所属项目、@提及等弱元数据。禁止把关联想法另做卡片外的独立小胶囊，避免同一个行动被拆成多个视觉焦点。
- 定时行动越多，行动时间锚点列表自然增高并交给页面滚动；时间间隔只体现在行动行的开始时间/时长与锚点顺序，不再用独立时间轴撑开卡片高度。
- 行动时长调整必须只保留分钟反馈：卡片保持稳定，拖动 / 提交反馈期间只显示 `30m` 这类分钟胶囊；禁止渲染额外轨道、刻度点、确认勾或情绪条。
- 情绪记录不得作为行动时长反馈 UI 出现；不能成为打卡前置步骤，也不能参与横向手势判定。
- 修改记录器、指针、行动布局、朝向、番茄钟时必须各走对应分区，不能为了一个 UI bug 横跨多个真相源。

## 改动分区门禁

| 分区 | 可以改 | 默认不能改 | 必跑门禁 |
|---|---|---|---|
| Rail 坐标 / 高度 | `src/features/Schedule/components/breathing-timeline/timeMapping.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js`, `src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js`, `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 记录保存、番茄钟、头部切换 | `npm run audit:tidal-pointer-layout` |
| 当下行动列表 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/TidalEnergyRow.js` | 行动保存、朝向分组、记录面板 | `npm run audit:tidal-pointer-layout` |
| 行动投影 / 未定时行动 | `src/features/Schedule/components/tidal-flow/TimedTimelinePane.js`, `src/features/Schedule/components/tidal-flow/UntimedActionsPanel.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js` | 指针时间、记录保存、番茄钟 | `npm run audit:tidal-pointer-layout` |
| 行动时长 Scrubber | `src/features/Schedule/hooks/useActionDurationScrub.js`, `src/features/Schedule/components/ActionDurationScrubber.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/ProjectedTimelineAction.js` | Rail 坐标、指针时间、朝向分组 | `npm run audit:tidal-pointer-layout` |
| 当下记录 | `src/features/Schedule/components/DayRecordCard.js`, `src/features/Schedule/components/day-record/useDayRecordDiaryState.js`, `src/features/Schedule/components/day-record/dayRecordShared.js`, `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` | Rail 坐标、行动排版、头部模式 | `npm run audit:day-record-submit && npm run audit:day-record-empty-close` |
| 朝向 / 当下切换 | `src/features/Schedule/components/DaseinView.js`, `src/features/Schedule/components/TidalFlowHeader.js`, `src/features/Schedule/components/TidalDaseinGroupsView.js` | 指针手势、记录保存、行动排版 | `npm run audit:tidal-pointer-layout` |
| 专注番茄钟 | `src/features/Schedule/components/FocusTimer.js`, `src/features/Schedule/hooks/useDaseinHandlers.js`, 头部入口 wiring | Rail 坐标、朝向分组、记录保存 | `npm run audit:tidal-pointer-layout` |
| 首页周日期条 | `src/features/Schedule/components/WeekDateStrip.js`, `src/features/Schedule/components/DaseinView.js` | Rail 高度、行动排版、记录保存 | `npm run audit:tidal-pointer-layout` |

## Resources 子文件路由

| 工作场景 | 必读文件 |
|---|---|
| 历史呼吸轴、自然标记、时间坐标总览 | `resources/breathing-axis.md` |
| 历史指针组件维护 | `resources/pointer.md` |
| Rail 高度、行动投影、无行动空河床 | `resources/rail-layout.md` |
| 日记/想法记录、回车、输入法、保存 | `resources/day-record.md` |
| 番茄钟、朝向切换、头部入口 | `resources/focus-direction.md` |
| 历史高发回归模式 | `resources/bug-patterns.md` |
| 后续结构拆分路线 | `resources/roadmap.md` |

## 回归门禁

- `npm run audit:tidal-pointer-layout`
- `npm run audit:day-record-submit`
- `npm run audit:day-record-empty-close`
- `.agents/skills` 有变更时必须运行 `npm run validate:skills`

## 交叉引用

| 场景 | Skill |
|---|---|
| 当下页编排 / 弹窗 | `mod-schedule-homepage` |
| 拖拽、捏合、长按 | `sys-gesture-principles` |
| UI 样式系统 | `sys-ui-design` |
| 想法编辑器引擎 | `eng-thought-template` |
