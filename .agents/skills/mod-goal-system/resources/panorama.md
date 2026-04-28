# 规划全景与统一白板

## 架构哲学

```text
列表（Plans / Stages）= Source of Truth
白板（planning_board_items / links）= Visualization Layer
```

- 所有目标 / 阶段 / 项目 / 行动的增删改查在列表层完成。
- 白板是列表数据的空间化投影。
- 白板删除卡片只删除投影记录，不影响 Plans 表。
- 列表新增 Project 后，下次进入统一规划空间自动出现并连线。
- 当前活跃产品面是列表 + 统一规划白板；`GanttChart` 若仍在代码中存在，只视为非活跃旧实现，不是当前入口合同。

## 列表视图

```text
GoalCard
  StageFrame
    ProjectCard
      progress
      actions as readonly dot rows
```

### 决策

- Stage 是时间框容器：描边圆角框，不可折叠，不可点击。
- Project 是执行层卡片：右侧显示进度，下方内嵌行动列表。
- Action 是只读内嵌：细圆点 + 文字，点击项目卡进入项目详情。
- 禁止出现 `项目:`、`阶段01:`、`行动:` 等前缀。
- 顶部只保留地图 / 新增目标，使用 `ToolbarIconButton`，禁止包底色圆片或毛玻璃。
- 全景页头部必须有规模摘要，不能退回只有标题和按钮。
- 未分阶段项目必须单独分区。

## 非活跃甘特实现

- `PlanPanoramaScreen` / `PlanPanoramaHeader` 不暴露甘特视图切换。
- 后续未重新做产品决策前，不能把 `GanttChart` 当作规划全景的活跃合同或必测入口。
- 若未来恢复甘特，必须先更新本合同、补齐入口、交互与审计覆盖。

## 统一规划白板

- `PlanPanoramaScreen` 顶部地图按钮进入统一画布。
- 目标 / 项目 / 行动详情白卡内不提供统一画布入口；详情里的想法正文框只打开当前对象 BioDetail 模板。
- 单目标深度白板已废弃，不再是活跃产品路径。
- 统一规划白板解决跨目标、跨阶段的空间化规划。
- TidalFlow 解决今日执行，不承担跨目标规划全景。

## 自动连线

- 每次进入统一规划空间必须 upsert `link_origin='auto_goal_project'`。
- 自动线幂等生成。
- 自动线细灰：`strokeWidth=1.5, rgba(180,180,190,0.45)`。
- 手动线：`strokeWidth=2, soulColor`。
- 编辑模式不可删除自动线。
