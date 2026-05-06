# 删除、回收站与硬孤儿

## 四阶生存状态

| 状态 | 定义 | 代码体现 |
|---|---|---|
| 活跃 | 正常显示 | 无软删标记 |
| 未分类观察期 | 顶层未分类实体等待归类 | `category_id='cat_warehouse_uncategorized'` + `uncategorized_since` |
| 回收站 | 30 天保护 | `deleted_at = Date.now()` |
| 湮灭 | 物理删除 | `DELETE` + 级联清理 |

## 规划树删除

`plans` 是树，不是假定三层。历史数据可能存在更深层级。

- 软删：`softDeletePlanTree(db, rootId)`
- 恢复：`restorePlanTree(db, rootId)`
- 硬删：`hardDeletePlanTree(db, rootId)`

硬删必须清理：

- `habit_logs`
- `plan_logs`
- `focus_sessions`
- `habit_items`
- `goal_milestones`
- `item_logs`
- `planning_board_items`
- `stages`
- 阶段 `board_groups`
- raw id / `plan_${id}` / stage id 形式的 `links`

修改规划删除链路后必须跑 `npm run audit:db-integrity`。

## 数据库生存合同

- 运行时代码禁止删除 SQLite 数据库文件，禁止调用 `deleteDatabase*`。
- 启动迁移禁止每次启动清理用户数据；历史清理型迁移必须走 `runOnceMigration(db,key,operation)`。
- `DROP TABLE` 只允许用于白名单表结构重建；新增前必须全局查引用并补审计。
- 全表清空只允许在用户主动导入备份的恢复流程里，且必须先校验 payload，再在事务内清理。
- `runCoreMigrations.js` 只做编排；新增迁移放入对应职责文件。

## 硬孤儿

硬孤儿指子表或关系表引用的父数据已经物理不存在。软删数据仍在库内，不算硬孤儿。

## 仓库分类删除

- 仓库分类标题本身没有回收站；删除标题时可以物理删除 `categories` 标题树。
- 标题树下的 `items` 属于核心用户数据，必须软删：设置 `deleted_at` 进入回收站，禁止调用 `hardDeleteItemTree`。
- 因为分类标题会物理删除，直接归属该标题树的根实体必须先改挂 `cat_warehouse_uncategorized`，再软删；否则回收站恢复时会指向不存在的分类，并触发 `items.category_id` 硬孤儿。
- Stack / 子实体跟随根实体设置 `deleted_at`，子实体保持 `parent_id` 关系，`category_id` 保持 `NULL`。

必须由 `npm run audit:db-orphans` 覆盖的关系包括：

- `links.source_id / target_id`
- `categories.parent_id`
- `thought_logs.thought_id`
- `moment_meta.thought_id / action_id`
- `habit_logs.plan_id`
- `plan_logs.plan_id`
- `focus_sessions.plan_id`（可为 `NULL` 表示纯专注；非空必须指向合法行动）
- `goal_milestones.plan_id`
- `stages.plan_id`
- `habit_items.habit_id / item_id`
- `item_logs.item_id / related_id / habit_id`
- `planning_board_items.board_id / plan_id`
- `thoughts.board_group_id`
- `board_thought_items.board_id / thought_id / board_group_id`
- `board_groups.board_id / category_id / stage_id`
- `board_notes.board_id`
- `items.category_id / parent_id`
- `thoughts.parent_id`
- `plans.parent_id / stage_id / root_thought_id / root_item_id`

新增任何引用字段或投影表时，必须同步：

- `scripts/check_database_orphan_contract.js`
- `docs/contracts/database_contract.md`
- 需要真实文件验证时跑 `npm run audit:db-file -- --db <path>` 或 `--backup <path>`
