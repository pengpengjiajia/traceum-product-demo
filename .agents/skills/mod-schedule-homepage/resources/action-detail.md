# 行动详情 (ActionDetailModal)

> **定位**：单个行动的全属性编辑面板 — 频率、时间、灵魂色、关联实体、打卡日历。
> **文件**：`src/features/Schedule/components/ActionDetailModal.js` + `src/features/Schedule/components/ScheduleDetailContextBadge.js` + `src/features/Schedule/components/ScheduleCenteredDetailCard.js` + `src/features/Schedule/components/ScheduleThoughtPreviewCard.js` + `src/features/Schedule/hooks/useActionDetail.ts`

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
| 🟡 | **右滑返回 + 左上返回** | 行动/项目/长期目标详情统一包 `ScheduleSwipeDismissView`，只支持向右横滑关闭；详情 Modal 禁止默认 `slide` 动画，避免向下返回语义；Header 左侧必须显示 `closeIcon="chevron-back"` 返回按钮，中间胶囊由 `PageSheetHeader` 绝对居中层保持居中 | ← 三类详情交互不一致/返回入口缺失/向下返回残留 |
| 🟡 | **滑出状态必须复位** | 三类详情传 `resetKey={visible}` 给 `ScheduleSwipeDismissView`，保证右滑关闭后再次打开仍可继续右滑返回 | ← 再次进入后手势锁死 |
| 🟡 | **一卡到底** | 所有章节在同一张白卡内，用 divider 分割，不拆多卡；主标题必须在白卡顶部居中 | ← borderRadius:24 规范 |
| 🟡 | **创建/编辑双态** | isCreateMode=true 时 header 显示「保存」替代「⋯」 | ← 创建缺保存按钮 |
| 🟡 | **频率-单位联动** | 修改频率时同步 `updatePlanFrequency` + `updatePlanUnit` | ← 切频率后单位残留 |
| 🟡 | **历史统计归回望** | 次数、累计投入、连续天数等历史表现不在行动详情展示；行动详情只保留可编辑计划属性、想法预览和关联关系，历史表现统一去回望查看 | ← 详情页信息噪音/复盘语义错位 |
| 🟡 | **四象限开关** | 时间和频率由独立 Switch 控制，互不耦合；创建默认双关 | ← 开关设计规范 |
| 🟡 | **日期选择闭环** | `CustomCalendarModal.onDateSelect(date)` 必须完成业务保存并返回结果；成功/`undefined` 由公共组件自动关闭，返回 `false` 保持弹窗打开用于校验失败 | ← 确认后不退出/静默失败 |
| 🟡 | **详情白卡自然高度** | 行动/项目/长期目标详情白卡统一走 `ScheduleCenteredDetailCard`；Header 作为 overlay 悬浮覆盖，不参与正文布局；白卡高度由内容自然撑开，短内容在整屏中动态居中，长内容由外层 ScrollView 承载页面滚动；禁止 `onContentSizeChange` 测量后写死 height/maxHeight/top，也禁止内部 ScrollView 截断白卡 | ← 三类详情高度变化后不一致/上偏 |
| 🟡 | **想法正文框统一** | 行动/项目/长期目标详情都必须只保留一个 `ScheduleThoughtPreviewCard`；白卡内不显示“想法模板”标题行，预览卡内不重复对象标题，只显示当前对象 content 的一行正文预览；视觉表面复用想法首页普通 `ThoughtCard` 的白卡、rim light、顶亮底暗边和 L1 阴影；点击进入当前对象 BioDetail 模板并写回 plans；禁止在详情卡内再放“思考与规划/统一规划空间”入口 | ← 想法模板区域空、三类详情不一致/标题重复/边界弱 |
