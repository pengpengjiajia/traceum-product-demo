# 统一分类标题层级系统

> 仓库和想法页面的胶囊标题**逻辑完全一致**，包括「未分类」。所有标题地位平等，均可拥有无限层级的子标题。

**关键文件**：
- 仓库：`HomeScreen.js` + `useHomeData.js` + `useCategoryOps.js`
- 想法：`ThoughtsScreen.js` + `useThoughtCategories.js`
- 数据库：`categories.js`（`insertCategory` / `insertSubCategory` / `getCategoriesWithItems`）
- 统一移动目标：`src/shared/hooks/useSelectionMoveTarget.js`
- 回归审计：`npm run audit:warehouse-move` + `npm run audit:thought-home-move`（也被 `audit:core-experience` 聚合）

---

## 核心规则（3 条）

| # | 规则 | 说明 |
|---|------|------|
| 1 | **叶子节点存储内容** | 只有最底层（无子标题的）标题才直接存储实体/想法 |
| 2 | **父级不存卡片** | 一旦创建了子标题，父标题不再直接显示卡片 |
| 3 | **首个子标题自动继承** | 创建第一个子标题时（`nextOrder === 0`），父标题的所有内容**自动迁移**到新子标题中 |

---

## 编辑模式 `+` 按钮规则

> ⛔ **铁律：`+` 永远只出现一次，在最深选中层末尾。**

```
没有选中任何一级标题
  └── 第一行末尾出现 [+]（添加一级标题）

选中了某个一级标题
  └── 第一行 [+] 消失
  └── 第二行末尾出现 [+]（添加该标题的二级子标题）

选中了某个二级标题
  └── 第一行、第二行 [+] 均消失
  └── 第三行末尾出现 [+]（添加该标题的三级子标题）

以此类推，无限层级。
```

---

## 新增逻辑

| 场景 | 调用 |
|------|------|
| 添加一级标题 | `insertCategory(name, type, domain)` — `parent_id = NULL` |
| 添加任意子标题 | `insertSubCategory(parentId, name)` — `parent_id = 父级真实ID` |

---

## 删除逻辑

| 操作 | 行为 |
|------|------|
| 删除仓库叶子标题 | 删除该标题；其下根实体迁到仓库「未分类」并设置 `deleted_at` 进入回收站，Stack 子实体随根实体软删 |
| 删除仓库父级标题 | **递归删除**所有子孙标题；删除树下所有实体进入回收站，禁止物理删除实体 |
| 删除想法标题 | 删除该标题树；想法迁移到上级或想法「未分类」 |
| 仓库「未分类」(`cat_warehouse_uncategorized`) | `noDelete: true`，外部注入（@提及创建实体），不可删 |
| 想法「未分类」(`cat_thought_uncategorized`) | `noDelete: true`，外部注入（规划页快速记录想法），不可删 |
| 想法「日记本」(`cat_thought_diary`) | `noDelete: true`，外部注入（规划页日记），不可删 |

---

## 统一移动模式（仓库首页 + 想法根首页）

> 本节是仓库首页和想法根首页移动模式的唯一产品/工程真相源。`home-screen.md` 与 `thoughts-screen.md` 只记录页面差异，不再各自定义一套移动状态机。

| 状态 | 统一行为 |
|------|----------|
| 选中项后点「移动」 | 立即进入 moveMode，底栏第二项从「移动」切换为 checkmark +「确定」 |
| 当前页面已在叶子分类 | 先把当前叶子作为候选目标，但必须经过“不是原归属”校验 |
| 候选目标等于原归属 | 「确定」灰显禁用，不显示 spotlight，不执行空移动 |
| 点到非叶子分类 | 只展开子级，清空候选目标，「确定」灰显 |
| 点到其他叶子分类 | 该胶囊使用普通白色 selected 高亮，「确定」可点 |
| 仓库确认 | 调用 `moveItem(id, targetCategoryId)`，写 `items.category_id` |
| 想法确认 | 调用 `updateThoughtsParent(ids, targetCategoryId)`，写 `thoughts.parent_id` |
| 想法卡片点目标想法堆 | 进入该想法堆 Screen，沿用同一个 move draft，目标设为想法堆 id，按「确定」后写 `thoughts.parent_id = pile.id` |
| 想法堆本体移动 | 只能选择叶子分类作为目标；想法堆是容器，禁止把想法堆移动进另一个想法堆 |

铁律：`moveMode` 只决定“按钮显示为确定”；`isMoveReady` 只决定“确定是否可点”。禁止用 `isMoveReady` 控制按钮文案，否则无效目标场景会退回显示「移动」，与仓库/想法统一交互不一致。

工程铁律：仓库首页和想法首页/想法堆内页的“源归属快照 / 当前叶子候选 / 原归属禁用 / 可移动 id 过滤”必须共用 `src/shared/hooks/useSelectionMoveTarget.js`；两边只允许在写库函数与字段名上不同：仓库写 `items.category_id`，想法写 `thoughts.parent_id`。想法跨 Screen 移动只允许用 move draft 携带选中源对象，禁止恢复“移动到...”弹窗或另写一套目标校验。

| 统一职责 | 所在层 |
|----------|--------|
| 叶子判断、路径展开、点击非叶子时清空候选 | 分类 hook（仓库 `useHomeScreenCategoryPills`，想法 `useThoughtCategories`） |
| 原归属快照、当前叶子候选校验、同归属禁用、过滤真正要移动的 id | `useSelectionMoveTarget` |
| 底栏文案、图标、禁用态 | `WarehouseSelectionEditBar` / `ThoughtsSelectionEditBar`，文案跟 `isMoveMode`，可点性跟 `isMoveReady` |
| 数据库写入 | 仓库 `moveItem`；想法 `updateThoughtsParent` |

禁止新增第二套 `resolveMoveTarget*`、`moveSource*` 或 `selectedItemsCacheRef` 到仓库/想法 feature hook 中；这些只允许存在于 `useSelectionMoveTarget`。

---

### 默认存储位置

| 场景 | 默认存储目标 | 实现方式 |
|------|-------------|----------|
| 想法编辑器中 @提及新建实体 | 仓库「未分类」 | `category_id = 'cat_warehouse_uncategorized'` |
| 新建日记 | 想法「日记」的最深子级第一个标题；若无子级则存入日记本身 | — |
| 新建想法（未分类下 FAB） | `parent_id = 'cat_thought_uncategorized'`（不写 null） | `ThoughtsScreen.handleAddThought` |

> ⚠️ **禁止**在 `getOrCreateNode` 中查找「第一个叶子分类」赋予新实体 — 会导致实体出现在错误分类且在未分类中不可见（2026-03-28 bug）。

---

## 「未分类」标题特殊规则

### 仓库页（Home）— 已真实化（2026-04-04）

| 属性 | 值 |
|------|-----|
| DB 实体 | `categories` 表真实记录，`id = 'cat_warehouse_uncategorized'` |
| 导出常量 | `WAREHOUSE_UNCATEGORIZED_ID` from `@shared/database` |
| domain | `'warehouse'`，`display_order = -1`（永远排首位）|
| 删除 | `deleteCategory` 内部 guard，不可删除 |
| 名称修改 | `handlePillRename` 对此 ID 提前返回，不可改名 |
| 内容查询 | `getCategoriesWithItems` 中 `category_id = 'cat_warehouse_uncategorized'` |
| `noDelete` | `buildTree` 内命中 `cat.id === WAREHOUSE_UNCATEGORIZED_ID` 时设 `noDelete: true` |

### 想法页（Thought）— 已真实化（2026-04-04）

| 属性 | 值 |
|------|-----|
| DB 实体 | `categories` 表真实记录，`id = 'cat_thought_uncategorized'` |
| 导出常量 | `THOUGHT_UNCATEGORIZED_ID` from `@shared/database` |
| domain | `'thought'`，`display_order = -1`（永远排首位）|
| 删除 | `noDelete: true`，有外部注入源（规划页快速记录想法），不可删 |
| 名称修改 | `handlePillRename` 对此 ID 提前返回，不可改名 |
| 内容查询 | `displayItems` 同时兼容 `parent_id='cat_thought_uncategorized'`、`NULL`、空串、`undefined`，其中后几项只服务历史数据 |
| 新增想法 | `handleAddThought` 识别 `isSystemTab` → `parentId = THOUGHT_UNCATEGORIZED_ID`，禁止继续写 null |

> 铁律：`initDatabase` seed 此记录（幂等）；`purgeLegacyDirtyData` 清洗逻辑排除此 ID，禁止误删。

---

## 铁律

| 等级 | 规则 |
|------|------|
| 🔴 P0 | 所有标题（含未分类）逻辑完全一致，禁止任何特殊分支 |
| 🔴 P0 | `+` 仅在编辑模式出现，且永远只有一个 |
| 🔴 P0 | 创建首个子标题时必须触发父级内容自动迁移 |
| 🔴 P0 | 内容只能存储在叶子节点，非叶子节点禁止直接添加 |
| 🔴 P0 | 仓库分类删除只能软删实体进回收站，禁止 `hardDeleteItemTree`；根实体必须改挂仓库未分类，避免删除分类后产生 `items.category_id` 硬孤儿 |
| 🔴 P0 | FAB 仅在「非编辑模式」且「叶子分类选中」时可见 |
| 🔴 P0 | `purgeLegacyDirtyData` 禁止删除 title=未分类 的 categories 记录，须排除 `id='cat_thought_uncategorized'` |
| 🔴 P0 | 仓库首个子标题迁移用 `migrateItemsBetweenCategories(parentId, newId)`；想法页用 `migrateLooseThoughtsToCategory` / `migrateThoughtsBetweenCategories` |
| 🔴 P0 | `insertSubCategory` 返回 `{ id, nextOrder }`，调用方必须解构。`nextOrder===0` 表示首个子标题，这时必须触发内容迁移 |
| 🔴 P0 | **可删除性由外部注入决定**：有外部注入源的分类（仓库未分类、想法未分类、日记本）不可删除，`deleteCategory` + `noDelete` 双重守卫 |
| 🔴 P0 | **移动目标共享实现**：仓库首页与想法首页/想法堆内页必须共用 `useSelectionMoveTarget`；页面只负责 leaf/pile target click 与最终写库 |
