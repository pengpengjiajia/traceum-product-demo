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
- 白卡主标题必须居中；长期目标 / 项目 / 行动详情都遵守同一标题位置合同。
- 白卡内部间距必须读取 `src/features/Schedule/components/scheduleDetailSpacing.js` 的 `SCHEDULE_DETAIL_CARD_SPACING`。当前合同：`contentTop=30`, `contentX=16`, `contentBottom=18`；行动 / 项目 / 长期目标禁止各自写 `paddingTop: 0/16/20/22` 这类散值。
- 白卡内部字体必须读取 `src/features/Schedule/components/scheduleDetailTypography.js` 的 `SCHEDULE_DETAIL_TEXT`。当前合同：主标题 `20/28/600/-0.3`，章节标题 `17/24/600/-0.2`，正文/属性行 `15/22/500`，说明/上下文 `13/18/500`，微文案 `11/16/500`；禁止三类详情各自硬编码 `18/22/24` 等散字号造成视觉分裂。
- 目标 / 项目白卡顶部的想法入口统一渲染唯一一个 `ScheduleThoughtPreviewCard`：不显示“想法模板”标题行，卡片内部不重复目标 / 项目标题，只显示当前对象 `content` 的一行正文预览；视觉表面必须复用想法首页普通 `ThoughtCard` 的白卡、rim light、顶亮底暗边和 L1 阴影；点击卡片进入当前对象的 BioDetail 模板，保存后写回 `plans` 并同步 @mention。
- 行动详情不渲染 `ScheduleThoughtPreviewCard`；只在标题下方显示一行轻量备注入口，空内容显示“添加备注”，点击从当前 native stack 详情页进入当前行动 BioDetail 模板。
- Goal / Project / Action / Stage 复用 BioDetail 时，`bioItem.id` 必须是真实业务 id，`bioItem.type` 必须分别是 `goal/project/habit/stage`，`onSave` 必须更新对应 `plans/stages` 后 `return id`。禁止传 legacy `type: "bio"` 或 `stage_${id}` 这类假 id，避免 BioDetail 把规划对象误当 thought 记录自动保存。
- 详情白卡内禁止再出现“思考与规划”“进入统一规划空间”等规划白板入口；规划空间入口只保留在全景规划路径。
- 色标选择统一走共享 `ColorLabelPicker` + `BottomSheet` 边界；`+ 添加/添加标签` 展开时必须 selected，同时当前灵魂色/用户标签退回 inactive，禁止同组双选；选择胶囊后只保存并停留，点击顶部遮罩/空白区域才退出；首行和左右两侧都必须预留 selected 胶囊阴影 guard，避免 sheet 边界出现裁切直线。

## 三类详情卡统一视觉合同

长期目标 / 项目 / 行动详情必须像同一个组件的三种内容态，而不是三张各自设计的页面。

- 外层：统一 `ScheduleCenteredDetailCard`，短内容按可用视口动态居中，长内容自然滚动；不允许测量内容高度后写死位置。
- 白卡：统一一张白色主体卡，`borderRadius=20`，只允许轻 rim light / L1 阴影；内容不能散落卡外。
- 内距：统一 `SCHEDULE_DETAIL_CARD_SPACING`；顶部标题区、正文入口、分割线、属性区不得在三类详情里各写散值。
- 字体：统一 `SCHEDULE_DETAIL_TEXT`；主标题 `title` 居中，归属行 / 备注 / 日期 / 属性值使用正文级，不允许把归属行放大成标题级。
- 顶部胶囊：统一 `ScheduleDetailContextBadge`，只显示“灵魂色 · 类型”和下拉箭头，不显示类型图标；高度约 28px，作为 `PageSheetHeader` 中心控件绝对居中。
- 标题区顺序：主标题 → 归属 breadcrumb / ContextPicker → 正文入口；目标 / 项目 / 行动必须保持同一节奏。
- 正文入口：目标 / 项目用 `ScheduleThoughtPreviewCard`，行动用一行备注入口；都只显示正文预览，不显示“想法模板”标签，不重复对象标题。
- 日期：只显示业务日期或日期区间；起止日期相同只显示一个日期，禁止追加“当天/今天”等相对说明。

## VisionDetailModal

```text
PageSheetHeader
  center = ScheduleDetailContextBadge(typeLabel="长期目标")
  closeIcon = "chevron-back"

ScheduleCenteredDetailCard
  centered title
  ScheduleThoughtPreviewCard(content = goal.content, onPress -> BioDetail goal template)
  stages
    stage title
    projects
    + 添加项目
  + 添加阶段
  danger zone
```

### 操作

- 标题 inline 编辑。
- 灵魂色胶囊打开 `ColorLabelPicker`。
- 添加阶段：Alert 输入阶段名。
- 阶段行长按或左滑：重命名 / 删除。
- 项目行：打开项目详情。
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
  ScheduleThoughtPreviewCard(content = project.content, onPress -> BioDetail project template)
  progress
  active actions
  + 添加行动
  completed actions collapsible
  danger zone
```

### 操作

- 项目详情不渲染“思考与规划/统一规划空间”入口；只通过想法正文框进入当前项目 BioDetail 模板。
- 项目归属只能是一个长期目标或无关联：`ContextPicker targetType="project"` 必须显示“选择关联长期目标”，只渲染/接受 `type='vision'`；阶段不得作为项目归属选择项，选择长期目标时同步清空 `stage_id`。
- 行动行通过 `navigation.push("SchedulePlanDetail", { detailType: "habit" })` 打开原生行动详情。
- 进度条基于已完成行动数 / 总行动数。

## ActionDetailModal

```text
PageSheetHeader
  center = ScheduleDetailContextBadge(typeLabel="行动")
  closeIcon = "chevron-back"

ScheduleCenteredDetailCard
  centered title
  project breadcrumb / ContextPicker
  one-line note preview (tap -> BioDetail action template)
  schedule attributes
  linked entities
```

- 行动详情只展示一行备注预览；空内容显示“添加备注”，点击从当前 native stack 详情页进入当前行动 BioDetail 模板并写回 `plans.content`。
- 行动归属只能是一个项目或无关联：`ContextPicker targetType="action"` 必须显示“选择关联项目”，只渲染/接受 `type='project'`；长期目标和阶段不得作为行动可选项。
- 行动详情不展示次数、累计投入、连续天数等历史统计；这些属于回望/复盘语义。

## ContextPicker

`ContextPicker` 是行动归属、项目归属、关联行动、关联实体的公共选择器：

- 使用受控高度浅色 `BottomSheet`。
- 使用系统卡片/行样式。
- `targetType="project"` 是长期目标-only 选择器：标题为“选择关联长期目标”，选择后覆盖项目唯一 `parent_id` 并清空 `stage_id`；允许 Inbox 清空归属，不允许阶段进入 `onSelect`。
- `targetType="action"` 是项目-only 选择器：标题为“选择关联项目”，选择后覆盖行动唯一 `parent_id`；允许 Inbox 清空归属，不允许目标/阶段进入 `onSelect`。
- 禁止退回全屏深色 Modal、黑色页面背景或大块深色列表卡。

## 平台宿主差异

- `PlanPanoramaScreen` 的 `LayoutAnimation` 只能走 `enableLayoutAnimationExperimental()`。
- `PlanDetailModal.styles` 的 monospace 回退只能读共享 capability。
- 禁止在页面或样式文件直接写 `Platform.OS`。
