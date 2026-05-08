# 行动详情 (ActionDetailModal)

> **定位**：单个行动的全属性编辑面板 — 频率、时间、灵魂色、关联实体、打卡日历。
> **文件**：`src/features/Schedule/components/ActionDetailModal.js` + `src/features/Schedule/components/ScheduleDetailContextBadge.js` + `src/features/Schedule/components/ScheduleCenteredDetailCard.js` + `src/features/Schedule/hooks/useActionDetail.ts`

## 行动执行属性模型

> 时间和频率是**正交**的两个维度，但详情页不再使用独立 Switch。是否设置由字段值表达，编辑入口统一是“属性值 + chevron”的折叠/跳转行。

| 时间字段 | 频率字段 | 行动性质 | 示例 |
|----------|----------|----------|------|
| 有 start/end | daily/weekly/interval | **定时习惯** — 出现在潮汐流时间线 + 需要打卡 | 每天 7:00 跑步 |
| 有 start/end | none | **定时待办** — 出现在时间线，一次性任务 | 下午 3 点开会 |
| 空 | daily/weekly/interval | **不定时习惯** — 不出现在时间线，但需要打卡 | 每天读书 |
| 空 | none | **纯待办** | 买牛奶 |

频率语义必须以 `frequency_type` 为唯一真相源：`daily / weekly / interval` 表示重复；`none` 表示不重复的一次性待办。UI 不显示“待办”胶囊，也不显示“重复”标签；没有任何频率胶囊选中就是 `none`。
如果行动只有日期范围而 `frequency_type='none'`，它在 `[start_date, end_date]` 内未完成前每天投影到当下页；任意一天完成一次后，后续日期不再投影。项目进度里这种行动的应完成次数固定为 1。

创建模式默认：时间为空、频率为 `none`（最轻量纯待办）。
编辑模式：根据 `start_time` 和 `frequency_type` 自动显示“未设定 / 具体值”。
清空语义必须写字段本身（`start_time=null` / `frequency_type='none'`），不得通过 UI Switch 作为第二状态源。

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **灵魂色一致性** | header 胶囊和左色条用同一 `getSoulAttribute(colorType)`，禁硬编码 | ← 多次用错纯色 |
| 🟡 | **顶部上下文胶囊克制** | 行动/项目/长期目标详情 header 胶囊统一复用 `ScheduleDetailContextBadge`，只显示「灵魂色 · 类型」和下拉箭头，不放闪电/星标/文件夹等 leading 图标；高度约 28px，文字走紧凑正文级 `13 / 500 / letterSpacing 0`，禁止回到大胶囊或 badge 式拉宽字距 | ← 胶囊过大/图标噪音 |
| 🟡 | **原生横向进退 + 左上返回** | 行动/项目/长期目标详情和行动创建主路径统一走 `SchedulePlanDetail` native stack，路由显式开启 `gestureEnabled/fullScreenGestureEnabled/horizontal`，复用 BioDetail/AddItem 的从右进入与右滑返回；Header 左侧必须显示 `closeIcon="chevron-back"` 返回按钮，中间胶囊由 `PageSheetHeader` 绝对居中层保持居中 | ← 三类详情交互不一致/返回入口缺失/向下返回残留 |
| 🟡 | **跳转闭环** | 点击目标/项目想法正文框、项目行、行动行或行动备注时，在 native stack 上直接 `navigate`/`push` 下一页；旧 Modal 兼容路径才允许 `requestClose(afterClose)` | ← 方向错乱/层叠竞态 |
| 🟡 | **一卡到底** | 所有章节在同一张白卡内，用 divider 分割，不拆多卡；主标题必须在白卡顶部居中，并且点击主标题直接原位编辑；更多菜单不得提供“编辑标题” | ← borderRadius:24 规范 |
| 🟡 | **创建/编辑双态** | isCreateMode=true 时 header 显示「保存」替代「⋯」 | ← 创建缺保存按钮 |
| 🔴 | **行动无独立单位** | 行动详情不得渲染“单位”行，创建/编辑行动不得写 `plans.unit_template`；历史行动的 `unit_template` 必须通过一次性迁移清空；频率只负责重复规则，不和单位联动 | ← 独立单位残留/与实体单位重复 |
| 🟡 | **历史统计归回望** | 次数、累计投入、连续天数等历史表现不在行动详情展示；行动详情只保留可编辑计划属性、普通正文文本和关联关系，历史表现统一去回望查看 | ← 详情页信息噪音/复盘语义错位 |
| 🟡 | **执行属性无开关** | 时间和频率都用“属性值 + chevron”行进入编辑；禁止在行动详情恢复 Switch；创建默认时间为空、频率为 `none` | ← 开关噪音/状态源分裂 |
| 🟡 | **日期选择闭环** | `CustomCalendarModal.onDateSelect(date)` 必须完成业务保存并返回结果；成功/`undefined` 由公共组件自动关闭，返回 `false` 保持弹窗打开用于校验失败 | ← 确认后不退出/静默失败 |
| 🟡 | **详情白卡自然高度** | 行动/项目/长期目标详情白卡统一走 `ScheduleCenteredDetailCard`；Header 作为 overlay 悬浮覆盖，不参与正文布局；白卡高度由内容自然撑开，短内容在整屏中动态居中，长内容由外层 ScrollView 承载页面滚动；禁止 `onContentSizeChange` 测量后写死 height/maxHeight/top，也禁止内部 ScrollView 截断白卡 | ← 三类详情高度变化后不一致/上偏 |
| 🟡 | **详情白卡内距同源** | 行动/项目/长期目标详情白卡内容内距统一读取 `SCHEDULE_DETAIL_CARD_SPACING`：`contentTop=30`, `contentX=16`, `contentBottom=18`；禁止行动用 `paddingTop: 0`、项目用 `16`、目标用 `22` 的散值 | ← 标题贴顶/三类详情节奏分裂 |
| 🟡 | **行动备注轻入口** | 行动详情不使用 `ScheduleThoughtPreviewCard`；备注只作为一行轻入口放在执行属性之后、关联实体之前，空内容显示“添加备注”，点击从当前 native stack 详情页进入当前行动 BioDetail 模板并写回 `plans.content`；创建行动时也必须允许进入 BioDetail 草稿编辑，但只能回写创建表单内存态，直到用户保存行动才随 `insertPlan` 一起落库 | ← 行动详情模板化过重/备注无法闭环/创建备注提前落库 |
| 🟡 | **日期行统一** | 行动日期行必须复用 `SchedulePlanPeriodSection`，与项目/长期目标保持同一日期范围语义：普通属性行，左侧裸日历图标 + 正文级“日期”标签，右侧一行 `YYYY.MM.DD - YYYY.MM.DD` + chevron；单日只显示一个日期，不追加“当天/今天” | ← 时间跨度视觉分裂/日期行换行 |
| 🟡 | **选中态同源** | 行动详情内的重复类型、星期、实体单位快选、时间开始/结束切换等“可选中胶囊”必须复用 `SelectionPill` 的白色选中态 + 轻阴影；禁止蓝色实心选中态或局部自定义 active 背景 | ← 与仓库/想法/标签体系分裂 |
| 🟡 | **频率折叠同源** | 行动频率编辑必须在执行属性白卡内部展开，视觉节奏对齐 `SchedulePlanPeriodSection`：顶层只保留“频率”属性行 + 值 + chevron，展开后只展示 `每日 / 每周 / 间隔` 选项，周频再展示“星期”子行，间隔再展示“间隔”子行；不显示“重复”标签，不显示“待办”胶囊；再次点击当前选中的频率胶囊必须取消选中并写 `frequency_type='none'`；选择控件遵守“选中态同源”；点击胶囊只更新值并保持展开，父级 `onUpdate` / reload 也不得重置展开态；退出/收起只能由用户再次点频率行或离开页面触发；禁止在白卡外插入 `freqEditContainer`、大分段胶囊、Switch 或横向独立控制条；展开/收起统一使用线性 `LayoutAnimation` | ← 频率编辑突兀插入/和日期折叠不一致 |
| 🟡 | **时间编辑同源** | 行动时间行只显示“时间 + 当前时间/未设定 + chevron”，点击进入时间滚轮；时间滚轮必须复用 `WheelPicker` 并读取 `wheelPickerTokens`，与 `CustomCalendarModal` 日期滚轮保持同一行高、选中高亮和吸附轴；日期选择和时间选择都必须复用 `WheelPickerSheet` 的底部 sheet，禁止日期居中浮卡、时间业务层手写 Modal；滚轮顶部不显示重复标题，只保留右侧“完成”；开始/结束切换胶囊文案固定为“开始时间 / 结束时间”，不得出现“设置开始 / 设置结束”；滚轮内选择开始/结束只更新当前目标，不自动关闭；保存后才写入时间并返回详情，禁止用 Switch 表达开关 | ← 时间行和日期/频率分裂 |
| 🟡 | **执行属性版心统一** | 行动详情的日期 / 时间 / 频率 / 地点行不得再包一层横向内距；行首图标必须与“备注”“关联实体”标题共用白卡内容版心，行尾值和 chevron 同样贴齐该版心；英文标签如 `Frequency` 必须单行显示，禁止因左侧标签槽过窄换行 | ← 执行属性区内缩、日期被挤窄 / 英文标签断行 |
| 🟡 | **地点编辑轻确认** | 地点行点击只打开普通文本输入确认框，按钮只允许横向 `取消 / 确定`；禁止显示“清除”按钮。`确定` 保存 trim 后的地点文本，空文本写 `null` 完成清空；`取消` 不改数据 | ← 三按钮纵向堆叠/清除噪音 |
| 🟡 | **三类详情同骨架** | 行动详情必须服从 `../../mod-goal-system/resources/detail-modals.md` 的三类详情卡统一视觉合同：身份区只放标题和项目归属，主内容区放执行规则，补充区放备注，关系区放关联实体 | ← 行动卡继续脱离长期目标/项目卡体系 |
| 🔴 | **行动单项目归属** | 行动只能关联一个项目或无关联；`ContextPicker targetType="action"` 必须只显示/接受项目，保存时覆盖唯一 `plans.parent_id`，禁止选择长期目标/阶段作为行动父级；候选项目必须排除 `end_date < today` 的已过期项目；取消归属通过再次点击当前选中项目完成，规划归属选择器不渲染独立“无关联”行，选择/取消后保持 sheet 打开，候选项复用 `SelectionPill` 整行胶囊 | ← 行动归属层级混乱/过期项目回流 |
| 🔴 | **实体单位唯一来源** | 行动完成量单位只来自显式 `habit_items.unit`；单位显示在关联实体卡内；点击关联实体整行必须打开单位选择，保存只写 `habit_items.unit`。默认快捷单位只保留 `次 / km / 页 / + 自定义`；禁止把 `h / min / 小时 / 分钟` 等时间单位或 `米 / 千米` 等与 `km` 重复的距离单位放回默认快捷项。时间投入只走行动时间 / 专注记录，不走实体完成量单位。长按关联实体行只弹出横向确认：`确定` 关闭，`删除` 只删除 `habit_items` 关系，不删除实体本体。禁止把 `plans.unit_template` 作为详情或右滑打卡 fallback | ← 单位与实体重复/误改 |
| 🟡 | **关联实体轻量化** | 行动详情的关联实体是补充信息，不是主卡片：区块图标保持 18px，实体缩略图固定 `34x34`，实体行只承载名称和单位，禁止回到大图标/大容器抢过执行规则 | ← 关联实体视觉过重/页面下半区拥挤 |
| 🔴 | **关联实体只显示当前物品** | 行动关联实体选择器和行动详情已关联实体列表只能展示 `items.deleted_at IS NULL` 且 `status != '告别'` 的当前物品；旧物博物馆馆藏只留在 Museum/回望历史语境，不得回流到当下行动编辑 | ← 旧物干扰当前行动 |
| 🟡 | **右滑完成量闭环** | 当下 / 朝向右滑完成行动时，分钟写 `focus_sessions`；若实体单位为非“次”，必须在当前页弹出数值输入并把数值写入 `habit_logs.value/unit`，供实体详情“行动记录”累计；不得跳转行动详情页 | ← 右滑后丢量化值/实体记录无累计 |
| 🟡 | **色标选择胶囊同源点亮** | 行动/项目/目标详情打开的 `ColorLabelPicker` 中，灵魂色、用户标签、色板分组统一用 `SelectionPill`；当前选中项只由 `currentColorType/currentLabel/activePalette` 判定；`+ 添加/添加标签` 展开时必须 selected，同时当前灵魂色/用户标签退回 inactive；选择胶囊后只保存并停留，点击顶部遮罩/空白区域才退出；sheet 边界必须复用共享 `BottomSheet`，选择器内容必须预留 shadow guard，保留白色浮起 + 三层弥散阴影，禁止关闭 `selectedShadowEnabled` 或退回平面灰底 | ← 色标 sheet 胶囊双选/边界不像系统弹层 |
| 🟡 | **色标无幽灵标签** | 顶部胶囊只允许展示当前存在的预设色标或已注册自定义标签；若 `plans.color_type` 指向已删除的 `custom|color|label`，打开选择器时必须回落默认并写回，删除自定义标签也必须同步清理引用它的规划色标；自定义标签输入框不显示“输入标签名称…”这类占位提示 | ← 删除标签后仍显示“课程”等幽灵标签 |
