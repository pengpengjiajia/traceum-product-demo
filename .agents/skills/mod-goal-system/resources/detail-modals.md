# 目标 / 项目详情

## 详情页 UI 收口

- 长期目标 / 项目 / 行动详情主体必须包在同一张白卡。
- `PageSheetHeader` 只负责关闭、上下文胶囊和更多操作。
- 顶部上下文胶囊复用 `ScheduleDetailContextBadge`，只显示“灵魂色 · 类型”和下拉箭头。
- 胶囊高度约 28px，文字走紧凑正文级 `13 / 500 / letterSpacing 0`。
- 主体白卡统一走 `ScheduleCenteredDetailCard`。
- `PageSheetHeader` 作为 `headerOverlay` 悬浮覆盖，不参与正文布局；三类详情左侧统一显示 `closeIcon="chevron-back"` 返回按钮；中间胶囊必须由 Header 的绝对居中层保持视觉居中，不受左右按钮宽度影响。
- 长期目标 / 项目 / 行动详情和行动创建的主入口必须走 native stack 路由 `SchedulePlanDetail`，路由配置 `presentation: "card"`、`headerShown: false`、`gestureEnabled: true`、`fullScreenGestureEnabled: true`、`gestureDirection: "horizontal"`，以复用 BioDetail / AddItem 的系统级右滑返回。
- `ScheduleHorizontalDetailModal` 在这三类详情中只能以 `nativeStack` 模式承载内容，不能作为主导航手势；行动创建也不能再走旧 RN Modal。
- 点击进入下一层详情 / 想法模板时，native stack 模式必须直接 `navigation.push`/`navigation.navigate` 入栈，禁止先关闭当前详情再打开下一页；旧 Modal 兼容路径才使用 `requestClose(afterClose)`。
- 白卡必须像实体详情页主卡一样由内容自然撑高：短内容在整屏中动态居中，长内容自然变长并由外层页面 ScrollView 滚动承载。
- 禁止 `onContentSizeChange` 测量后反写 `height/maxHeight/top`，也禁止让白卡内部 ScrollView 截断内容。
- 白卡主标题必须居中；长期目标 / 项目 / 行动详情都遵守同一标题位置合同。标题编辑统一为点击标题本身原位编辑：同字号 `TextInput` 替换标题，blur / done 保存，空标题回退原值并提示；更多菜单不得再出现“编辑标题”，也禁止点击标题弹出 action sheet。
- 白卡内部间距必须读取 `src/features/Schedule/components/scheduleDetailSpacing.js` 的 `SCHEDULE_DETAIL_CARD_SPACING`。当前合同：`contentTop=30`, `contentX=16`, `contentBottom=18`；行动 / 项目 / 长期目标禁止各自写 `paddingTop: 0/16/20/22` 这类散值。
- 白卡内部栅格必须同源：属性行统一 `rowMinHeight=44`, `rowPaddingY=10`, `rowIconSize=18`, `rowIconSlot=24`, `rowIconGap=10`, `rowLabelWidth=64`, `rowChevronSize=14`；章节头统一 `sectionHeaderMinHeight=36`, `sectionHeaderBottom=10`；内嵌列表项统一 `listItemMinHeight=52`。禁止某个详情页单独写 65px label、随手 marginRight、20px 黑色章节图标或蓝色新增按钮。
- 白卡内部字体必须读取 `src/features/Schedule/components/scheduleDetailTypography.js` 的 `SCHEDULE_DETAIL_TEXT`。当前合同：主标题 `20/28/600/-0.3`，章节标题 `17/24/600/-0.2`，正文/属性行 `15/22/500`，说明/上下文 `13/18/500`，微文案 `11/16/500`；禁止三类详情各自硬编码 `18/22/24` 等散字号造成视觉分裂。
- 长期目标的正文入口是普通一行备注 / 定义入口：左侧裸文档图标 + “备注”标签，右侧一行预览和 chevron；它放在日期之后、阶段区之前，点击进入当前目标 BioDetail 模板，保存后写回 `plans` 并同步 @mention。
- 项目白卡的正文 / 备注入口与长期目标、行动保持同一种一行属性行：左侧裸文档图标 + “备注”标签，右侧一行预览和 chevron；必须放在日期之后、进度之前，不显示“想法模板”标题行，不重复项目标题，点击进入当前项目 BioDetail 模板，保存后写回 `plans` 并同步 @mention。
- 行动详情不渲染 `ScheduleThoughtPreviewCard`；备注只作为一行轻入口放在执行属性之后、关联实体之前，空内容显示“添加备注”，点击从当前 native stack 详情页进入当前行动 BioDetail 模板。创建行动时备注入口同样可打开 BioDetail，但必须作为创建表单草稿保存，只更新内存态的 `createNote/images/titleInput`；用户未保存行动时不得写入 `plans` 或 `thoughts`。
- Goal / Project / Action / Stage 复用 BioDetail 时，`bioItem.id` 必须是真实业务 id，`bioItem.type` 必须分别是 `goal/project/habit/stage`，`onSave` 必须更新对应 `plans/stages` 后 `return id`。禁止传 legacy `type: "bio"` 或 `stage_${id}` 这类假 id，避免 BioDetail 把规划对象误当 thought 记录自动保存。
- 详情白卡内禁止再出现“思考与规划”“进入统一规划空间”等规划白板入口；规划空间入口只保留在全景规划路径。
- 色标选择统一走共享 `ColorLabelPicker` + `BottomSheet` 边界；`+ 添加/添加标签` 展开时必须 selected，同时当前灵魂色/用户标签退回 inactive，禁止同组双选；选择胶囊后只保存并停留，点击顶部遮罩/空白区域才退出；选择器内 `SelectionPill` 必须保留白色浮起 + 三层弥散阴影，并通过内容 shadow guard 避免首行标签和 sheet 顶部/左右边界裁切，禁止关闭 `selectedShadowEnabled`。

## 三类详情卡统一视觉合同

长期目标 / 项目 / 行动详情必须像同一个组件的三种内容态，而不是三张各自设计的页面。

### 统一外壳

- 外层：统一 `ScheduleCenteredDetailCard`，短内容按可用视口动态居中，长内容自然滚动；不允许测量内容高度后写死位置。
- 白卡：统一一张白色主体卡，`borderRadius=20`，只允许轻 rim light / L1 阴影；内容不能散落卡外，也不能拆成多张悬浮卡。
- Header：统一 `PageSheetHeader + ScheduleDetailContextBadge`；胶囊只显示“灵魂色 · 类型”和下拉箭头，不显示类型图标；高度约 28px，作为 Header 中心控件绝对居中。
- 内距：统一 `SCHEDULE_DETAIL_CARD_SPACING`；顶部标题区、日期行、正文入口、关系区不得在三类详情里各写散值；所有属性行 / 备注行 / 章节头图标都必须走同一图标槽和标签宽度。
- 字体：统一 `SCHEDULE_DETAIL_TEXT`；主标题 `title` 居中，归属行 / 备注 / 日期 / 属性值使用正文级，不允许把归属行放大成标题级。

### 统一阅读路径

三类详情必须遵守同一阅读路径：

```text
身份区：标题 → 归属 breadcrumb / ContextPicker
时间区：日期
主内容区：按层级语义展示进度 / 执行规则 / 想法
补充区：一行正文预览或备注
关系区：下一级对象或关联对象
```

- 身份区只回答“这是谁 / 属于谁”，不得塞入备注、统计或大卡片。
- 时间区统一称为“日期”，格式为 `YYYY.MM.DD - YYYY.MM.DD`；起止相同只显示一个日期，禁止追加“当天/今天”等相对说明。
- 日期必须紧跟身份区：长期目标 / 项目 / 行动都先读日期，再读备注、正文预览、进度或执行属性；禁止把备注 / 想法卡放到日期前面。
- 正文入口只显示一行预览，不显示“想法模板”标签，不重复对象标题。
- 关系区按层级变化：长期目标展示阶段/项目，项目展示行动，行动展示关联实体；关系区不能抢过该层级的主内容区。

### 三类内容态

| 类型 | 主内容区 | 补充区 | 关系区 |
|------|----------|--------|--------|
| 长期目标 | 日期 + 一行备注 / 定义入口 | 不展示行动统计 | 阶段 |
| 项目 | 日期 + 一行备注入口 + 当前进度 + 行动推进；备注固定在日期之后、进度之前 | 备注预览表达阶段策略 | 关联行动 |
| 行动 | 日期 + 时间 / 频率 / 地点等执行规则 | 一行备注入口，位置在执行属性之后、关联实体之前 | 关联实体 |

### 统一组件语义

- 长期目标、项目、行动的正文入口都使用普通一行备注入口：左侧裸文档图标 + 正文级“备注”标签，右侧一行预览和 chevron；空内容显示“添加备注”。
- 项目备注固定在日期之后、进度之前，只作为一行正文预览，不显示“想法模板”标题行，不重复项目标题，不能用独立高卡节奏把项目详情撑成另一套页面。
- 日期行在三类详情中必须复用 `src/features/Schedule/components/SchedulePlanPeriodSection.js`，但视觉上必须是普通属性行：左侧裸 calendar 图标 + 正文级“日期”标签，右侧一行 `YYYY.MM.DD - YYYY.MM.DD` 值和 chevron；日期值也走 `SCHEDULE_DETAIL_TEXT.body`，禁止圆形图标底座、上下两行特殊块、monospace 日期或右侧换行日期。展开后显示“开始日期 / 截止日期”两行。
- 行动执行属性行必须与备注、关联实体共用同一白卡内容版心；不得在执行属性 block 上追加横向内距，避免日期 / 时间 / 频率 / 地点整体内缩并挤压右侧值。日期 / 时间 / 频率 / 地点都采用“左标签 + 右值 + chevron”的属性行语义；时间和频率禁止恢复 Switch。行动没有独立“单位”行，单位只属于关联实体。
- 地点编辑只使用普通文本输入确认框，按钮只允许横向 `取消 / 确定`；禁止显示“清除”按钮。`确定` 保存 trim 后的地点文本，空文本写 `null` 完成清空；`取消` 不改数据。
- 行动频率展开后仍属于白卡内的执行属性区：只展示 `每日 / 每周 / 间隔` 三个频率胶囊，禁止显示“重复”标签或“待办”胶囊；再次点击当前选中的胶囊必须取消选中并写 `frequency_type='none'`。没有频率选中即一次性待办：在日期范围内未完成前每天投影，任意一天完成一次后后续日期不再出现；项目进度应完成次数按 1 计算。星期、间隔子行都使用 `SelectionPill`，点击选项只更新值并保持展开，保存后的父级刷新也不得把展开态重置；收起必须由用户再次点击频率行或离开页面触发；禁止选中后自动折叠、关闭详情或关闭 sheet。
- 统计归属：行动详情不展示次数、累计投入、连续天数；项目只展示项目推进必要的进度；长期目标不展示行动级历史统计。这类历史表现统一进入回望。
- 项目详情的“当前进度”基于关联行动的计划完成次数汇总：每个行动按 `start_date/end_date/frequency_type/frequency_value` 计算应完成次数，再用该行动 `habit_logs` 中落在计划周期内的去重日期数作为已完成次数；项目百分比 = 已完成次数合计 / 应完成次数合计。禁止退回“今日已打卡行动数 / 行动数”。
- 项目详情的状态胶囊只能做展示态派生：结束日未超过今天时不显示完成 / 逾期类状态；把 `end_date` 从过去改到未来必须立刻隐藏 Done，等再次超过结束日后才按完成进度显示 Done 或 Overdue。未完成项目超过 `end_date` 时显示“已逾期”，但不得写库把 `plans.status` 改成 `done`。0% 进度的过期项目不能被自动标成“已完成”。
- 项目详情的“关联行动”列表只展示行动本身：轻量白行 + 行动标题 + 必要的轻量“逾期”标记，可点击进入行动详情；逾期只在行动 `end_date < today` 且状态不是 `done/farewell/completed` 时显示；禁止在项目详情行动行里恢复打卡圈、checkmark、连续天数、火焰图标或行动历史统计。
- 项目详情右侧 link 按钮只用于关联已有行动：`ContextPicker targetType="link_action"` 必须显示“选择关联行动”，内容只列出未关联且未过期的行动，已过期行动按 `end_date < today` 判定并从候选中排除；候选项使用轻量 `SelectionPill` 行，禁止复用长期目标 / 阶段 / 项目层级树，禁止显示“无关联”行，禁止在该 sheet 内重复提供“新建行动”；新建行动只走项目详情右侧 `+`。
- 行动关联实体是关系区的轻量行项，图标/缩略图固定 `34x34`、圆角 `17`，单位只作为副文案显示；不得恢复 40px+ 大图标或大实体卡，避免抢过执行规则。
- 行动关联实体选择器和已关联实体列表只显示当前物品：`items.deleted_at IS NULL` 且 `status != '告别'`；旧物博物馆馆藏不得进入行动详情的当下编辑语境。
- 点击行动关联实体整行必须打开单位选择；默认快捷单位只保留 `次 / km / 页 / + 自定义`，禁止把 `h / min / 小时 / 分钟` 等时间单位或 `米 / 千米` 等与 `km` 重复的距离单位放回默认快捷项；长按关联实体整行只弹出横向确认：`确定` 关闭，`删除` 只删除 `habit_items` 关系，不删除实体本体；单位保存只写 `habit_items.unit`，不得回写 `plans.unit_template` 或通用 `links`。

### 禁止回退

- 禁止在三类详情白卡里恢复“思考与规划 / 进入统一规划空间”入口。
- 禁止把行动备注放回标题下方，导致身份区拥挤。
- 禁止目标 / 项目正文入口重新显示“想法模板”或重复标题；长期目标备注入口禁止恢复成白卡内的大预览卡。
- 禁止行动关联实体恢复大图标 / 大容器，抢过执行规则。
- 禁止三类详情各自定义一套日期、标题、分割线、卡片阴影或胶囊大小。

## VisionDetailModal

```text
PageSheetHeader
  center = ScheduleDetailContextBadge(typeLabel="长期目标")
  closeIcon = "chevron-back"

ScheduleCenteredDetailCard
  centered title
  SchedulePlanPeriodSection(startDate = goal.start_date, endDate = goal.end_date)
  one-line note / definition preview (tap -> BioDetail goal template)
  阶段 section + 下一阶段 action
    current stage area
      名称 row (inline edit current stage title)
      日期 row (tap -> inline stage period rows)
      项目 header + 添加项目
      indented projects in current active stage
    history stages compact list
  danger zone
```

### 操作

- 标题点击直接 inline 编辑，不通过 action sheet。
- 灵魂色胶囊打开 `ColorLabelPicker`。
- 长期目标详情的章节标题只显示“阶段”，不显示“阶段与项目”；项目是阶段区里的下级内容，不和阶段并列成标题。
- 长期目标只有一个当前 active Stage；历史 Stage 可以保留为 `completed` 轻量回看，但详情页不提供“添加阶段”，也不把 Stage 渲染成可折叠卡片。
- 当前 Stage 是目标下项目的时间容器：阶段区必须用一个轻量阶段区域承载名称行、日期行和项目区；“下一阶段”是阶段级动作，放在“阶段”标题行右侧，不能伪装成项目列表里的下一行。阶段名称支持原位编辑 `stages.title`，日期行显示阶段周期并可展开轻量行设置 `start_date/end_date`；目标日期表示长期边界，阶段日期表示当前阶段周期，二者不得合并成同一个字段。
- 目标详情只在当前 Stage 下展示当前阶段项目；`parent_id` 已指向当前目标但缺失 / 无效 `stage_id` 的项目必须归入当前 active Stage；已经属于历史 Stage 的项目不得被兜底搬回当前 Stage。
- 目标详情 hook 对外暴露 `primaryStage` / `primaryProjects` / `historicalStages`；禁止继续暴露 `stageProjects` / `orphanProjects` 这类未分阶段兼容状态。
- `ensureSingleStageForGoal` 必须在 `stages.ts` 内串行化阶段写入，并对 SQLite `database is locked` 做短退避重试；其语义是确保当前 active Stage，页面层不得靠延时或跳过加载来规避锁。运行时迁移如果只看到已完成历史 Stage 或 `future` 非当前 Stage，必须新建当前 Stage，禁止把 completed / future 阶段复活成当前阶段。
- `advanceGoalStage` 必须先完成当前 Stage，再创建新的 active Stage；用户必须能选择“结转未完成项目”或“空阶段开始”，禁止自动无条件结转。详情页触发“下一阶段”时必须有进行中锁，防止重复点击 / 重复确认创建多个 active Stage。
- 新增项目入口必须放在阶段区的项目 header / 空态里，不能放在“阶段”章节标题右侧造成“添加阶段”的歧义；新增项目只有一条路径：先通过 `ensureSingleStageForGoal` 获取 / 创建当前 active Stage，再把项目写入该 `stage_id`；不得在组件里分“已有阶段 / 无阶段”两条兜底逻辑。
- 项目行：作为“项目”标签下的缩进子行展示，字号 / 字重低于阶段名，点击打开项目详情。
- 目标详情不再提供单目标白板入口，也不嵌入单目标专注图表。

## ProjectDetailModal / PlanDetailModal

```text
PageSheetHeader
  center = ScheduleDetailContextBadge(typeLabel="项目")
  closeIcon = "chevron-back"

ScheduleCenteredDetailCard
  centered title
  status
  goal breadcrumb / ContextPicker
  SchedulePlanPeriodSection(startDate = project.start_date, endDate = project.end_date)
  one-line note preview (tap -> BioDetail project template)
  progress
  active actions
  + 添加行动
  completed actions collapsible
  danger zone
```

### 操作

- 项目标题点击直接 inline 编辑，不通过更多菜单或 action sheet。
- 项目详情不渲染“思考与规划/统一规划空间”入口；只通过想法正文框进入当前项目 BioDetail 模板。
- 项目归属只能是一个长期目标或无关联：`ContextPicker targetType="project"` 必须显示“关联长期目标”，只渲染/接受 `type='vision'`；阶段不得作为项目归属选择项，选择长期目标时必须同步写入该目标的 primary `stage_id`；再次点击当前选中的长期目标必须清空归属并清空 `stage_id`。
- 行动行通过 `navigation.push("SchedulePlanDetail", { detailType: "habit" })` 打开原生行动详情。
- 进度条基于关联行动的已完成次数 / 应完成次数，而不是已完成行动数 / 总行动数；标题右侧显示百分比，说明文案显示 `x/y 次已完成`。

## ActionDetailModal

```text
PageSheetHeader
  center = ScheduleDetailContextBadge(typeLabel="行动")
  closeIcon = "chevron-back"

ScheduleCenteredDetailCard
  centered title
  project breadcrumb / ContextPicker
  SchedulePlanPeriodSection(startDate = action.start_date, endDate = action.end_date)
  time / frequency / location attributes
  one-line note preview (tap -> BioDetail action template)
  linked entities
```

- 行动详情只展示一行备注预览；空内容显示“添加备注”，位置固定在执行属性之后、关联实体之前，点击从当前 native stack 详情页进入当前行动 BioDetail 模板并写回 `plans.content`。创建行动时同一入口打开临时 BioDetail 草稿，只回写创建表单内存态，最后随保存行动一起写入新 `plans.content/images`；如果用户返回未保存行动，草稿不得单独落库。备注入口必须是普通属性行：左侧裸文档图标 + 正文级“备注”标签，右侧一行预览和 chevron，禁止做成独立小标题。
- 行动标题点击直接 inline 编辑，不通过更多菜单或 action sheet。
- 行动归属只能是一个项目或无关联：`ContextPicker targetType="action"` 必须显示“关联项目”，只渲染/接受 `type='project'`；候选项目必须排除 `end_date < today` 的已过期项目；长期目标和阶段不得作为行动可选项；再次点击当前选中的项目必须清空归属。
- 行动详情不展示次数、累计投入、连续天数等历史统计；这些属于回望/复盘语义。

## ContextPicker

`ContextPicker` 是行动归属、项目归属、关联行动、关联实体的公共选择器：

- 使用受控高度浅色 `BottomSheet`。
- 使用系统卡片/行样式。
- `targetType="project"` 是长期目标-only 选择器：标题为“关联长期目标”，选择后覆盖项目唯一 `parent_id` 并写入该目标的 primary `stage_id`；再次点击当前选中项清空归属与 `stage_id`，不渲染阶段进入 `onSelect`。
- `targetType="action"` 是项目-only 选择器：标题为“关联项目”，只展示未归档 / 未告别且未过期的项目，已过期项目按 `end_date < today` 判定并从候选中排除；选择后覆盖行动唯一 `parent_id`；再次点击当前选中项清空归属，不允许目标/阶段进入 `onSelect`。
- `targetType="link_action"` 是项目详情专用的已有行动选择器：标题为“选择关联行动”，只渲染未关联且未过期的行动，`end_date < today` 的行动不得显示；不渲染“无关联”、长期目标、阶段、项目或快捷新建。
- 规划归属选择器必须轻量：标题简化为“关联长期目标”/“关联项目”；不渲染独立“无关联”行，清空归属只通过再次点击当前选中项完成；选择或取消后保持 sheet 打开，由用户点击关闭按钮 / 遮罩退出；候选项复用 `SelectionPill` 的整行胶囊、白色选中态和轻阴影，不显示蓝色 checkmark，也禁止灰色大圆底、star/rocket 这类装饰性图标；列表必须预留 selected shadow guard，选中项提升层级，禁止阴影被 ScrollView 左右边界或相邻行裁切。
- 规划归属选择器的数据源必须是目标感知的：行动选项目时以所有未告别 / 未归档且未过期项目作为候选，`end_date < today` 的项目不得显示，目标 / 阶段分组只用于展示辅助，不能成为过滤条件；如果项目挂在失效阶段、已完成目标或历史导入数据里，仍必须通过“其他项目”兜底显示。项目选长期目标同理不能把已完成但未告别的目标过滤掉。
- 禁止退回全屏深色 Modal、黑色页面背景或大块深色列表卡。

## 平台宿主差异

- `PlanPanoramaScreen` 的 `LayoutAnimation` 只能走 `enableLayoutAnimationExperimental()`。
- `PlanDetailModal.styles` 的 monospace 回退只能读共享 capability。
- 禁止在页面或样式文件直接写 `Platform.OS`。
