---
name: mod-goal-system
description: 涉及目标/阶段/项目层级或规划全景修改时必须参照
---

# 目标层级系统

> 定位：Vision → Stage → Project → Action 四级层级，回答“我正在朝哪里走”。
> 哲学锚点：四层目标模型不是自上而下的规划，是从想法（土壤）自下而上生长的树。

## Owner 范围

| 能力 | 主文件 |
|---|---|
| 长期目标详情 | `src/features/Schedule/components/VisionDetailModal.js` |
| 项目详情 | `src/features/Schedule/components/PlanDetailModal.js`, `src/features/Schedule/components/ProjectDetailModal.js` |
| 详情统一壳层 | `src/features/Schedule/components/ScheduleHorizontalDetailModal.js`, `src/features/Schedule/components/ScheduleDetailContextBadge.js`, `src/features/Schedule/components/ScheduleCenteredDetailCard.js`, `src/features/Schedule/components/ScheduleThoughtPreviewCard.js` |
| 规划全景 | `src/features/Schedule/screens/PlanPanoramaScreen.js`, `src/features/Schedule/components/panorama/*` |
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
```

## P0 / P1 铁律

| 等级 | 铁律 | 约束 |
|---|---|---|
| 🔴 P0 | 列表是真相源，白板是投影 | Plans / Stages 是唯一真相；白板删除卡片只删 `planning_board_items` 投影 |
| 🔴 P0 | 空 Stage 不上规划白板 | 统一规划白板只为包含项目的 Stage 生成 `board_groups`；运行时默认补出的空阶段、已无项目阶段、非当前目标阶段必须清理投影，不占画布 |
| 🔴 P0 | 阶段组硬删无孤儿 | 目标/项目/行动树硬删时，阶段派生的 `board_groups` 必须先清空 `thoughts.board_group_id` 与 `board_thought_items.board_group_id`，并清理 `group_${id}` 链接，再删除 group |
| 🔴 P0 | Action 不独立上白板 | 全景白板中 Action 不作为独立卡片节点，只内嵌在 Project 卡片 |
| 🔴 P0 | Goal→Project 自动归属连线 | 进入统一规划空间必须 upsert `link_origin='auto_goal_project'` 连线；细灰线，编辑模式不可删 |
| 🔴 P0 | 当前全景无甘特入口 | `PlanPanoramaScreen` / Header 只暴露列表、范围切换、地图、新增目标；范围切换只改变“当前 / 全部”数据范围，不是甘特入口；`GanttChart` 若保留仅是非活跃旧组件，不能作为当前合同 |
| 🔴 P0 | 全景 Stage 禁止成行 | 列表中 Stage 是描边框容器 |
| 🔴 P0 | Action 内嵌 Project 卡片 | 列表视图 Action 是 ProjectCard 内只读 dot + 文本，禁止独立行 |
| 🔴 P0 | 详情页结构骨架统一 | 顶部胶囊 `ScheduleDetailContextBadge`，主体白卡 `ScheduleCenteredDetailCard`，章节与入口走共享组件 |
| 🟡 P1 | 一卡到底 | 目标 / 项目 / 行动详情主体都在同一张白卡，内容不能散落卡外 |
| 🟡 P1 | 横向进退 + 右滑返回 | 长期目标 / 项目 / 行动详情统一用 `ScheduleHorizontalDetailModal`：进入从右向左滑入，退出向右滑出；详情根 Modal 使用 `animationType="none"`，不做 fade/slide 转场；Header 左侧必须显示返回按钮 `closeIcon="chevron-back"`，中间胶囊由 `PageSheetHeader` 绝对居中层保证居中 |
| 🟡 P1 | 详情白卡自然高度 | Header 悬浮覆盖；白卡高度由内容自然撑开，短内容在整屏中动态居中，长内容由外层 ScrollView 承载页面滚动；禁止测量内容后写死 height/maxHeight/top，也禁止内部 ScrollView 截断白卡 |
| 🟡 P1 | 详情主标题居中 | 长期目标 / 项目 / 行动详情白卡内的主标题必须水平居中；禁止目标标题左贴卡片内容区 |
| 🟡 P1 | 正文入口分层 | 长期目标 / 项目详情保留唯一一个 `ScheduleThoughtPreviewCard` 作为 BioDetail 想法入口；行动详情不进入想法模板，只在白卡内显示一行普通正文文本；白卡内不显示“想法模板”标题行，不重复对象标题；禁止在详情卡内再放“思考与规划/统一规划空间”入口 |
| 🟡 P1 | 灵魂色传递 | 目标色向下继承到阶段 / 项目 / 行动 |
| 🟡 P1 | 自动线视觉区分 | auto 线细灰，手动线 soulColor |
| 🟡 P1 | 未分阶段项目显式分区 | loose projects 单独区块呈现 |

## 必跑门禁

| 改动 | 命令 |
|---|---|
| 规划全景 / 白板入口 / 全景列表 | `npm run audit:planning-surface && npm run audit:planning-open` |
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
- [ ] 目标 / 项目想法正文框是否无标题行、无重复标题且可跳转 BioDetail 并写回 plans；行动详情是否只显示普通正文文本且不跳 BioDetail？
- [ ] 弹窗间跳转是否通过 `requestClose(afterClose)` 串联，且没有 100ms 延迟拼接？
- [ ] 三类详情是否统一右进左入、向右退出、右滑返回、无 fade/slide 根转场且左上有返回按钮？
- [ ] 进入统一规划空间是否同步 `auto_goal_project` 连线？
- [ ] 白板删除卡片是否只删投影？
- [ ] 右上角范围切换是否只是当前 / 全部数据范围，且没有恢复常驻规模摘要？
- [ ] 是否没有重新暴露甘特 / 视图切换入口？
- [ ] Action 是否没有作为独立白板卡片？
