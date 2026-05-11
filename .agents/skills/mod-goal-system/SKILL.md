---
name: mod-goal-system
description: 涉及目标/阶段/项目层级、规划全景修改，或询问目标/规划模块是否可收尾、可发布、可上架时必须参照
---

# 目标层级系统

> 定位：Vision → Stage → Project → Action 四级层级，回答“我正在朝哪里走”。
> 哲学锚点：四层目标模型不是自上而下的规划，是从想法（土壤）自下而上生长的树。
> 收尾判断：凡是询问本模块是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。

## Owner 范围

| 能力 | 主文件 |
|---|---|
| 长期目标详情 | `src/features/Schedule/components/VisionDetailModal.js` |
| 项目详情 | `src/features/Schedule/components/PlanDetailModal.js`, `src/features/Schedule/components/ProjectDetailModal.js`, `src/features/Schedule/components/project-detail/ProjectActionRow.js`, `src/features/Schedule/utils/projectProgress.js` |
| 详情原生路由 | `src/features/Schedule/routes.js`, `src/features/Schedule/screens/SchedulePlanDetailScreen.js` |
| 详情统一内容壳层 | `src/features/Schedule/components/ScheduleHorizontalDetailModal.js`, `src/features/Schedule/components/ScheduleDetailContextBadge.js`, `src/features/Schedule/components/ScheduleCenteredDetailCard.js`, `src/features/Schedule/components/ScheduleThoughtPreviewCard.js` |
| 规划全景 | `src/features/Schedule/screens/PlanPanoramaScreen.js`, `src/features/Schedule/components/panorama/*`, `src/features/Schedule/hooks/usePlanPanoramaData.js`, `src/features/Schedule/hooks/usePlanPanoramaCreateActions.js`, `src/features/Schedule/utils/buildPlanPanoramaGroups.js` |
| 非活跃旧甘特组件 | `src/features/Schedule/components/GanttChart.js` |
| 规划数据操作 | `src/shared/hooks/usePlanActions.js`, `src/shared/components/domain/ContextPicker.js` |

## Resources 路由

| 场景 | 必读文件 |
|---|---|
| 目标/项目详情 UI、详情操作、ContextPicker | `resources/detail-modals.md` |
| PlanPanorama 当前列表/统一规划白板 | `resources/panorama.md` |

## 数据模型

```text
plans
  type: 'goal' | 'project' | 'habit'  // 产品概念 Action = DB type 'habit'
  parent_id -> 父节点 ID
  stage_id  -> 所属阶段（项目专用）
  status: 'active' | 'done' | 'farewell'
  color_type: 灵魂色
  root_thought_id: 建立规划来源想法 ID（只作溯源，不拥有源想法）
```

## 回望边界

- 回望页的 `规划馆` 只读取已经超过 `end_date` 且仍未完成 / 未告别的 goal / project / habit，作为时间生命周期回看入口。
- `规划馆` 必须复用 `PlanPanoramaScreen` 的 `overdue` scope 和原生 `SchedulePlanDetail` 详情跳转；不得在回望页另做一套规划列表、指标面板、当下行动列表、完成率面板或创建能力。

## 从想法建立规划

- BioDetail 右上角入口文案为“建立规划”，弹层标题也为“建立规划”，不加省略号。弹层只提供「行动 / 项目 / 长期目标」三行文字选择，不加额外图标。
- BioDetail 选择类型后只做两件事：保存源想法最新 title/content/images，并把 `planningDraft` 交给 `PlanPanorama`。BioDetail 不得直接 `insertPlan` 或直接创建 `plant` 链接。
- `PlanPanorama` 只消费一次 `planningDraft`，并进入 `SchedulePlanDetail` 的新建确认页：行动走 `habit-create`，项目走 `project-create`，长期目标走 `goal-create`。
- 只有用户在规划详情确认创建后，才创建新的 `plans` 记录：复制源想法的 title/content/images，写入 `root_thought_id`。
- 确认创建后同时创建 `links`：`source_type='thought'` → `target_type='goal' | 'project' | 'habit'`，`link_origin='plant'`，用于关系图谱和“已建立规划”列表。
- 建立规划不是升级/迁移/移动。删除或硬删新规划只删除规划树及规划侧链接，不得删除、清空或修改源 `thoughts`。
- 行动 / 项目 / 长期目标共用这一合同；不同入口只改变 `plans.type` 和后续规划详情能力。取消或返回新建详情页必须创建零数据。

## 国际化边界（中英文切换）

- 规划模块所有系统 UI 文案必须走 `useLanguage().t(...)` 或 `src/shared/i18n/domainLabels.js`；包括“长期目标 / 项目 / 行动”、灵魂色标签、详情页字段、创建菜单、关联实体区、空态、弹窗和回望入口。
- 数据库存储的规划类型和状态保持 canonical 值：`goal` / `project` / `habit`、`active` / `done` / `farewell`。产品显示上的 Action = DB `habit`，显示时翻译为“行动 / Action”，禁止把英文显示值写回数据库。
- 用户内容不翻译：目标标题、项目标题、行动标题、备注、阶段名、地点、用户自定义灵魂色名、用户输入的单位或内容都按原文展示。
- 行动关联实体的单位选项可以显示为本地化文本，但落库值必须保持原始单位值（例如 `次`、`页`、`km`），避免破坏次数统计和历史数据。

## P0 / P1 铁律

| 等级 | 铁律 | 约束 |
|---|---|---|
| 🔴 P0 | 列表是真相源，白板是普通层 + 当前投影 | Plans / Stages 是规划真相源；统一规划白板保留普通白板本地卡片/便签/照片能力，但不提供隐藏活跃目标/项目或创建分组框的能力，删除/归档/重命名必须回到规划列表；布局准备会补齐当前规划节点缺失投影并清理已完成/过期/未来节点 |
| 🔴 P0 | 布局准备不覆盖手动坐标 | 进入统一规划白板时，布局准备只补缺失的 `planning_board_items`；已有规划卡片坐标属于用户白板投影状态，禁止被默认布局重写 |
| 🔴 P0 | Stage 不形成白板分组框 | Stage 只作为 Goal 内项目归属、当前周期约束和默认布局 lane；统一规划白板不生成、不加载、不渲染带 `stage_id` 的 `board_groups`，历史遗留 Stage 分组必须在布局准备阶段清理 |
| 🔴 P0 | 阶段组硬删无孤儿 | 目标/项目/行动树硬删时，历史阶段派生的 `board_groups` 必须先清空 `thoughts.board_group_id`、`board_thought_items.board_group_id` 与 `board_item_items.board_group_id`，并清理 `group_${id}` 链接，再删除 group |
| 🔴 P0 | Goal 只有一个当前 Stage | 每个长期目标运行时只能有一个 `status='active'` 的当前 Stage；历史 Stage 允许保留为 `completed`，但不得参与当前项目归属兜底；没有当前 Stage 时自动补一个“默认阶段” |
| 🔴 P0 | 当前阶段创建必须原子化 | `ensureSingleStageForGoal` 是兼容入口，真实语义是 get-or-create 当前 active Stage；必须在串行化的独占事务内重查并创建当前 Stage，遇到 SQLite 短暂锁定必须在 helper 层退避重试；新增项目 / 项目归属 / 目标详情加载不得各自手写阶段兜底 |
| 🔴 P0 | 阶段迭代要留历史 | `advanceGoalStage` 必须先把当前 Stage 标记为 `completed` 并写结束日期，再创建新的 active Stage；只允许按用户选择结转未完成项目，禁止把历史 Stage 项目无条件搬回当前 Stage |
| 🔴 P0 | Project 只能归属一个 Goal | 项目的 `plans.parent_id` 只能指向一个 `type='goal'` 长期目标或为空；归属 Goal 时必须同步写入该 Goal 的 primary `stage_id`，清空 Goal 时才清空 `stage_id`；阶段不得通过项目归属选择器成为项目父级 |
| 🔴 P0 | Project 只能关联未过期 Action | 项目详情 `ContextPicker targetType="link_action"` 只能展示未关联、未归档、未告别且 `end_date >= today` 或无结束日的行动；`end_date < today` 的过期行动不得回流到项目关联行动候选 |
| 🔴 P0 | Action 不独立上白板 | 全景白板中 Action 不作为独立卡片节点，只内嵌在 Project 卡片 |
| 🔴 P0 | Action 只能归属一个 Project | 行动的 `plans.parent_id` 只能指向一个 `type='project'` 的项目或为空；ContextPicker 的 `targetType="action"` 必须只展示/接受未归档、未告别且 `end_date >= today` 或无结束日的项目，长期目标和阶段只能作为不可选上下文或不展示，禁止行动直接关联目标/阶段 |
| 🔴 P0 | Goal→Project 自动归属连线 | 进入统一规划空间必须 upsert `link_origin='auto_goal_project'` 连线；细灰线，编辑模式不可删 |
| 🔴 P0 | 删除先落库再关闭 | 长期目标 / 项目 / 行动详情删除必须 `await` 共享删除回调成功，完成 `loadPlans` / `loadHabitLogs` 后再关闭页面；`getPlanById` 和统计子查询必须过滤 `deleted_at IS NULL`，禁止已软删规划被重新打开或计入父级统计 |
| 🔴 P0 | 当前全景无甘特入口 | `PlanPanoramaScreen` / Header 只暴露列表、范围切换、地图；页面只做编排，不直接持有创建菜单状态，新增入口必须委托 `usePlanPanoramaCreateActions`；右下角首页同款 `GlassAddButton` FAB 是新增规划菜单，必须提供“长期目标 / 项目 / 行动”三类入口：项目创建直接建立独立项目并进入项目详情，是否关联长期目标只在项目详情里选择；行动创建直接进入独立行动创建页，是否关联项目只在行动详情里选择；全景页是无底部 TabBar 的原生返回页，FAB 垂直位置必须走 `insets.bottom + 16`（最小 `24`）而不是复制首页 `bottom:90`；范围切换只改变“当前 / 全部”数据范围，不是甘特入口；`GanttChart` 若保留仅是非活跃旧组件，不能作为当前合同 |
| 🟡 P1 | 全景分组纯函数化 | `usePlanPanoramaData` 只加载 stages 并调用 `buildPlanPanoramaGroups`；目标/阶段/项目/行动的当前/全部过滤、行动内嵌、未分阶段兼容展示都应在纯函数里表达，避免页面或 Hook 混入 JSX/导航状态 |
| 🟡 P1 | 当前范围按规划窗口 | 规划全景收起态的“当前”只看目标 / 阶段 / 项目 / 行动是否仍在 `start_date` / `end_date` 规划窗口内；行动的 `weekly` / `interval` / 今日是否命中只属于当下 / 日程视图，不能把仍在规划窗口内的行动从全景当前范围过滤掉 |
| 🟡 P1 | 阶段周期约束项目当前态 | 已归属 Goal 的项目在“当前”范围下必须同时满足 primary Stage 周期和项目自身周期；Stage 过期 / 未开始时，项目只在“全部”范围可见 |
| 🟡 P1 | 全景不显示今日完成态 | 规划全景行动行只表达规划窗口内是否仍存在，不读取 `habitLogs` / `isCheckedToday`；今天完成不代表未来无需继续做，禁止因此划线、打勾或灰化行动文本 |
| 🟡 P1 | 范围切换原位展开 | 规划全景“当前 / 全部”切换必须在对应 Goal / Stage / Project 或独立区域内原位展开 / 收起非当前内容；禁止整页或整列表淡出刷新；新增 / 移除节点用 LayoutAnimation 承接高度变化，新增节点还要用局部 `Animated.View` 从上方轻拉出到原位，右上角图标可保留 140ms 轻反馈 |
| 🟡 P1 | 阶段位置稳定 | 阶段标题在当前 / 全部范围切换前后必须占用同一套 `stageFrame` 几何位置；当前范围下没有可见项目的阶段只能弱化边框 / 底色，不能退化成单独的 label-only 行 |
| 🟡 P1 | 行动不二次折叠 | `buildPlanPanoramaGroups` 已按当前 / 全部范围过滤 actions，`PlanPanoramaListView` 必须原样渲染项目下的 actions；禁止再用 `MAX_ACTION_PREVIEW` 或“还有 x 个行动”替代真实行动行 |
| 🔴 P0 | 全景长期目标不折叠 | 规划全景列表不维护长期目标展开 / 折叠状态；长期目标卡片点击进入目标详情，Stage 仍是描边框容器，Project / Action 不再单独折叠 |
| 🔴 P0 | Action 内嵌 Project 卡片 | 列表视图 Action 是 ProjectCard 内只读 dot + 文本，禁止独立行 |
| 🔴 P0 | 详情页结构骨架统一 | 顶部胶囊 `ScheduleDetailContextBadge`，主体白卡 `ScheduleCenteredDetailCard`，章节与入口走共享组件 |
| 🟡 P1 | 一卡到底 | 目标 / 项目 / 行动详情主体都在同一张白卡，内容不能散落卡外 |
| 🟡 P1 | 原生横向进退 + 右滑返回 | 长期目标 / 项目 / 行动详情必须通过 native stack 路由 `SchedulePlanDetail` 打开，路由配置 `presentation: "card"`、`headerShown: false`、`gestureEnabled: true`、`fullScreenGestureEnabled: true`、`gestureDirection: "horizontal"`，复用 BioDetail / AddItem 的系统右滑返回；禁止用 RN `Modal` / PanResponder 作为这三类详情的主导航手势。`ScheduleHorizontalDetailModal` 只可在 `nativeStack` 模式承载详情内容，不能再承载行动创建主路径 |
| 🟡 P1 | 详情白卡自然高度 | Header 悬浮覆盖；白卡高度由内容自然撑开，短内容在整屏中动态居中，长内容由外层 ScrollView 承载页面滚动；禁止测量内容后写死 height/maxHeight/top，也禁止内部 ScrollView 截断白卡 |
| 🟡 P1 | 详情白卡内距同源 | 长期目标 / 项目 / 行动详情白卡必须统一读取 `SCHEDULE_DETAIL_CARD_SPACING`；禁止三类详情各自写不同 `paddingTop` 造成标题贴顶或节奏分裂 |
| 🟡 P1 | 详情白卡栅格同源 | 三类详情的属性行、备注行、章节头、内嵌列表项必须共用 `rowMinHeight/rowIconSlot/rowLabelWidth/sectionHeaderMinHeight/listItemMinHeight` 等栅格 token；禁止页面单独写 label 宽度、图标 margin、蓝色新增按钮或重图标造成视觉分裂 |
| 🟡 P1 | 详情字体同源 | 长期目标 / 项目 / 行动详情白卡必须统一读取 `SCHEDULE_DETAIL_TEXT`；标题、章节、正文属性行、上下文和空态都不能各自硬编码字号 / 行高 / 字重 |
| 🟡 P1 | 详情主标题居中直编 | 长期目标 / 项目 / 行动详情白卡内的主标题必须水平居中；点击标题直接在原位切换同字号 TextInput 编辑，blur / done 保存，空标题回退原值并提示；更多菜单不得提供“编辑标题”。禁止目标标题左贴卡片内容区或点标题弹 action sheet |
| 🟡 P1 | 详情日期裸值 | 长期目标 / 项目 / 行动详情中的日期只显示业务日期或日期区间；同日只显示一个日期，禁止追加“当天/今天”等相对说明 |
| 🟡 P1 | 正文入口分层 | 三类详情必须先显示日期，再显示正文 / 备注入口；长期目标 / 项目 / 行动详情都使用一行轻量备注入口，项目备注固定在日期之后、进度之前，行动备注固定在执行属性之后、关联实体之前；空态为“添加备注”，点击从当前 native stack 详情页进入对应 BioDetail 模板；白卡内不显示“想法模板”标题行，不重复对象标题；禁止在详情卡内再放“思考与规划/统一规划空间”入口 |
| 🟡 P1 | 长期目标阶段闭环 | 长期目标详情章节标题只显示“阶段”；阶段区用轻量面板包住名称和项目，“下一阶段”放标题行右侧；阶段名称支持原位编辑，新增项目写入当前 active Stage，历史阶段只做轻量回看 |
| 🟡 P1 | 阶段日期=生命周期 | 阶段不暴露手动日期选择器；start_date 在创建/advanceGoalStage 时自动写入当天，end_date 在迭代时自动写入；当前阶段底部 footer 行左对齐显示 `YYYY.MM.DD 起`（caption 字号灰色），右对齐「下一阶段 ›」；历史阶段显示自动时间跨度；阶段名无编辑图标（点文字本身进入编辑） |
| 🟡 P1 | 目标日期=生命周期 | 长期目标不暴露日期行和 CalendarModal；start_date 创建时自动写入，end_date 通过 ··· 菜单「结束目标」写入 today 并 status→done；阶段名内联在 section header 行 |
| 🟡 P1 | 阶段推进=自动结转 | 推进阶段时始终 carryOpenProjects=true，未完成项目自动迁入新阶段（stage_id 更新），已完成项目留在旧阶段；简单确认对话框，无分叉选项 |
| 🟡 P1 | 历史阶段=时间重叠匹配 | 历史阶段项目列表基于时间重叠查询（project.start_date ≤ stage.end_date AND project.end_date ≥ stage.start_date），而非 stage_id 归属；同一项目可出现在多个历史阶段；历史阶段可展开/折叠查看项目；项目数=0 时不显示数量；当前阶段仍用 stage_id 管理 |
| 🟡 P1 | 项目进度按次数汇总 | 项目详情进度只能用关联行动的应完成次数 / 已完成次数汇总；应完成次数由行动 `start_date/end_date/frequency_type/frequency_value` 计算，已完成次数来自周期内去重 `habit_logs.date`；禁止退回“今日已打卡行动数 / 行动数” |
| 🟡 P1 | 项目状态只做日期展示态 | 项目详情的状态胶囊必须由当前有效 `start_date/end_date` 和进度实时派生：结束日未超过今天时不显示完成 / 逾期类状态；把 `end_date` 从过去改到未来必须立刻隐藏 Done，等再次超过结束日后才按完成进度显示 Done 或 Overdue；不得因为 `end_date < today` 自动把 `plans.status` 写成 `done` |
| 🟡 P1 | 项目行动行轻量 | 项目详情的关联行动行只展示行动标题与轻量逾期标记，并可进入行动详情；逾期只在行动 `end_date < today` 且状态不是 `done/farewell/completed` 时显示；禁止复用 `HabitItem` 或展示打卡圈、checkmark、连续天数、火焰、行动历史统计 |
| 🟡 P1 | 灵魂色传递 | 目标色向下继承到阶段 / 项目 / 行动 |
| 🟡 P1 | 自动线视觉区分 | auto 线细灰，手动线 soulColor |
| 🟡 P1 | 独立项显式分区 | `parent_id=null` 的独立项目和独立行动必须进入 `standaloneGroup`，在“独立项目与行动”轻量区域内展示；已经归属某个 Goal 的项目即使缺失 / 遗留 `stage_id`，也必须归入该 Goal 的 primary Stage，禁止在 Goal 内再显示“未分阶段项目”区 |

## 必跑门禁

| 改动 | 命令 |
|---|---|
| 规划全景 / 白板入口 / 全景列表 | `npm run audit:planning-surface && npm run audit:planning-open`；如需定位可单跑 `scripts/check_planning_panorama_contract.js` / `scripts/check_planning_detail_route_contract.js` / `scripts/check_planning_projection_contract.js` |
| 规划生命周期 / 删除 / 恢复 | `npm run audit:planning-lifecycle && npm run audit:db-integrity` |
| 平台布局、LayoutAnimation、monospace | `npm run audit:platform-capabilities` |
| 触及白板投影 | `npm run audit:whiteboard-contract && npm run audit:whiteboard-data` |

## 交叉引用

| 场景 | 参照 |
|---|---|
| ScheduleScreen 弹窗编排 | `mod-schedule-homepage` |
| 行动详情弹窗 | `../mod-schedule-homepage/resources/action-detail.md` |
| @提及链接 / 自动连线 | `eng-relationship-graph` |
| UI 样式 / 灵魂色 | `sys-ui-design` |
| 删除/恢复/硬删 | `sys-data-lifecycle` |

## 核查清单

- [ ] 灵魂色是否从目标向下继承？
- [ ] 全景页行动是否去重？
- [ ] 日期是否在三类详情里都紧跟身份区，且出现在备注 / 想法正文入口之前？
- [ ] 目标 / 项目 / 行动是否都使用一行备注入口，项目备注是否无标题行、无重复标题且在日期之后、进度之前并可跳转 BioDetail 并写回 plans；行动详情是否只显示一行“添加备注/备注预览”并从当前页跳 BioDetail？
- [ ] 日期显示是否只保留裸日期 / 日期区间，没有“当天/今天”等相对说明？
- [ ] 三类详情的属性行 / 备注行 / 章节头是否使用同一图标槽、标签宽、行高和章节间距？
- [ ] 长期目标详情是否只显示“阶段”标题，并闭环完成阶段命名、阶段日期、添加项目和进入下一阶段？
- [ ] 项目详情进度是否按关联行动应完成次数 / 已完成次数汇总，而不是今天已打卡行动数 / 行动数？
- [ ] 项目详情关联行动行是否只展示行动标题与必要的轻量逾期标记并可打开行动详情，没有打卡圈 / checkmark / 连续天数 / 火焰？
- [ ] 详情间跳转是否用 `navigation.push("SchedulePlanDetail", ...)` 原生入栈，而不是先关闭当前详情再打开下一详情？
- [ ] 三类详情是否走 `SchedulePlanDetail` native stack，拥有 BioDetail / AddItem 同款右滑返回和左上返回按钮？
- [ ] 长期目标 / 项目 / 行动详情白卡主标题是否都能点击原位编辑，且更多菜单没有“编辑标题”入口？
- [ ] 进入统一规划空间是否同步 `auto_goal_project` 连线？
- [ ] 统一规划白板是否没有提供隐藏/删除活跃目标、项目或创建分组框的入口？
- [ ] 右上角范围切换是否只是当前 / 全部数据范围，且没有恢复常驻规模摘要？
- [ ] 全景行动行是否没有读取今日完成态，没有因今天打卡而划线、打勾或灰化？
- [ ] 是否没有重新暴露甘特 / 视图切换入口？
- [ ] 独立项目 / 独立行动是否仍能在规划全景的“独立项目与行动”区域出现，且以项目层级框展示，不会被当作真实目标打开？
- [ ] 是否没有 Goal → Action 的“直接行动”旁路；历史 goal-parent action 是否被归并到独立行动区域？
- [ ] Action 是否没有作为独立白板卡片？
- [ ] 项目关联归属是否只允许选择一个长期目标或无关联，归属 Goal 时是否同步写入 primary stage_id，且没有把阶段渲染成可选项？
- [ ] 行动关联归属是否只允许选择一个未过期项目或无关联，且没有把已过期项目、长期目标、阶段渲染成可选项？
- [ ] 项目关联行动是否只展示未过期行动，且没有把已过期行动重新挂入项目？
- [ ] 英文模式下规划系统文案已翻译，但目标 / 项目 / 行动标题与用户备注未被自动翻译？
- [ ] 行动关联实体单位是否只翻译展示层，落库值仍保持原始单位？
