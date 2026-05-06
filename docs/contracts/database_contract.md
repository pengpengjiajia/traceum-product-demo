# 有迹 App — 数据库长期安全合同

> 最后更新：2026-04-28
> 目标：把数据库从“当前可用”提升为“多年数据可托付”。  
> 适用范围：`src/shared/database/**`、备份恢复、迁移、回收站、图谱链接、白板投影、规划投影。

---

## 1. 长期安全定义

数据库长期安全不是“能启动一次”，而是同时满足：

1. **不丢数据**：初始化、迁移、导入恢复失败时不得清空用户数据。
2. **不静默写错**：状态值、父子关系、归属字段必须对齐命名词典。
3. **不产生硬孤儿**：子表和关系表不得指向已物理消失的父数据。
4. **软删可恢复**：核心表进入回收站后，恢复能带回同一棵数据树。
5. **硬删无残留**：物理删除必须清理日志、投影、链接等依赖。
6. **备份可验证**：导出恢复后必须重新通过结构和关系完整性审计。
7. **新增表有门禁**：新增持久表必须同步 DDL、backup、restore、delete、audit、skill。

---

## 2. 表分层

### 2.1 主实体表

| 表 | 数据类型 | 软删字段 | 归属字段 | 说明 |
|----|----------|----------|----------|------|
| `thoughts` | 想法 / 堆 / 白板 / 此刻 | `deleted_at` | `parent_id` | `parent_id` 可指向 `thoughts` 或 `categories`，白板私有想法指向白板 id |
| `items` | 实体 / 子实体 | `deleted_at` | `category_id`, `parent_id` | 顶层实体归属分类，子实体归属父实体 |
| `plans` | 愿景 / 项目 / 行动 | `deleted_at` | `parent_id`, `stage_id` | 规划树允许历史深层级，删除恢复必须递归 |
| `categories` | 仓库/想法分类 | 无 | `parent_id`, `domain` | 系统分类不得误删，删除语义按 `domain` 分叉 |

### 2.2 依赖表

| 表 | 父数据 | 删除要求 |
|----|--------|----------|
| `thought_logs` | `thoughts.id` | 想法硬删时清理 |
| `moment_meta` | `thoughts.id`, `plans.id` | 此刻硬删时清理；`action_id` 不得指向不存在的行动 |
| `habit_logs` | `plans.id` | 规划硬删时清理 |
| `plan_logs` | `plans.id` | 规划硬删时清理 |
| `item_logs` | `items.id`, 可选 `plans.id` | 实体/行动硬删时清理对应引用 |
| `focus_sessions` | 可选 `plans.id` | 行动硬删时清理关联专注；`plan_id = NULL` 表示纯专注，不属于孤儿 |
| `habit_items` | `plans.id`, `items.id` | 行动或实体硬删时清理 |
| `goal_milestones` | `plans.id` | 项目硬删时清理 |
| `stages` | `plans.id` | 愿景硬删时清理 |
| `board_groups` | `thoughts.id` / `categories.id` / `stages.id` | 白板、分类、阶段硬删时清理或解除引用 |
| `board_notes` | `thoughts.id` | 白板硬删时清理 |
| `planning_board_items` | `thoughts.id`, `plans.id` | 规划白板或规划硬删时清理 |
| `board_thought_items` | `thoughts.id`, `thoughts.id` | 白板或源想法硬删时清理 |
| `links` | 多态主数据 | 任一端硬删时清理 |

### 2.3 配置和系统表

| 表 | 类型 | 备份 | 说明 |
|----|------|------|------|
| `color_labels` | 用户配置 | 是 | 自定义标签色板 |
| `field_templates` | 用户/系统模板 | 是 | 字段模板 |
| `detail_templates` | 用户/系统模板 | 是 | 详情模板 |
| `migration_meta` | 系统表 | 否 | 记录 run-once 迁移 |
| `links_new` | 临时迁移表 | 否 | 只允许在链接表重建迁移中短暂存在 |

---

## 3. 关系和孤儿定义

### 3.1 硬孤儿

硬孤儿指某条记录引用的父数据已经**物理不存在**。例如：

- `habit_logs.plan_id` 找不到 `plans.id`
- `board_thought_items.thought_id` 找不到 `thoughts.id`
- `links.source_id` / `links.target_id` 找不到任何合法节点
- `categories.parent_id` 找不到父分类
- `thoughts.board_group_id` 找不到白板分组

硬孤儿必须被 `npm run audit:db-orphans` 阻断。

例外：`focus_sessions.plan_id = NULL` 是合法纯专注记录，不视为孤儿；非空 `plan_id` 仍必须指向存在的 `plans.id`。

### 3.2 软删引用

软删数据仍在数据库中，属于可恢复状态。为了保留回收站恢复能力，软删期间允许部分依赖行继续存在，但普通查询必须通过 `deleted_at IS NULL` 隐藏这些数据。

硬删发生后，所有依赖行必须被清理。

### 3.3 图谱节点 id 规则

`links` 是多态关系表，合法节点包括：

- `thoughts.id`
- `items.id`
- `plans.id`
- `plan_${plans.id}`（白板规划卡片）
- `stages.id`
- `group_${board_groups.id}`（白板分组节点）
- `categories.id`

`link_origin` 只允许：

```text
mention / manual / plant / whiteboard / upgrade / system / auto_goal_project / unknown
```

`links` 的唯一约束必须包含类型边界：

```text
UNIQUE(source_id, source_type, target_id, target_type, link_origin)
```

读写删除同一条关系时必须尽量同时限定 id、type、origin。普通白板连线只读取/删除/更新 `link_origin='whiteboard'` 且两端都属于当前白板节点集合；规划白板读取额外允许系统生成的 `auto_goal_project` 目标→项目线；行动关联想法只读取 `link_origin='system'`；行动↔实体不走 `links`，只走 `habit_items`。

---

## 4. 备份恢复合同

### 4.1 持久表覆盖

所有 `PERSISTED_DATABASE_TABLES` 都必须出现在 `BACKUP_TABLES`，除非被明确列入 `NON_BACKUP_DATABASE_TABLES`。

当前持久表数量：21。当前系统非备份表数量：2。

### 4.2 恢复安全

恢复流程必须满足：

1. 先解析 JSON。
2. 再验证 payload 是可识别备份。
3. 再进入 transaction。
4. 在 transaction 内按 `BACKUP_CLEAR_ORDER` 清表。
5. 按 `BACKUP_TABLES` 重放数据。
6. 恢复后通过迁移兼容和孤儿审计。

禁止在 payload 校验前清表。
导入前必须先校验备份内部引用关系；存在硬孤儿的备份不得进入清表事务。
旧备份缺少统一规划白板或日记本分类时，恢复兼容层必须先补齐系统行，再进行引用校验。
旧备份里的 `thoughts.type='pile' AND status='__diary_pile__'` 必须在恢复兼容层折叠为 `cat_thought_diary` 分类；缺失父级的旧想法必须先归入 `cat_thought_uncategorized`，不得带硬孤儿进入事务。

---

## 5. 迁移合同

迁移分三类：

| 类型 | 规则 |
|------|------|
| 兼容列补齐 | 使用 `addColumnIfNotExists`，必须可重复执行 |
| 结构重建 | 必须有白名单和审计，禁止随意 `DROP TABLE` |
| 历史清洗 | 必须走 `runOnceMigration`，由 `migration_meta` 记录 |

长期目标：

- `runCoreMigrations.js` 只做编排。
- 兼容列、历史清洗、种子、规划兼容、想法分类兼容分文件维护。

当前迁移分层：

| 文件 | 职责 |
|------|------|
| `compatibilityColumns.js` | 旧库缺列补齐，只允许 `addColumnIfNotExists` |
| `legacyDataMigrations.js` | 历史脏数据清洗、旧表兼容、链接表兼容重建 |
| `seedDataMigrations.js` | 系统分类、日记本分类、默认模板等种子数据 |
| `planningRuntimeMigrations.js` | 阶段补齐、规划链接类型迁移、规划投影迁移 |
| `runCoreMigrations.js` | 只编排上述迁移，禁止继续堆业务 SQL |

---

## 6. 审计门

数据库长期安全的最低门禁：

```bash
npm run audit:backup
npm run audit:backup-roundtrip
npm run audit:core-migrations
npm run audit:db-types
npm run audit:db-survival
npm run audit:db-integrity
npm run audit:db-orphans
npm run audit:runtime-schema
npm run audit:migration-roundtrip
npm run audit:planning-lifecycle
npm run audit:whiteboard-data
npm run audit:uncategorized-item-lifecycle
npm run audit:uncategorized-restore
```

真实数据/备份文件专项审计：

```bash
npm run audit:db-file -- --db <path/to/item_tracker.db>
npm run audit:db-file -- --backup <path/to/backup_item_tracker_*.json>
npm run audit:db-file -- --latest-sim-db
npm run audit:db-file -- --latest-sim-backup
```

`audit:db-orphans` 必须进入：

- `health:all`
- `health:android`
- `health:ios-release`

---

## 7. 本轮执行路线

### 第一批：看见风险

- 新增本合同。
- 新增 `audit:db-orphans`。
- 接入总健康门。
- 同步 `sys-naming-and-data` 和 `sys-data-lifecycle`。

### 第二批：恢复后校验

- 强化 backup round-trip，导入清表前校验备份内部硬孤儿。
- 为旧备份 fixture 补充图谱/白板/规划投影断言。

### 第三批：迁移层拆分

- 拆分 `runCoreMigrations.js`。
- 保持现有迁移语义不变。
- 用 runtime fixture 验证旧库升级。

### 第四批：删除/恢复统一出口

- 对 `thoughts`、`items`、`plans` 的软删、恢复、硬删合同补齐审计。
- 避免新增表后遗漏级联清理。
- 想法、实体、规划的硬删必须清理 raw id、`entity_${id}`、`plan_${id}`、`group_${id}` 等图谱节点。

完成第四批后，数据库状态才能从“当前稳”升级为“长期安全”。
