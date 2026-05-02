# 行动详情 (ActionDetailModal)

> **定位**：单个行动的全属性编辑面板 — 频率、时间、灵魂色、关联实体、打卡日历。
> **文件**：`src/features/Schedule/components/ActionDetailModal.js` + `src/features/Schedule/components/ScheduleDetailContextBadge.js` + `src/features/Schedule/components/ScheduleCenteredDetailCard.js` + `src/features/Schedule/hooks/useActionDetail.ts`

## 四象限行动类型模型

> 时间和频率是**正交**的两个维度，由独立 Switch 控制。

| 时间开关 | 频率开关 | 行动性质 | 示例 |
|----------|----------|----------|------|
| ✅ 开 | ✅ 开 | **定时习惯** — 出现在潮汐流时间线 + 需要打卡 | 每天 7:00 跑步 |
| ✅ 开 | ❌ 关 | **定时待办** — 出现在时间线，一次性任务 | 下午 3 点开会 |
| ❌ 关 | ✅ 开 | **不定时习惯** — 不出现在时间线，但需要打卡 | 每天读书 |
| ❌ 关 | ❌ 关 | **纯待办** — 不出现在时间线，不重复 | 买牛奶 |

创建模式默认：两个开关都关闭（最轻量纯待办）。
编辑模式：根据 `start_time` 和 `frequency_type` 自动判断开关初始状态。
关闭开关时同步清空 DB 字段（`start_time=null` / `frequency_type='none'`）。

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **灵魂色一致性** | header 胶囊和左色条用同一 `getSoulAttribute(colorType)`，禁硬编码 | ← 多次用错纯色 |
| 🟡 | **顶部上下文胶囊克制** | 行动/项目/长期目标详情 header 胶囊统一复用 `ScheduleDetailContextBadge`，只显示「灵魂色 · 类型」和下拉箭头，不放闪电/星标/文件夹等 leading 图标；高度约 28px，文字走紧凑正文级 `13 / 500 / letterSpacing 0`，禁止回到大胶囊或 badge 式拉宽字距 | ← 胶囊过大/图标噪音 |
| 🟡 | **原生横向进退 + 左上返回** | 行动/项目/长期目标详情和行动创建主路径统一走 `SchedulePlanDetail` native stack，路由显式开启 `gestureEnabled/fullScreenGestureEnabled/horizontal`，复用 BioDetail/AddItem 的从右进入与右滑返回；Header 左侧必须显示 `closeIcon="chevron-back"` 返回按钮，中间胶囊由 `PageSheetHeader` 绝对居中层保持居中 | ← 三类详情交互不一致/返回入口缺失/向下返回残留 |
| 🟡 | **跳转闭环** | 点击目标/项目想法正文框、项目行、行动行或行动备注时，在 native stack 上直接 `navigate`/`push` 下一页；旧 Modal 兼容路径才允许 `requestClose(afterClose)` | ← 方向错乱/层叠竞态 |
| 🟡 | **一卡到底** | 所有章节在同一张白卡内，用 divider 分割，不拆多卡；主标题必须在白卡顶部居中 | ← borderRadius:24 规范 |
| 🟡 | **创建/编辑双态** | isCreateMode=true 时 header 显示「保存」替代「⋯」 | ← 创建缺保存按钮 |
| 🟡 | **频率-单位联动** | 修改频率时同步 `updatePlanFrequency` + `updatePlanUnit` | ← 切频率后单位残留 |
| 🟡 | **历史统计归回望** | 次数、累计投入、连续天数等历史表现不在行动详情展示；行动详情只保留可编辑计划属性、普通正文文本和关联关系，历史表现统一去回望查看 | ← 详情页信息噪音/复盘语义错位 |
| 🟡 | **四象限开关** | 时间和频率由独立 Switch 控制，互不耦合；创建默认双关 | ← 开关设计规范 |
| 🟡 | **日期选择闭环** | `CustomCalendarModal.onDateSelect(date)` 必须完成业务保存并返回结果；成功/`undefined` 由公共组件自动关闭，返回 `false` 保持弹窗打开用于校验失败 | ← 确认后不退出/静默失败 |
| 🟡 | **详情白卡自然高度** | 行动/项目/长期目标详情白卡统一走 `ScheduleCenteredDetailCard`；Header 作为 overlay 悬浮覆盖，不参与正文布局；白卡高度由内容自然撑开，短内容在整屏中动态居中，长内容由外层 ScrollView 承载页面滚动；禁止 `onContentSizeChange` 测量后写死 height/maxHeight/top，也禁止内部 ScrollView 截断白卡 | ← 三类详情高度变化后不一致/上偏 |
| 🟡 | **详情白卡内距同源** | 行动/项目/长期目标详情白卡内容内距统一读取 `SCHEDULE_DETAIL_CARD_SPACING`：`contentTop=30`, `contentX=16`, `contentBottom=18`；禁止行动用 `paddingTop: 0`、项目用 `16`、目标用 `22` 的散值 | ← 标题贴顶/三类详情节奏分裂 |
| 🟡 | **行动备注轻入口** | 行动详情不使用 `ScheduleThoughtPreviewCard`；标题下方只显示一行备注预览，空内容显示“添加备注”，点击从当前 native stack 详情页进入当前行动 BioDetail 模板并写回 `plans.content` | ← 行动详情模板化过重/备注无法闭环 |
| 🔴 | **行动单项目归属** | 行动只能关联一个项目或无关联；`ContextPicker targetType="action"` 必须只显示/接受项目，保存时覆盖唯一 `plans.parent_id`，禁止选择长期目标/阶段作为行动父级 | ← 行动归属层级混乱/看似可多选 |
| 🟡 | **实体单位优先** | 行动关联实体存在显式 `habit_items.unit` 后，行动详情隐藏单独“单位”行；单位显示在关联实体卡内，普通点击不再反复打开单位选择，只有长按才允许修改。没有显式实体单位时，`plans.unit_template` 才作为 fallback | ← 单位与实体重复/误改 |
| 🟡 | **右滑完成量闭环** | 当下 / 朝向右滑完成行动时，分钟写 `focus_sessions`；若实体单位为非“次”，必须在当前页弹出数值输入并把数值写入 `habit_logs.value/unit`，供实体详情“行动记录”累计；不得跳转行动详情页 | ← 右滑后丢量化值/实体记录无累计 |
| 🟡 | **色标选择胶囊同源点亮** | 行动/项目/目标详情打开的 `ColorLabelPicker` 中，灵魂色、用户标签、色板分组统一用 `SelectionPill`；当前选中项只由 `currentColorType/currentLabel/activePalette` 判定；`+ 添加/添加标签` 展开时必须 selected，同时当前灵魂色/用户标签退回 inactive；选择胶囊后只保存并停留，点击顶部遮罩/空白区域才退出；sheet 边界必须复用共享 `BottomSheet`，首行和左右两侧都必须预留 selected 阴影 guard，避免裁切线 | ← 色标 sheet 胶囊双选/边界不像系统弹层 |
