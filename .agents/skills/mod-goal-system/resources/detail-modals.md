# 目标 / 项目详情

## 详情页 UI 收口

- 长期目标 / 项目 / 行动详情主体必须包在同一张白卡。
- `PageSheetHeader` 只负责关闭、上下文胶囊和更多操作。
- 顶部上下文胶囊复用 `ScheduleDetailContextBadge`，只显示“灵魂色 · 类型”和下拉箭头。
- 胶囊高度约 28px，文字走紧凑正文级 `13 / 500 / letterSpacing 0`。
- 主体白卡统一走 `ScheduleCenteredDetailCard`。
- `PageSheetHeader` 作为 `headerOverlay` 悬浮覆盖，不参与正文布局；三类详情左侧统一显示 `closeIcon="chevron-back"` 返回按钮；中间胶囊必须由 Header 的绝对居中层保持视觉居中，不受左右按钮宽度影响。
- Modal 根节点统一用 `ScheduleHorizontalDetailModal`，负责根 Modal、横向进退动画和右滑返回：进入从右向左滑入，退出向右滑出；只在明显向右横向滑动时接管，纵向滚动不能被抢。
- 三类详情根 Modal 不做渐入渐出或下滑转场，统一使用 `animationType="none"`；点击进入下一层详情 / 想法模板 / 行动创建时必须调用 `requestClose(afterClose)`，等当前页向右退出完成后再打开下一页，禁止 `setTimeout` 拼接。
- 白卡必须像实体详情页主卡一样由内容自然撑高：短内容在整屏中动态居中，长内容自然变长并由外层页面 ScrollView 滚动承载。
- 禁止 `onContentSizeChange` 测量后反写 `height/maxHeight/top`，也禁止让白卡内部 ScrollView 截断内容。
- 白卡主标题必须居中；长期目标 / 项目 / 行动详情都遵守同一标题位置合同。
- 目标 / 项目白卡顶部的想法入口统一渲染唯一一个 `ScheduleThoughtPreviewCard`：不显示“想法模板”标题行，卡片内部不重复目标 / 项目标题，只显示当前对象 `content` 的一行正文预览；视觉表面必须复用想法首页普通 `ThoughtCard` 的白卡、rim light、顶亮底暗边和 L1 阴影；点击卡片进入当前对象的 BioDetail 模板，保存后写回 `plans` 并同步 @mention。
- 行动详情不进入想法模板，也不渲染 `ScheduleThoughtPreviewCard`；只在标题下方显示一行普通正文文本，空内容显示“暂无正文”。
- 详情白卡内禁止再出现“思考与规划”“进入统一规划空间”等规划白板入口；规划空间入口只保留在全景规划路径。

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
  stage breadcrumb / ContextPicker
  ScheduleThoughtPreviewCard(content = project.content, onPress -> BioDetail project template)
  progress
  active actions
  + 添加行动
  completed actions collapsible
  danger zone
```

### 操作

- 项目详情不渲染“思考与规划/统一规划空间”入口；只通过想法正文框进入当前项目 BioDetail 模板。
- 关联所属阶段使用 `ContextPicker`，重新分配阶段或游离项目。
- 行动行打开 `ActionDetailModal`。
- 进度条基于已完成行动数 / 总行动数。

## ActionDetailModal

```text
PageSheetHeader
  center = ScheduleDetailContextBadge(typeLabel="行动")
  closeIcon = "chevron-back"

ScheduleCenteredDetailCard
  centered title
  project breadcrumb / ContextPicker
  plain action content text (one line, no BioDetail navigation)
  schedule attributes
  linked entities
```

- 行动详情只展示普通正文文本；不允许从这里跳当前行动 BioDetail 模板。
- 行动详情不展示次数、累计投入、连续天数等历史统计；这些属于回望/复盘语义。

## ContextPicker

`ContextPicker` 是行动归属、项目归属、关联行动、关联实体的公共选择器：

- 使用受控高度浅色 `BottomSheet`。
- 使用系统卡片/行样式。
- 禁止退回全屏深色 Modal、黑色页面背景或大块深色列表卡。

## 平台宿主差异

- `PlanPanoramaScreen` 的 `LayoutAnimation` 只能走 `enableLayoutAnimationExperimental()`。
- `PlanDetailModal.styles` 的 monospace 回退只能读共享 capability。
- 禁止在页面或样式文件直接写 `Platform.OS`。
