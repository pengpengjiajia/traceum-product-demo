---
name: sys-naming-and-data
description: Traceum 命名词典 + 数据模型速查 — 写数据相关代码时必须自动对齐
depends: []
---

# 命名词典 + 数据模型

> 适用场景：**涉及数据库操作、新增字段/表、变量命名**。AI 必须自动加载此 Skill。
> 完整表结构见 `src/shared/database/schema/databaseDdl.js`；长期安全合同见 `docs/contracts/database_contract.md`。

## 核心概念 → 代码映射

| 产品概念 | 代码变量 | 数据库字段/表 | 组件 |
|---------|---------|-------------|------|
| 灵魂色 | `soulColor`, `getSoulAttribute()` | `plans.color_type` | `ColorLabelPicker` |
| 想法标签 | `thoughtTagLabel`, `getThoughtTagAttribute()` | `thoughts.tag_label` + `thoughts.color` | `BioDetail` + `ColorLabelPicker(mode='thoughtTag')` |
| 打卡 | `onCancelCheckIn()`, `isCheckedToday` | `habit_logs` | `TidalEnergyRow` |
| 情绪 | `mood`, `_lastMood` | `habit_logs.mood` (1-4) | 第一版隐藏入口；字段保留兼容旧数据 / 未来版本；`checkInHabit` 不传 mood 时必须保留旧值 |
| 建立规划 | `plantAs(type)` → `planningDraft` → `SchedulePlanDetail` 确认创建 | `plans.root_thought_id` + `links` (thought→plan, plant) | BioDetail + PlanPanorama |
| 想法堆 | `pile` | `thoughts` (type='pile') | `ThoughtPile` |
| 白板想法投影 | `boardThoughtItem`, `board_item_origin` | `board_thought_items` | `WhiteboardCard` |
| 想法分类胶囊 | `activeDrawerTab`, `selectionPath` | `categories` (`domain='thought'`) | `DraggablePillRow` |
| 此刻 | `moment` | `thoughts` (type='moment') + `moment_meta` | `MomentBubble` |
| 愿景 | `goal`, `vision` | `plans` (type='goal') | `VisionDetailModal` |
| 阶段 | `stage` | `stages` | — |
| 项目 | `project` | `plans` (type='project') | — |
| 行动 | `action`, `habit` | `plans` (type='habit') | `TidalEnergyRow` |
| 周日期条 | `WeekDateStrip` | `selectedDate` | `WeekDateStrip.js` |
| 回望时间线 | `reviewTimeline` / `focusReview` / `entityReview` | `focus_sessions` + `thoughts` + `moment_meta` + `item_logs` + `items` + `links` | `ReviewTimeline.js` / `FocusTrendChart.js` |
| 意识指针 | `NowPointer` | — (纯 UI) | `TidalFlowSection` |
| 图谱 | `Graph` | `links` | `GraphOverlay` |
| @提及 | `mention` | `links` (link_origin='mention') | `useMentionPicker` |

> 想法标签和规划灵魂色共用同一个 `ColorLabelPicker`、`SelectionPill` 和 `color_labels` 色标池；二者不是同一个业务字段。规划保存为 `plans.color_type`，想法保存为 `thoughts.tag_label + thoughts.color`，避免把想法标签误降级成单纯颜色。

## 状态值枚举

| 产品状态 | 数据库值 | 适用表 |
|---------|---------|-------|
| 心愿单 / 正在使用 / 蒙尘 / 告别 | `status` | `items` |
| seed / growing / blooming / withered | `status` | `thoughts` |
| todo / in_progress / done | `status` | `plans` |
| future / active / completed | `status` | `stages` |
| haze / crystal / star | `phase` | `plans` (goal) |
| daily / weekly / interval / none | `frequency_type` | `plans` (habit) |
| mention / manual / plant / whiteboard / upgrade / system / auto_goal_project / unknown | `link_origin` | `links` |

## 灵魂色 opacity 映射（情绪 × 颜色）

| 情绪 | mood 值 | opacity |
|------|---------|---------| 
| 🔥 超棒 | 4 | 1.00 |
| 😊 顺畅 | 3 | 0.75 |
| 😐 一般 | 2 | 0.50 |
| 😣 吃力 | 1 | 0.25 |
| 无数据 | NULL | 0.35 |

## 完整表结构速查

> DDL 已统一到 core.js 顶部 `execAsync` 块，每张表的全部列均在此声明。以下为精简速查。

### 实体系统

| 表 | 用途 | 列数 | 关键字段 |
|----|------|:----:|---------| 
| `categories` | 分类树 | 12 | parent_id, type, domain, board_id |
| `items` | 物品/实体 | 30 | category_id, status, detail_template_id, type, board_x/y, deleted_at |

### 想法系统

| 表 | 用途 | 列数 | 关键字段 |
|----|------|:----:|---------|
| `thoughts` | 想法/想法堆/白板/此刻 | 19 | tag_label, color, type, parent_id, board_x/y, board_group_id, deleted_at |
| `thought_logs` | 想法迭代归档 | 7 | thought_id, title |
| `moment_meta` | 此刻薄扩展 | 5 | thought_id→thoughts, action_id, mood |

### 关系图谱

| 表 | 用途 | 列数 | 关键字段 |
|----|------|:----:|---------|
| `links` | 通用多态关系 | 10 | source/target_id+type, link_origin, source/target_port, UNIQUE(source_id,source_type,target_id,target_type,link_origin) |

### 规划系统

| 表 | 用途 | 列数 | 关键字段 |
|----|------|:----:|---------|
| `plans` | 目标/项目/行动 | 33 | type, parent_id, stage_id, frequency_type, deleted_at |
| `stages` | 目标阶段 | 10 | plan_id→goal, status, images |
| `goal_milestones` | 关键行动 | 10 | plan_id→project, type(milestone/beacon) |
| `planning_board_items` | 规划投影表 | 6 | board_id, plan_id, x, y |

#### 规划父级约束

| 子类型 | 允许的直接归属 | 字段规则 |
|---|---|---|
| `project` | 一个 `type='goal'` 长期目标或空 | `plans.parent_id -> goal.id`；`stage_id` 只是目标内部阶段编排，不是项目父级 |
| `habit` / 行动 | 一个 `type='project'` 项目或空 | `plans.parent_id -> project.id`；禁止直接指向 goal / stage |

### 日志系统

| 表 | 用途 | 列数 | 关键字段 |
|----|------|:----:|---------|
| `habit_logs` | 打卡记录 | 7 | plan_id, date, value, mood, UNIQUE(plan_id,date) |
| `plan_logs` | 计划日志 | 7 | plan_id, log_type(manual/system) |
| `item_logs` | 实体日志 | 12 | item_id, action_type, habit_id |
| `focus_sessions` | 专注计时 | 8 | plan_id 可空（纯专注）, duration, mode |

### 关联表 + 白板 + 配置

| 表 | 用途 | 列数 | 关键字段 |
|----|------|:----:|---------|
| `habit_items` | 行动↔实体关联 | 5 | habit_id, item_id, unit, UNIQUE |
| `board_groups` | 白板分组框 | 10 | board_id, category_id, stage_id |
| `board_notes` | 白板便签 | 7 | board_id, color |
| `board_thought_items` | 想法白板导入投影 | 7 | board_id, thought_id, x/y, board_group_id |
| `color_labels` | 自定义颜色标签 | 5 | key, color, label |
| `field_templates` | 字段模板（种子） | 4 | — |
| `detail_templates` | 详情模板（种子） | 5 | — |
| `migration_meta` | 系统迁移记录 | 2 | 非用户数据；记录 run-once 迁移 key |

### DEPRECATED

| 表 | 状态 | 说明 |
|----|------|------|
| `diaries` | 已移除运行时依赖 | 历史数据在 migration / backup import 时折叠进 `thoughts` |
| `diary_mentions` | 已移除运行时依赖 | 历史数据在 backup import 时折叠进 `links` |
| ~~`nodes`~~ | **已删除** | DDL 已移除，零业务写入 |
| ~~`plan_resources`~~ | **已删除** | DDL 已移除，零业务写入 |

## 🔴 两套关系系统：links vs habit_items

> **这是有意的设计决策，不是技术债。**

### 为什么不统一？

`habit_items` 独立于 `links` 表，原因是：

1. **强类型 `unit` 字段**：行动关联实体时需要设置量化单位（如「跑步 → 跑鞋, unit=公里」）。links 表的 `label` 字段语义不同（label 是连线标注文字）。
2. **UNIQUE(habit_id, item_id) 约束**：habit_items 保证一个行动对一个实体只有一条关联。links 的 UNIQUE 是五元组 `(source_id, source_type, target_id, target_type, link_origin)`，语义更宽。
3. **JOIN 性能**：`getHabitLinkedItems` 需要 `SELECT i.*, hi.unit` — 用专用 JOIN table 比从 links 取再 parse JSON 更高效。

### 职责边界

| 关系类型 | 走哪张表 | 原因 |
|---------|---------|------|
| @提及 | `links` (mention) | 纯链接，无附加属性 |
| 想法建立规划 | `planningDraft` → `plans.root_thought_id` + `links` (plant) | 先进入规划新建确认页，确认后复制成规划 + 纯链接溯源；删除规划不得影响源想法 |
| 白板连线 | `links` (whiteboard) | 纯链接 |
| 手工关联 | `links` (manual) | 纯链接 |
| 行动↔实体 | `habit_items` | **需要 unit 字段** |

> 🔴 行动打卡和行动详情实体列表只能读 `habit_items`。`getEntityLinks` 是 links 历史兼容 API，不得用于行动↔实体。

> 🔴 行动量化单位唯一来源：显式 `habit_items.unit` 是行动完成量的唯一业务来源；`plans.unit_template` 仅保留为历史字段，历史行动上的值必须由迁移清空，不得在行动详情、右滑打卡、实体行动记录里作为 fallback。`unit='次'` 表示计数，不弹数值输入，统计通过日志次数累计；非“次”单位的右滑完成必须写入 `habit_logs.value/unit`。关联实体单位默认快捷项只保留 `次 / km / 页 / + 自定义`；时间单位 `h/min/小时/分钟` 归行动时间和专注记录，不能作为默认完成量单位；`米/千米` 不得与 `km` 同时作为默认距离候选。

> 🔴 `linkHabitToItem` / `updateHabitItemUnit` 是行动↔实体写入真相源：必须校验 `plans.type='habit'`、`plans.deleted_at IS NULL`、`items.deleted_at IS NULL`、`items.status != '告别'`，并且 unit 更新必须根据实际 `changes` 返回成功/失败。旧物博物馆馆藏不得被新关联或继续改单位。

## 新增表 vs 扩展表决策

```
数据是现有实体的属性？
  → Yes → addColumnIfNotExists（core.js runMigrations）
  → No  → 数据有独立生命周期？
           → Yes → 新建表 + 外键 + backup + deletePlan 级联
           → No  → JSON 字段（plans.content 或 items.properties）
```

## 想法标签 vs 灵魂色

| 项 | 规则 |
|----|------|
| `plans.color_type` | 规划/行动的灵魂色语义，可继续使用 `SOUL_COLORS` / `getSoulAttribute()` |
| `thoughts.tag_label` | 想法标签名，是真正的语义身份 |
| `thoughts.color` | 想法标签的颜色属性；允许多个不同 `tag_label` 使用同一个颜色 |
| `color_labels` | 用户维护的标签色板注册表，可复用同色不同名的标签 |

> 🔴 自定义色标引用安全：`plans.color_type='custom|color|label'` 只能引用当前仍存在的 `color_labels(color,label)`；删除自定义色标时必须把引用它的 `plans.color_type` 回落到 `'pure'`，选择器打开时也要自动修复孤儿自定义色标，禁止顶部胶囊继续显示已删除的“幽灵标签”。

> BioDetail 不再有「设置灵魂色」入口。涉及想法详情标签时，变量名必须使用 `thoughtTagLabel` / `tag_label`，禁止只用 `thoughtColor` 表达标签身份。

## 🔴 表间级联依赖（删除时必须清理）

```
plans ──┬── habit_logs
        ├── focus_sessions
        ├── habit_items
        ├── goal_milestones
        ├── stages
        ├── planning_board_items
        ├── board_groups(stage_id，经由 stages)
        ├── item_logs(related_id)
        └── links

规划树级联必须递归处理 `goal → project → habit` 及更深历史层级；`links` 里规划白板连线可能使用 raw plan id，也可能使用 `plan_${id}` 卡片 id，硬删时两者都必须清理。

thoughts ──┬── thought_logs
            ├── moment_meta
            ├── board_thought_items(thought_id / board_id)
            └── links

items ──┬── item_logs
        ├── habit_items
        └── links
```

> **🔴 警告**：具体的删除规则、回收站流转（软删）以及彻底级联清除契约，所有细节强约束均已迁移至 [sys-data-lifecycle](../sys-data-lifecycle/SKILL.md) 规则下。

## 🔴 长期安全审计门

| 门禁 | 作用 |
|------|------|
| `npm run audit:db-orphans` | 检查 `links`、白板投影、规划投影、日志、打卡、阶段、分类归属等是否出现硬孤儿 |
| `npm run audit:db-file -- --db <path>` | 扫描真实 SQLite 数据库文件里的硬孤儿 |
| `npm run audit:db-file -- --backup <path>` | 把备份 JSON 回放到临时库后扫描硬孤儿 |
| `docs/contracts/database_contract.md` | 数据库长期安全的单一合同：表分层、父子关系、备份、恢复、迁移、审计门 |

硬删出口优先复用 `src/shared/database/lifecycleCleanup.js`：

- 想法/白板：`hardDeleteThoughtTree`
- 实体/子实体：`hardDeleteItemTree`
- 规划树：`hardDeletePlanTree`

迁移层必须保持分工：

- `compatibilityColumns.js`：只补旧库缺列。
- `legacyDataMigrations.js`：只做历史数据清洗、旧表兼容、链接表兼容重建。
- `seedDataMigrations.js`：只维护系统分类和默认模板种子。
- `planningRuntimeMigrations.js`：只维护规划运行时兼容。
- `runCoreMigrations.js`：只做编排，禁止继续堆业务 SQL。

新增持久表或新增引用字段时，必须同步更新：

1. `src/shared/database/schema/databaseDdl.js`
2. `src/shared/database/backupSchema.js`
3. 删除/恢复/硬删级联逻辑
4. `scripts/check_database_orphan_contract.js`
5. `docs/contracts/database_contract.md`
6. 本 skill 与 `sys-data-lifecycle`

## ⛔ 禁止

- ❌ 自创变量名（查上表对齐已有命名）
- ❌ 猜表结构（查 `core.js` DDL 统一块）
- ❌ 新增表不加 backup 和 delete 级联
- ❌ `frequency_type` 使用不在枚举中的值
- ❌ 同一概念用多个不同字符串（如 `none` 和 `one_time` — 统一用 `none`）
- ❌ 在 `links.target_type` 中编码关系语义（如 `item_manual`）
- ❌ 行动↔实体关联走 links 表（应走 `habit_items`）
- ❌ 新增引用字段但不更新 `audit:db-orphans`

## 核查清单

- [ ] 🔴 变量名对齐核心概念表？
- [ ] 🔴 新增表有 backup + delete 级联？
- [ ] 🔴 link_origin 值在枚举内？
- [ ] 🔴 新增引用关系是否纳入 `audit:db-orphans`？
- [ ] 🟡 `frequency_type` 值在枚举内？
- [ ] 🟡 行动↔实体关联走 habit_items 而非 links？
