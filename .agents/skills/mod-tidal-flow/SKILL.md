---
name: mod-tidal-flow
description: 涉及当下行动模块（具体行动投影 / 行动时长 Scrubber / 专注番茄钟 / 朝向 / 当下记录）修改，或询问当下模块是否可收尾、可发布、可上架时必须参照
---

# 当下行动模块

> 当下模块 = 具体行动投影 + 行动时长入口 + 专注番茄钟 + 朝向视图 + 当下记录入口。
> 收尾判断：凡是询问本模块是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。

这个模块的核心不是“时间轴组件”，而是用户当天的行动场。行动行承载开始时间、时长、灵魂色和行动名称；番茄钟只负责专注执行，朝向只是一种目标视角。

## 子模块边界

| 子模块 | 唯一职责 | 主文件 |
|---|---|---|
| 时间换算工具 | 清醒日时间范围、开始/结束分钟换算；不负责首页视觉河床 | `src/features/Schedule/components/breathing-timeline/timeMapping.js`, `src/features/Schedule/components/breathing-timeline/BreathingTimeline.constants.js` |
| 具体行动投影 | 当下横条列表、定时/未定时行动排序、行动文字稳定展示 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/tidal-flow/actionDisplayModel.js`, `src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js`, `src/features/Schedule/components/tidal-flow/ActionCardBody.js`, `src/features/Schedule/components/DaseinView.actionStyles.js`, `src/features/Schedule/utils/actionTime.js` |
| 行动时长 Scrubber | 横向拖动记录/调整本次投入时长，松手提交；第一版只显示分钟提交反馈，不展示情绪记录入口 | `src/features/Schedule/hooks/useActionDurationScrub.js`, `src/features/Schedule/components/ActionDurationScrubber.js`, `src/features/Schedule/components/tidal-flow/ActionDurationLayer.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/DaseinView.actionStyles.js`, `src/features/Schedule/utils/actionTime.js` |
| 专注番茄钟 | 专注入口、计时、完成保存 | `src/features/Schedule/components/FocusTimer.js`, `src/features/Schedule/hooks/useDaseinHandlers.js` |
| 朝向视图 | 按目标/项目重新组织同一批行动 | `src/features/Schedule/components/TidalDaseinGroupsView.js`, `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` |
| 当下记录 | 日记输入、compact @mention、保存、记录面板动画 | `src/features/Schedule/components/DayRecordCard.js`, `src/features/Schedule/components/day-record/useDayRecordDiaryState.js`, `src/features/Schedule/components/day-record/dayRecordShared.js`, `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` |
| 行动记录 | recording 模式行动卡→BioDetail 日记；upsert/空清理；日记聚合列表；行动历史 section | `src/shared/database/thoughts/thoughtActionLinks.js`（`saveActionMomentThought` / `getActionMomentThoughtsByDate` / `getActionMomentThoughtsByActionId` / `getActionMomentCountByActionId` / `deleteEmptyActionMomentThought`）, `src/features/Schedule/components/ActionMomentList.js`, `src/features/Schedule/components/action-detail/ActionMomentHistory.js` |
| 图谱 / 设置覆盖层 | 下拉/上滑手势、图谱节点水合跳转 | `src/features/Schedule/hooks/useOverlayGesture.js`, `src/features/Schedule/hooks/useGraphNodeNavigation.js` |
| 头部模式 | 当下/朝向切换、探索标题、右侧入口 | `src/features/Schedule/components/TidalFlowHeader.js`, `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` |
| 周日期条 | 首页日期选择，只改变 `selectedDate` | `src/features/Schedule/components/WeekDateStrip.js`, `src/features/Schedule/components/DaseinView.js` |

## 稳定状态模型

| 状态 | 含义 | 当前拥有者 |
|---|---|---|
| `viewMode` | `now` / `direction`，当前代码中对应 `isDaseinView` | `src/features/Schedule/components/DaseinView.js` |
| `recordMode` | `idle` / `recording`; DaseinView 是唯一真相源。交互流程见下方「记录模式两阶段交互」 | `src/features/Schedule/components/DaseinView.js` |

### 记录模式两阶段交互

```
日记图标默认 outline 态（notebook-edit-outline）

第一次点击日记图标 -> 进入 recording 模式
  - icon 切到 solid 态（notebook-edit），点亮动画 150ms
  - 如果当前是朝向视图 -> 自动切回当下视图
  - overlay 手势禁用（图谱/设置）
  - WeekDateStrip 日期切换禁用
  - ActionRow.onPress 改为 handleActionRecord
      -> getExistingActionMomentThought(actionId, dateStr) — 只查不建
         已有 → 带 id 打开 BioDetail（复用同一 thought）
         没有 → 不带 id 打开 BioDetail + defaultTitle = "YYYY-MM-DD 行动名"
         实际 INSERT 发生在 saveActionMomentThought（onSave 回调中）
      -> exitRecordMode()
      -> navigate('BioDetail', { bioItem, defaultTitle? })
      -> 返回后 recordMode 已是 idle

第二次点击日记图标（仍在 recording 模式下） -> 打开当天日记
  -> navigate('DiaryDetail', { bioItem: diary, showDayMoments: true, momentDate })
  -> 日记 DiaryEditorScreen 编辑区下方显示当天所有 action_moment 预览
  -> exitRecordMode()

未来日期（selectedDate > todayStr） -> 禁止进入 recording 模式
页面失焦（切 Tab / 进入其他页面） -> 自动 exitRecordMode()
```
| `focusMode` | `null` / `setup` / `running` | `src/features/Schedule/hooks/useDaseinHandlers.js` + `src/features/Schedule/components/FocusTimer.js` |
| `durationScrubMode` | `idle` / `scrubbing` / `feedback`，当前代码中由 `isScrubbing/commitFeedbackVisible` 表达 | `src/features/Schedule/hooks/useActionDurationScrub.js` |
| `contextTitle` | 日期上下文提示标题，不是视图模式 | `src/features/Schedule/components/tidal-flow/useTidalHeaderState.js` |

必须遵守：视图模式只能由 `viewMode/isDaseinView` 决定，不能由标题字符串、日期探索文案或 UI 文案反推。

## 单一真相源

| 真相 | 唯一拥有者 | 禁止 |
|---|---|---|
| 时间换算 | `src/features/Schedule/components/breathing-timeline/timeMapping.js` | 根据行动行 layout 反推时间 |
| 行动时间锚点 | `src/features/Schedule/utils/actionTime.js` | UI 层直接用裸 `action.start_time/action.end_time` 判断锚点、排序、当前行动或渲染 `—` fallback |
| 时间轴高度/分组 | `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 在 `DaseinViewContent` 或 pane 里重复计算 |
| 当下行动排序 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js` | 用旧投影 layout 反推动作排序或高度 |
| 行动时长调整 | `src/features/Schedule/hooks/useActionDurationScrub.js` + `src/features/Schedule/components/DaseinView.actionStyles.js` | 在行动卡片外新增独立进度轨道、右滑取消区、或拖动中改变行动排版 |
| 时间轴分支 | `src/features/Schedule/components/TidalTimelinePane.js` | 在路由组件里直接渲染旧河床、指针或行动卡 |
| 记录面板 | `src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js` | 在 `TidalFlowSection` 新增并行记录状态 |
| 模式切换 | `src/features/Schedule/components/DaseinView.js` + `src/features/Schedule/components/TidalFlowHeader.js` | 用 `displayedTitle === "当下/朝向"` 判断按钮行为 |

## 模块不变量

- 具体行动是当下页的一等公民：没有行动时当下区域保持安静空白；有行动时必须能看见行动时间锚点列表。
- 行动时间锚点的唯一真相源是 `src/features/Schedule/utils/actionTime.js`：开始时间、结束时间、时长、是否显示锚点必须通过 `getActionStartTime` / `getActionEndTime` / `hasActionTimeAnchor` / `formatActionDuration`；UI 层禁止直接用裸 `action.start_time/action.end_time` 判断锚点、排序、当前行动或显示 `—` fallback。有 `actionTime.js` 可解析开始时间的行动必须显示行动点、开始时间和时长；无可解析开始时间的行动必须整组隐藏行动点、竖线、开始时间和时长，不能用当前时间、黑点或 `—` 占位。
- 当下头部右侧日记入口是记录模式的主入口，使用 `MaterialCommunityIcons notebook-edit / notebook-edit-outline` 裸图标（`size=22`）。交互遵循两阶段点击协议（见「记录模式两阶段交互」）：第一次点击进入 recording 模式（icon 点亮），第二次点击打开当天日记 BioDetail。常态固定 `notebook-edit-outline`，颜色使用 `DIARY_ICON_IDLE_COLOR = rgba(28, 28, 30, 0.72)` 让它退半步；recording 模式下切到实心 `notebook-edit` 并跟随标题主文字色。点亮/熄灭必须在同一个 22px 裸图标位内做 outline/solid 双层交叉淡入，进入 `150ms`、退出 `130ms`，允许轻微 scale 呼吸；禁止硬切换颜色/glyph，也禁止额外容器、毛玻璃、彩色图标或数字 badge。是否已有日记内容不改变图标形态，避免入口变成状态 badge。
- 专注番茄钟是执行入口，也是当前日期真实投入时长的轻量状态入口：无论选中今天还是历史日期，标题旁都必须显示小号浅色内联专注时长胶囊（沙漏 icon + 语义化累计时长），数值来自该 `selectedDate` 的 `focus_sessions` 总时长，格式为不足 1 小时 `Nm`、整小时 `Nh`、超过 1 小时 `NhMMm`（如 `5h10m`）；胶囊内数字略重、单位更小更轻，避免 `min` 长文本撑宽。横条补记的 `checkin` 记录和专注计时器记录统一计入；禁止退回裸沙漏图标、静态 `00:00` 占位、`HH:MM` 计时器读数，也禁止放大成主按钮。今天的胶囊可作为开始专注入口；历史日期标题旁的胶囊只展示该日汇总，不能误触发把新专注保存到今天。专注结束后只允许对未打卡的关联行动执行 ensure 补打卡；已打卡行动必须保持完成态，禁止复用 toggle 打卡入口反向取消 `habit_logs` 或删除 `checkin` 记录。标题、番茄钟胶囊、日记入口必须由同一 `TidalFlowHeader` 头部行垂直居中承载。
- 专注计时保存必须幂等：自动结束、暂停后点「结束」、正计时完成都必须收敛到同一个保存入口，并使用保存锁防止快速连点或自动/手动竞态重复写入 `focus_sessions`。专注完成后进入记录页：有关联行动时走 `handleActionRecord(action)` 进入 BioDetail 行动日记（写入 `action_moment`）；无关联行动时走 `handleDiaryPress()` 进入当天普通日记。`focus_sessions.note` 仅保留为未来扩展字段。
- 专注计时允许不归属行动：未选择关联行动时必须保存 `focus_sessions.plan_id = NULL` 的纯专注记录并计入该日总专注时长；只有 `plan_id` 存在时才允许 ensure 打卡、实体量化或改变行动完成态。`focus_sessions.plan_id` 是可选引用，孤儿审计必须允许 `NULL`，但非空值仍必须指向合法 `plans.id`。
- 专注面板只允许三种模式：`正计时`、`倒计时`、`番茄钟`。历史补录不属于专注面板，过去的投入时长只能在当下行动卡本体横向 scrub 里补记/调整；禁止恢复 `补录` Tab、`retroactive` 模式入口或“保存补录”按钮。每次打开专注面板默认不关联任何行动，只有用户主动点击行动胶囊才绑定，点击已选行动必须取消选中。专注模式切换、关联行动选择、运行态圆环底座、进度末端和底部控制必须复用共享 `SelectionPill` / `SelectionPillSurface` 胶囊选中态：白色点亮、selected shadow layers、进入 `150ms` / 退出 `130ms` 动画与仓库/想法首页胶囊一致；运行态 SVG 圆弧本体只做低透明石墨进度提示，不能手写灰色端点、彩色弧线或另一套阴影。圆环底座尤其禁止退回普通 `View + SHADOW.light`；关联行动胶囊可保留轻量灵魂色圆点，但胶囊壳层仍以 `SelectionPill` 为唯一视觉真相源。
- 朝向视图是同一批行动的目标视角：禁止复制数据源、禁止另写一套行动状态。朝向分组标题只显示方向名称与「今日投入 Xm/Xh」实际专注时长（数据来自 `focus_sessions` 聚合，非规划时长），不显示百分比、不显示行动数量统计圆点；无专注记录时不显示投入行。「自由生长」组只显示提示文案，不显示时长。右侧“全景”入口使用共享白色胶囊点亮视觉（`map-outline` + `全景`），禁止恢复 `compass-outline`、裸工具文字或数字 badge。
- 当下记录面板只负责写当天日记：标题只显示“日记”，提交只保存 `cat_thought_diary` 的当日 upsert 记录；禁止恢复“想法” Tab、快速想法输入、选区摘成想法、或从该面板写入普通想法堆。
：常态固定 `notebook-edit-outline`，颜色使用 `DIARY_ICON_IDLE_COLOR = rgba(28, 28, 30, 0.72)` 让它退半步；只有日记面板打开时才切到实心 `notebook-edit` 并跟随标题主文字色。点亮/熄灭必须在同一个 22px 裸图标位内做 outline/solid 双层交叉淡入，进入 `150ms`、退出 `130ms`，允许轻微 scale 呼吸；禁止硬切换颜色/glyph，也禁止额外容器、毛玻璃、彩色图标或数字 badge。是否已有日记内容不改变图标形态，避免入口变成状态 badge。这是“写日记”的明确动作符号，禁止改成无笔的日记图标。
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
- 当下、朝向、未定时行动必须复用同一个 `ActionRow` 视觉合同：最左侧是轻时间 rail（极淡竖线 + 行动点，时间列代码基准约 `30px`，行动点视觉中心必须对齐开始时间文字中线，避免卡片远离时间锚点），右侧内容列先显示开始时间/时长锚点，再显示独立悬浮行动卡片（行动名称/正文/元信息）；行动点颜色永远来自行动最终解析出的灵魂色（缺失时使用中性弱色），当前行动只能通过轻微尺寸、白色 rim 或柔阴影提示，禁止把行动点改成黑色/主文本色；灵魂色只允许收在时间点或极弱状态表达里，禁止在行动卡内部渲染彩色竖条；未定时行动由 `TidalNowStripPane` 随 `selectedActions` 一起排序并渲染，禁止恢复 `UntimedActionsPanel`、默认 `TidalEnergyRow` 分支、外置想法区、独立大轨道或两边各做一套行动卡。
- `src/features/Schedule/components/TidalEnergyRow.js` 只能作为瘦 ActionRow 编排层：行动标题/正文/地点/项目/@ 提及等展示模型归 `src/features/Schedule/components/tidal-flow/actionDisplayModel.js`；时间锚点归 `src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js`；卡片正文归 `src/features/Schedule/components/tidal-flow/ActionCardBody.js`；行动时长填充和分钟胶囊归 `src/features/Schedule/components/tidal-flow/ActionDurationLayer.js`。禁止把这些逻辑重新堆回 `src/features/Schedule/components/TidalEnergyRow.js`，否则当下、朝向、未定时行动会再次漂移。
- 当下行动列表间距必须服从“标题是呼吸口，锚点是节拍，卡片只包行动内容”：日期标题/模式标题到第一行动锚点保持短间距（代码基准 `6px`，视觉总间距约 `8px`），避免标题和列表断裂；时间锚点与行动卡之间保持几乎贴合的小间距（约 `2px`），让时间直接归属该行动；行动与行动之间使用固定呼吸 gap（约 `22px`），不要用大灰底、大容器或额外分割线制造边界。
- 行动卡片必须承载完整行动预览并按内容自然撑高：短行动只保留可触达的紧凑基础高度（代码基准约 `72px`），默认应接近轻便签而不是大段落卡；只有出现正文、图片、地点、项目、@提及时才自然增高；标题=行动名称，正文优先取行动自身内容/想法模板，缺失时可取当天关联想法摘要；正文属于内容层，活跃态必须使用 `ACTION_DESCRIPTION_ACTIVE_COLOR = rgba(28,28,30,0.78)`，它是介于标题黑 `ac.text1` 与元信息灰 `ac.text3` 之间的正文预览色，禁止继续用纯主文字压过标题，也禁止降到地点/项目等弱元数据灰；行动自身模板或当天行动关联想法里的文中图片 `![](...)`、底部图片 `images` 必须在卡片正文下方以紧凑缩略图展示，点击缩略图只打开图片预览，不替代行动详情入口；行动完成后正文跟随完成态降为灰色但不加删除线，图片缩略图可轻微降透明度但不能消失；底部元信息行展示地点、所属项目、@提及等弱元数据。禁止给行动行恢复固定大高度，禁止把关联想法另做卡片外的独立小胶囊，避免同一个行动被拆成多个视觉焦点。
- 行动图片预览必须复用 `src/shared/components/ui/ZoomableImagePreviewModal.js`，与想法模板图片预览保持同一合同：点击缩略图打开，双指缩放/拖动，点空白处关闭；禁止在 `ActionCardBody` 里重新写一套本地图片 Modal。
- 行动卡双区预览（`notePreview` + `momentPreview`）采用纯文本堆叠：备注在上、当日记录在下，不加任何图标前缀；两者都无时 fallback 到旧 `description` 字段。禁止在预览行添加 Ionicons 或分隔线。
- 行动卡片完成态必须逐层处理，禁止“一把灰”或“只灰标题”：行动完成的数据源是 `checked/action._isChecked`，渲染层只能消费这个布尔值，不能用标题、分钟数或颜色反推完成；标题层使用 `actionTitleDone`，固定为 `ACTION_DONE_TEXT_COLOR = #8E8E93`、透明度约 `0.72`、删除线；正文层使用 `actionDescriptionDone`，固定跟随 `ACTION_DONE_TEXT_COLOR`、透明度约 `0.72`，但不允许删除线；元信息层（地点、项目、@、文件夹 icon）本来就是弱元数据，继续使用 `ac.text3`，不因完成态额外加深或加色；卡片壳层保持白色悬浮卡，禁止整卡灰底、半透明遮罩、完成勾、额外图标或把正文继续保持纯黑。
- 定时行动越多，行动时间锚点列表自然增高并交给页面滚动；时间间隔只体现在行动行的开始时间/时长与锚点顺序，不再用独立时间轴撑开卡片高度。
- 行动时长调整必须由“被拖动的行动横条/卡片本身”表达：横向滑动行动只有一种语义，就是预览并提交本次投入分钟；定时、未定时、无开始时间行动都必须走同一套分钟 Scrubber。每次横滑的初始分钟必须由手指按下位置在行动卡宽度中的比例换算，不能因为行动已完成、已提交过分钟或卡片处于灰色完成态而默认从最大时长开始；手指在最右侧按下才等于最大时长，手指在最左侧按下就从 0 开始。拖动中允许在行动卡内部显示临时轻量进度填充，填充色必须来自该行动最终解析出的灵魂色（行动自身色优先，缺失时继承项目/目标色），并在卡片内只显示 `30m` 这类分钟胶囊；分钟量化固定以 `5m` 为最小步长递增/递减，禁止按行动时长动态放大到 `10m` 或恢复旧的 10 分钟步长；禁止出现“已完成”、确认勾、超过 50%/过半完成阈值，禁止在横滑链路里直接调用完成/打卡语义。松手提交后用同一张卡内部的短促涟漪/溅出淡出反馈，不留下灰色底；完成态只能来自分钟提交后的数据刷新或显式非横滑完成操作，不能由横滑阈值直接产生。横向 scrub 一旦被识别，本次触摸链的点击必须被消费，禁止 release 后继续触发行动详情；即使横向位移不足以提交时长，只要卡片本体已经识别出横向拖动意图，也必须取消详情点击，避免“滑动行动却打开详情”。手势响应必须挂在行动卡几何层 `actionAnchorCard` 上用于 capture 横向滑动，点击源 `ActionCardBody/Bounceable` 必须读取同一个 `useActionDurationScrub.shouldSuppressPress` 与本地横滑守卫；禁止手势和点击各自独立判断，禁止把 `panHandlers` 只挂到内层 `Pressable` 导致横滑被 Pressable 抢走。禁止在卡片下方另加独立横条、常驻轨道、刻度点、确认勾、右滑取消区或情绪条。
- 行动时长 Scrub 的分钟只写 `focus_sessions`；打卡数量单位另走行动完成量。若行动关联实体存在显式 `habit_items.unit` 且不是“次”（如 `km`），松手后必须在当下 / 朝向原页面弹出数值输入，不跳行动详情；确认后写 `habit_logs.value/unit`，再写本次分钟到 `focus_sessions`。`次` 是计数语义，不弹数值输入，实体详情行动记录通过日志次数累计。禁止读取 `plans.unit_template` 作为右滑量化 fallback。
- 行动时长进度填充当前由 `scrubX` 驱动 `width`，因此同一反馈动画禁止 `useNativeDriver: true`；否则 RN native animated 会报 `Style property 'width' is not supported by native animated module`。
- 行动投影必须区分重复与待办：`frequency_type` 为空或 `none/one_time` 时不是每日重复，而是一次性待办；它在 `[start_date, end_date]` 内未完成前每天显示，任意一天写入 `habit_logs` 后，后续日期不再显示。只有 `daily / weekly / interval` 才按重复规则投影。
- 第一版隐藏情绪记录入口：行动时长提交后只允许显示分钟反馈，不弹情绪选择、不写新的 `habit_logs.mood`；`moment_meta.mood` / `habit_logs.mood` 字段只作为未来兼容和旧数据保留，不能成为打卡前置步骤，也不能参与横向手势判定。
- 行动关联想法只认 `links.link_origin='system'`，行动关联实体只认 `habit_items`；打卡写实体日志不得通过通用 `links/getEntityLinks` 推断实体。
- 行动记录（`action_moment`）数据方向固定为 `habit → thought, link_origin = 'action_moment'`，与 `system` 链接互不干扰；`action_moment` thought 标题始终为空，业务空判断只看正文 + 图片，不看标题；全链路排除：`graphNodes.getAllNodes/searchNodes`、`thoughtQueries.SEARCHABLE_THOUGHTS_WHERE`、`graphData.getGraphData/getNodeWithConnections` 均已添加 NOT EXISTS 或 WHERE 排除，v1 不进全局图谱/沉思首页/搜索；清理走 `hardDeleteThoughtTree` 确保 mention links/thought_logs/moment_meta 全部清除。
- 修改记录器、行动布局、朝向、番茄钟时必须各走对应分区，不能为了一个 UI bug 横跨多个真相源。

## 当前定稿合同速查（2026-05）

后续修改当下页时，先对齐这组“最终视觉与交互合同”，再进入具体代码：

- 周日期条：只改 `selectedDate`。点击切日，横向整周分页；右滑上一周，左滑下一周，只有接近整页滑出才提交，轻扫必须回弹。横滑确认后必须锁住父级纵向滚动和上拉设置手势。
- 日期点亮：选中态是白色发光 squircle 胶囊，动画与想法/仓库首页胶囊标题一致；不使用蓝色、不显示底部小点。未选中的今天只用中性浅描边。
- 顶部标题：`当下/朝向/日期标题` 必须同级字号和同一行视觉合同。日期探索标题只显示 `M月D日`，不能大于“当下/朝向”。
- 专注胶囊：只显示沙漏 + 该日期真实专注总时长；数据来自 `focus_sessions`，显示为 `Nm` / `Nh` / `NhMMm`，不能静态写 `00:00`、回退成 `HH:MM`，也不能使用冗长 `min` 文本。专注面板只保留 `正计时 / 倒计时 / 番茄钟`，不再有“补录”。
- 当下记录：只记录日记，不混入“想法”标签；入口图标必须是带笔的日记语义，22px 裸图标，outline/solid 交叉淡入淡出，不硬切黑色。
- 添加行动：右下 FAB 复用 `GlassAddButton`；新行动默认日期必须是当前 `selectedDate`；无父项目/目标上下文时不默认注入“健康 · 行动”，只使用中性默认灵魂色。
- 行动时间锚点：有可解析开始时间的行动，无论当天有几个，都必须显示行动点、开始时间和持续时长；没有开始时间就整组隐藏点、时间、时长和 rail，不能显示黑点、`—` 或当前时间伪造。
- 行动卡片：只包行动内容，时间锚点留在左侧；卡片向右铺开，动态高度由标题、正文、地点、项目等内容自然决定。禁止固定大卡、彩色竖条、额外灰底。
- 行动正文：未完成时正文用中性阅读色，不能过灰；地点/项目/@ 等才进入弱元信息灰。完成后标题灰色 + 删除线，正文和元信息同步变淡但不加删除线。
- 横向记录时长：拖动整张行动卡本体，填充色使用该行动灵魂色；横向滑动只允许预览/提交分钟，拖动反馈永远是 `Nm` 分钟胶囊，提交值必须按 `5m` 为单位变化；无开始时间行动也不能过半完成、显示“已完成”或调用完成/打卡处理；松手后涟漪/溅出淡出，不留灰色残影。横向手势一旦识别，必须消费本次点击，松手不得进入行动详情。
- 空日期：不显示“今天还没有行动”、空态按钮或建议文案；只保留安静留白和右下添加行动 FAB。

## 改动分区门禁

| 分区 | 可以改 | 默认不能改 | 必跑门禁 |
|---|---|---|---|
| 时间换算 / 行动区高度 | `src/features/Schedule/components/breathing-timeline/timeMapping.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js`, `src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js` | 记录保存、番茄钟、头部切换、旧河床组件 | `npm run audit:tidal-pointer-layout` |
| 当下行动列表 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/components/tidal-flow/actionDisplayModel.js`, `src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js`, `src/features/Schedule/components/tidal-flow/ActionCardBody.js`, `src/features/Schedule/utils/actionTime.js` | 行动保存、朝向分组、记录面板 | `npm run audit:tidal-pointer-layout` |
| 行动投影 / 未定时行动 | `src/features/Schedule/components/tidal-flow/TidalNowStripPane.js`, `src/features/Schedule/components/tidal-flow/timelineLayout.js` | 记录保存、番茄钟 | `npm run audit:tidal-pointer-layout` |
| 行动时长 Scrubber | `src/features/Schedule/hooks/useActionDurationScrub.js`, `src/features/Schedule/components/ActionDurationScrubber.js`, `src/features/Schedule/components/tidal-flow/ActionDurationLayer.js`, `src/features/Schedule/components/TidalEnergyRow.js`, `src/features/Schedule/utils/actionTime.js` | 时间换算、朝向分组 | `npm run audit:tidal-pointer-layout` |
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

## 铁律

| 级别 | 名称 | 约束 | ← 错误后果 |
|:---:|------|------|-----------|
| 🔴 | **action_moment 禁止 eager INSERT** | 打开 BioDetail 前不得写入 thought 到 DB，必须 lazy 创建（onSave 时才 INSERT） | 用户未输入内容返回时残留空 thought，saveNow 因自动标题非空跳过 onEmptySave 清理 |
| 🟡 | **标题 ≠ 内容** | BioDetail 的 saveNow 空检测条件为 `!title.trim() && !content.trim()`，自动标题会欺骗此检查 | 任何场景中自动生成标题的 thought 都不能依赖此条件来判空 |
| 🟢 | **朝向投入 = 实际专注** | 朝向视图目标组副标题只显示 `今日投入 Xm`（来自 `focus_sessions` 聚合），不显示百分比；当下视图行动卡旁显示规划时长（`start_time→end_time`） | 混淆规划时长与实际投入，或添加百分比增加认知负担 |

## 交叉引用

| 场景 | Skill |
|---|---|
| 当下页编排 / 弹窗 | `mod-schedule-homepage` |
| 拖拽、捏合、长按 | `sys-gesture-principles` |
| UI 样式系统 | `sys-ui-design` |
| 想法编辑器引擎 | `eng-thought-template` |
