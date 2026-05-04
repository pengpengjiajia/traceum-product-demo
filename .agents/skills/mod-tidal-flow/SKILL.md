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
| 时间换算工具 | 清醒日时间范围、开始/结束分钟换算；不负责首页视觉河床 | `src/features/Schedule/components/breathing-timeline/timeMapping.js`, `src/features/Schedule/components/breathing-timeline/BreathingTimeline.constants.js` |
| 具体行动投影 | 当下横条列表、定时/未定时行动排序、行动文字稳定展示 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/tidal-flow/actionDisplayModel.js`, `src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js`, `src/features/Schedule/components/tidal-flow/ActionCardBody.js`, `src/features/Schedule/components/DaseinView.actionStyles.js` |
| 行动时长 Scrubber | 横向拖动记录/调整本次投入时长，松手提交，情绪只做轻量后续反馈 | `src/features/Schedule/hooks/useActionDurationScrub.js`, `src/features/Schedule/components/ActionDurationScrubber.js`, `src/features/Schedule/components/tidal-flow/ActionDurationLayer.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/DaseinView.actionStyles.js` |
| 专注番茄钟 | 专注入口、计时、完成保存 | `src/features/Schedule/components/FocusTimer.js`, `src/features/Schedule/hooks/useDaseinHandlers.js` |
| 朝向视图 | 按目标/项目重新组织同一批行动 | `src/features/Schedule/components/TidalDaseinGroupsView.js`, `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` |
| 当下记录 | 日记输入、保存、记录面板动画 | `src/features/Schedule/components/DayRecordCard.js`, `src/features/Schedule/components/day-record/useDayRecordDiaryState.js`, `src/features/Schedule/components/day-record/dayRecordShared.js`, `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` |
| 图谱 / 设置覆盖层 | 下拉/上滑手势、图谱节点水合跳转 | `src/features/Schedule/hooks/useOverlayGesture.js`, `src/features/Schedule/hooks/useGraphNodeNavigation.js` |
| 头部模式 | 当下/朝向切换、探索标题、右侧入口 | `src/features/Schedule/components/TidalFlowHeader.js`, `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` |
| 周日期条 | 首页日期选择，只改变 `selectedDate` | `src/features/Schedule/components/WeekDateStrip.js`, `src/features/Schedule/components/DaseinView.js` |

## 稳定状态模型

| 状态 | 含义 | 当前拥有者 |
|---|---|---|
| `viewMode` | `now` / `direction`，当前代码中对应 `isDaseinView` | `src/features/Schedule/components/DaseinView.js` |
| `recordMode` | `null` / `diary` | `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` |
| `focusMode` | `null` / `setup` / `running` | `src/features/Schedule/hooks/useDaseinHandlers.js` + `src/features/Schedule/components/FocusTimer.js` |
| `durationScrubMode` | `idle` / `scrubbing` / `feedback`，当前代码中由 `isScrubbing/showMoodPicker` 表达 | `src/features/Schedule/hooks/useActionDurationScrub.js` |
| `contextTitle` | 日期上下文提示标题，不是视图模式 | `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` |

必须遵守：视图模式只能由 `viewMode/isDaseinView` 决定，不能由标题字符串、日期探索文案或 UI 文案反推。

## 单一真相源

| 真相 | 唯一拥有者 | 禁止 |
|---|---|---|
| 时间换算 | `src/features/Schedule/components/breathing-timeline/timeMapping.js` | 根据行动行 layout 反推时间 |
| 时间轴高度/分组 | `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 在 `DaseinViewContent` 或 pane 里重复计算 |
| 当下行动排序 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js` | 用旧投影 layout 反推动作排序或高度 |
| 行动时长调整 | `src/features/Schedule/hooks/useActionDurationScrub.js` + `src/features/Schedule/components/DaseinView.actionStyles.js` | 在行动卡片外新增独立进度轨道、右滑取消区、或拖动中改变行动排版 |
| 时间轴分支 | `src/features/Schedule/components/TidalTimelinePane.js` | 在路由组件里直接渲染旧河床、指针或行动卡 |
| 记录面板 | `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` | 在 `TidalFlowSection` 新增并行记录状态 |
| 模式切换 | `src/features/Schedule/components/DaseinView.js` + `src/features/Schedule/components/TidalFlowHeader.js` | 用 `displayedTitle === "当下/朝向"` 判断按钮行为 |

## 模块不变量

- 具体行动是当下页的一等公民：没有行动时当下区域保持安静空白；有行动时必须能看见行动时间锚点列表。
- 专注番茄钟是执行入口：入口属于“当下”标题态；标题、番茄钟胶囊、日记入口必须由同一 `TidalFlowHeader` 头部行垂直居中承载；标题旁入口使用小号浅色内联计时胶囊（沙漏 icon + `00:00`），禁止退回裸沙漏图标，也禁止放大成主按钮；日期探索标题态按首页规范只展示日期上下文，不混入模式工具。
- 专注面板只允许三种模式：`正计时`、`倒计时`、`番茄钟`。历史补录不属于专注面板，过去的投入时长只能在当下行动卡本体横向 scrub 里补记/调整；禁止恢复 `补录` Tab、`retroactive` 模式入口或“保存补录”按钮。专注模式切换和关联行动选择必须复用共享 `SelectionPill` 胶囊选中态：白色点亮、selected shadow layers、进入 `150ms` / 退出 `130ms` 动画与仓库/想法首页胶囊一致；禁止手写文字 Tab、下划线 Tab、独立 chip 选中态或另一套阴影。关联行动胶囊可保留轻量灵魂色圆点，但胶囊壳层仍以 `SelectionPill` 为唯一视觉真相源。
- 朝向视图是同一批行动的目标视角：禁止复制数据源、禁止另写一套行动状态。朝向分组标题只显示方向名称与今日时间占比，不显示行动数量统计圆点；右侧“全景”入口使用共享白色胶囊点亮视觉（`map-outline` + `全景`），禁止恢复 `compass-outline`、裸工具文字或数字 badge。
- 当下记录面板只负责写当天日记：标题只显示“日记”，提交只保存 `cat_thought_diary` 的当日 upsert 记录；禁止恢复“想法” Tab、快速想法输入、选区摘成想法、或从该面板写入普通想法堆。
- 首页周日期条只改变 `selectedDate` 与日期标题，不得改变 `viewMode` 或行动布局。
- 日期探索标题只显示 `M月D日`，不显示周几；必须和“当下/朝向”通过同一个 `TidalFlowHeader` 标题渲染组件、同一个 `tidalHeaderTitleSlot` 渲染，并关闭系统字体缩放导致的局部不一致。由于数字 + 月日组合在 iOS 字体中会比纯中文标题显大，日期标题必须叠加 `tidalHeaderDateTitle` 光学校正（字号略收，行高/字重仍对齐 `HOME_TEXT.pageTitle`），目标是视觉等高而不是机械同字号。
- 首页周日期条必须横向等宽铺满 7 天；支持周级横向分页滑动：右滑切换上一周（`selectedDate - 7天`），左滑切换下一周（`selectedDate + 7天`），但不是小阈值触发，必须以整条宽度为分页距离，接近完整滑出另一侧（约 `68%` 宽度）才提交换周；轻微横滑只回弹，不能抢纵向滚动或破坏单日点击。横向分页 responder 一旦确认，必须通过 `wrappedScrollLock/onScrollLock` 临时锁住父级 ScrollView 与图谱/设置覆盖层手势，回弹或换周动画结束后释放，避免横滑时误触发底部设置页。选中日期使用仓库/想法同源的白色点亮 squircle 方块（`38x42`，圆角 `16`，复用 `getFlatPillChrome(selected)` 与 selected shadow layers），点亮过程对齐首页胶囊标题：选中进入 `150ms`、退出 `130ms` 的离散白色高光淡入/淡出，按压仍走 Bounceable 轻缩放；不使用圆形日期按钮，也不使用蓝色实心块、蓝色文字、蓝色描边或任何底部小点。星期文字在方块外时保持灰色，不随选中态变白；未选中的今天只允许同尺寸 squircle 方块的中性浅灰描边，不能抢过选中日期。
- 图谱 / 设置覆盖层只能在松手阶段提交：move/scroll 阶段只做 1:1 跟手和阈值 haptic，不能因为曾经滑过阈值或速度足够就打开；阈值 haptic 必须是双向边界反馈，上穿 120px 震一次，退回阈值内再震一次，不能在同一侧连续重复震动；`handleScrollEndDrag` 必须按 `lastDirection` 单向处理 graph 或 settings 之一，并用最终拉动距离重新判定是否超过 120px。底部越界距离必须按 `max(0, offsetY - max(0, contentHeight - viewportHeight))` 计算，短内容不能天然命中设置页。
- 完全无行动时禁止显示居中文案、空态按钮或压力提示；空白本身就是可记录的时间。
- 周日期条和当下/朝向区域不再使用大卡片包裹；页面背景直接承载时间上下文，只有具体行动本身可以是独立悬浮卡。周日期条下方必须与当下/朝向标题紧凑衔接，不保留大段空白；外层下边距应归零，内部只保留极轻底部呼吸，避免日期上下文和行动列表断裂。
- 当下页外层 ScrollView 必须在短内容场景也覆盖整屏并保持纵向 bounce：`contentContainerStyle` 至少 `flexGrow: 1`，iOS 必须开启 `alwaysBounceVertical`。只有这样用户从空白处、行动卡处、标题处上下拖动时，图谱/设置覆盖层和页面纵向手势才是一致的；禁止只让行动卡附近成为可拖动命中区。
- 当下主视图只使用行动时间锚点列表；旧 `QuietTimelinePane` / `TimedTimelinePane` / `TimelineRailMarkers` / `NowPointerOverlay` / `usePointerSystem` / `ProjectedTimelineAction` 必须保持删除；禁止在卡片顶部额外渲染横向时间河床、当前指针胶囊或“记录想法”胶囊。
- 当下页添加行动入口必须复用想法/仓库同源的 `GlassAddButton` 右下悬浮 FAB，尺寸与位置读取 `src/shared/theme/homeLayout.js` 的 `HOME_LAYOUT.fab`，样式由共享组件内部管理；点击只调用既有 `onAdd` 打开行动创建；`DaseinViewContent` 必须把当前 `selectedDate` 传给 `onAdd`，`ScheduleScreen → SchedulePlanDetail → ActionDetailModal → useActionDetailLifecycle` 必须用这个日期初始化新行动的开始/结束日期，禁止回落到今天。无父项目/无上下文创建时不得默认注入 `health`，只允许使用中性默认灵魂色 `pure`；只有从项目/目标语境进入创建时才继承父级灵魂色。禁止在标题行、行动列表内部或记录面板里手写新的 `+` 按钮样式。
- 当下首页属于三大根首页之一，页面级左右基准、底部避让、ScrollView 底部 spacer 必须读取 `HOME_LAYOUT.dasein`；周日期条和行动时间锚点仍保留当下页自己的结构，不强行套想法/仓库的 Header + 胶囊。
- 当下、朝向、未定时行动必须复用同一个 `ActionRow` 视觉合同：最左侧是轻时间 rail（极淡竖线 + 行动点，时间列代码基准约 `30px`，行动点视觉中心必须对齐开始时间文字中线，避免卡片远离时间锚点），右侧内容列先显示开始时间/时长锚点，再显示独立悬浮行动卡片（行动名称/正文/元信息）；灵魂色只允许收在时间点或极弱状态表达里，禁止在行动卡内部渲染彩色竖条；未定时行动由 `TidalNowStripPane` 随 `selectedActions` 一起排序并渲染，禁止恢复 `UntimedActionsPanel`、默认 `TidalEnergyRow` 分支、外置想法区、独立大轨道或两边各做一套行动卡。
- `src/features/Schedule/components/TidalEnergyRow.js` 只能作为瘦 ActionRow 编排层：行动标题/正文/地点/项目/@ 提及等展示模型归 `src/features/Schedule/components/tidal-flow/actionDisplayModel.js`；时间锚点归 `src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js`；卡片正文归 `src/features/Schedule/components/tidal-flow/ActionCardBody.js`；行动时长填充和分钟胶囊归 `src/features/Schedule/components/tidal-flow/ActionDurationLayer.js`。禁止把这些逻辑重新堆回 `src/features/Schedule/components/TidalEnergyRow.js`，否则当下、朝向、未定时行动会再次漂移。
- 当下行动列表间距必须服从“标题是呼吸口，锚点是节拍，卡片只包行动内容”：日期标题/模式标题到第一行动锚点保持短间距（代码基准 `6px`，视觉总间距约 `8px`），避免标题和列表断裂；时间锚点与行动卡之间保持几乎贴合的小间距（约 `2px`），让时间直接归属该行动；行动与行动之间使用固定呼吸 gap（约 `22px`），不要用大灰底、大容器或额外分割线制造边界。
- 行动卡片必须承载完整行动预览并按内容自然撑高：短行动只保留可触达的紧凑基础高度（代码基准约 `72px`），默认应接近轻便签而不是大段落卡；只有出现正文、地点、项目、@提及时才自然增高；标题=行动名称，正文优先取行动自身内容/想法模板，缺失时可取当天关联想法摘要；正文属于内容层，活跃时使用主文字色和较轻字重保持可读，不能和地点/项目等弱元数据一起降成浅灰；行动完成后正文跟随完成态降为灰色，但不加删除线；底部元信息行展示地点、所属项目、@提及等弱元数据。禁止给行动行恢复固定大高度，禁止把关联想法另做卡片外的独立小胶囊，避免同一个行动被拆成多个视觉焦点。
- 行动卡片完成态必须逐层处理，禁止“一把灰”或“只灰标题”：行动完成的数据源是 `checked/action._isChecked`，渲染层只能消费这个布尔值，不能用标题、分钟数或颜色反推完成；标题层使用 `actionTitleDone`，固定为灰色 `#8E8E93`、透明度约 `0.72`、删除线；正文层使用 `actionDescriptionDone`，固定跟随灰色 `#8E8E93`、透明度约 `0.72`，但不允许删除线；元信息层（地点、项目、@、文件夹 icon）本来就是弱元数据，继续使用 `ac.text3`，不因完成态额外加深或加色；卡片壳层保持白色悬浮卡，禁止整卡灰底、半透明遮罩、完成勾、额外图标或把正文继续保持纯黑。活跃态正文必须用主文字色 `ac.text1`，只有完成态才降灰。
- 定时行动越多，行动时间锚点列表自然增高并交给页面滚动；时间间隔只体现在行动行的开始时间/时长与锚点顺序，不再用独立时间轴撑开卡片高度。
- 行动时长调整必须由“被拖动的行动横条/卡片本身”表达：拖动中允许在行动卡内部显示临时轻量进度填充，填充色必须来自该行动最终解析出的灵魂色（行动自身色优先，缺失时继承项目/目标色），并在卡片内显示 `30m` 分钟胶囊；松手提交后用同一张卡内部的短促涟漪/溅出淡出反馈，不留下灰色底，并由数据刷新进入“标题变灰 + 删除线”完成态。横向 scrub 一旦被识别，本次触摸链的点击必须被消费，禁止 release 后继续触发行动详情；即使横向位移不足以提交时长，只要卡片本体已经识别出横向拖动意图，也必须取消详情点击，避免“滑动行动却打开详情”。手势响应必须挂在行动卡几何层 `actionAnchorCard` 上用于 capture 横向滑动，点击源 `ActionCardBody/Bounceable` 必须读取同一个 `useActionDurationScrub.shouldSuppressPress` 与本地横滑守卫；禁止手势和点击各自独立判断，禁止把 `panHandlers` 只挂到内层 `Pressable` 导致横滑被 Pressable 抢走。禁止在卡片下方另加独立横条、常驻轨道、刻度点、确认勾、右滑取消区或情绪条。
- 行动时长 Scrub 的分钟只写 `focus_sessions`；打卡数量单位另走行动完成量。若行动关联实体存在显式 `habit_items.unit` 且不是“次”（如 `km`），松手后必须在当下 / 朝向原页面弹出数值输入，不跳行动详情；确认后写 `habit_logs.value/unit`，再写本次分钟到 `focus_sessions`。`次` 是计数语义，不弹数值输入，实体详情行动记录通过日志次数累计。
- 行动时长进度填充当前由 `scrubX` 驱动 `width`，因此同一反馈动画禁止 `useNativeDriver: true`；否则 RN native animated 会报 `Style property 'width' is not supported by native animated module`。
- 情绪记录不得作为行动时长反馈 UI 出现；不能成为打卡前置步骤，也不能参与横向手势判定。
- 行动关联想法只认 `links.link_origin='system'`，行动关联实体只认 `habit_items`；打卡写实体日志不得通过通用 `links/getEntityLinks` 推断实体。
- 修改记录器、行动布局、朝向、番茄钟时必须各走对应分区，不能为了一个 UI bug 横跨多个真相源。

## 改动分区门禁

| 分区 | 可以改 | 默认不能改 | 必跑门禁 |
|---|---|---|---|
| 时间换算 / 行动区高度 | `src/features/Schedule/components/breathing-timeline/timeMapping.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js`, `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 记录保存、番茄钟、头部切换、旧河床组件 | `npm run audit:tidal-pointer-layout` |
| 当下行动列表 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/tidal-flow/actionDisplayModel.js`, `src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js`, `src/features/Schedule/components/tidal-flow/ActionCardBody.js` | 行动保存、朝向分组、记录面板 | `npm run audit:tidal-pointer-layout` |
| 行动投影 / 未定时行动 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js` | 记录保存、番茄钟 | `npm run audit:tidal-pointer-layout` |
| 行动时长 Scrubber | `src/features/Schedule/hooks/useActionDurationScrub.js`, `src/features/Schedule/components/ActionDurationScrubber.js`, `src/features/Schedule/components/tidal-flow/ActionDurationLayer.js`, `src/features/Schedule/components/TidalEnergyRow.js` | 时间换算、朝向分组 | `npm run audit:tidal-pointer-layout` |
| 当下记录 | `src/features/Schedule/components/DayRecordCard.js`, `src/features/Schedule/components/day-record/useDayRecordDiaryState.js`, `src/features/Schedule/components/day-record/dayRecordShared.js`, `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` | 时间换算、行动排版、头部模式 | `npm run audit:day-record-submit && npm run audit:day-record-empty-close` |
| 朝向 / 当下切换 | `src/features/Schedule/components/DaseinView.js`, `src/features/Schedule/components/TidalFlowHeader.js`, `src/features/Schedule/components/TidalDaseinGroupsView.js` | 记录保存、行动排版 | `npm run audit:tidal-pointer-layout` |
| 专注番茄钟 | `src/features/Schedule/components/FocusTimer.js`, `src/features/Schedule/hooks/useDaseinHandlers.js`, 头部入口 wiring | 时间换算、朝向分组、记录保存 | `npm run audit:tidal-pointer-layout` |
| 首页周日期条 | `src/features/Schedule/components/WeekDateStrip.js`, `src/features/Schedule/components/DaseinView.js` | 行动区高度、行动排版、记录保存 | `npm run audit:tidal-pointer-layout` |

## Resources 子文件路由

| 工作场景 | 必读文件 |
|---|---|
| 已删除旧河床、时间换算、行动区高度 | `resources/rail-layout.md` |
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
