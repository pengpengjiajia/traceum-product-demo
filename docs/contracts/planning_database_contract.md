# 规划域数据库契约

更新时间：2026-04-17

## 1. 真相源与投影层

- 真相源：
  - `plans`：目标 / 项目 / 行动
  - `stages`：目标下的阶段
  - `goal_milestones`：项目级关键里程碑
  - `links`：规划自动连线与手工连线
  - `habit_logs` / `plan_logs` / `focus_sessions`：执行与日志层
- 投影层：
  - 统一规划空间使用 `planning_board_items` 存储投影坐标
  - `plans.board_x / plans.board_y` 仅保留为历史迁移影子字段，不再作为活跃规划投影写入入口
  - 活跃访问必须通过 `planningProjection*` 模块，不允许 UI 直接散写规划投影

## 2. 活跃规划投影边界

- 读取：
  - `planningProjectionRead.ts`
- 布局：
  - `planningProjectionLayout.js`
- 连线：
  - `planningProjectionLinks.ts`
- 位置写入：
  - `planningProjectionMutations.js`

这意味着：

- `WhiteboardScreen` / `useWhiteboardData` / `useWhiteboardDragHandlers`
  不应再直接实现规划投影 SQL 细节。
- 后续如果扩展多规划空间，只允许继续演进 `planning_board_items.board_id` 这一层，不允许回退到 `plans.board_x / board_y`。

## 3. legacy board_id 的当前职责

- `plans.board_id` 不再代表活跃单目标白板产品能力。
- 当前只保留一个兼容用途：
  - 旧目标白板入口通过 `legacyPlanningCompat.ts` 反查 `goalId`
  - 然后统一重定向到 `boardType='panorama'`

结论：

- `board_id` 是兼容字段，不是新的规划模型字段。
- 后续若清理历史入口，可以继续收缩它的使用范围。

## 4. 删除语义

- `deletePlan`：通用软删除，进入回收站
- `deleteProject`：已对齐为软删除，进入回收站
- 硬删除只在两处发生：
  - `recycleBin.js` 的永久删除
  - `core.js` 的 30 天过期自动清理

硬删除时，规划域必须同时清理：

- `habit_logs`
- `plan_logs`
- `focus_sessions`
- `habit_items`
- `goal_milestones`
- `stages`
- `item_logs`
- `planning_board_items`
- `links`
- 子 plans

## 5. 导出恢复要求

规划域备份覆盖当前必须包含：

- `plans`
- `stages`
- `goal_milestones`
- `links`
- `habit_logs`
- `plan_logs`
- `focus_sessions`
- `habit_items`
- `board_groups`
- `board_notes`
- `planning_board_items`

审计脚本：

- `npm run audit:backup`
- `npm run audit:backup-roundtrip`
- `npm run audit:core-migrations`
- `npm run audit:legacy-planning`
- `npm run audit:planning-lifecycle`
- `npm run audit:planning-open`
- `npm run audit:planning-surface`
- `npm run audit:restore-open`
- `npm run audit:runtime-schema`
- `npm run audit:migration-roundtrip`

## 6. SQLite Runtime Fixture 契约

静态审计还不够，规划域现在额外要求两条 SQLite runtime 证据链：

- `audit:runtime-schema`
  - 使用 `fixtures/db/legacy_missing_runtime_columns.sql`
  - 使用 `fixtures/db/legacy_planning_projection.sql`
  - 验证旧表在当前 DDL + 迁移守卫下，关键兼容列能真实补齐
  - 验证旧规划数据能真实生成默认阶段、更新 `plan` 链接类型、补出 `planning_board_items`
- `audit:migration-roundtrip`
  - 使用 `fixtures/db/legacy_backup_source.sql`
  - 验证旧备份数据 round-trip 到当前库后，`plans.date` 兼容列、`plans.images`、规划投影和核心层级关系不会丢失

这些 fixture 是当前数据库健康的最小旧库样本，不允许随意删除；后续若新增兼容迁移，必须补充对应 fixture 或扩展现有 fixture 断言。
