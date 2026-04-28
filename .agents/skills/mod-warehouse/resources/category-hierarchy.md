# 统一分类标题层级系统

> 仓库和想法页面的胶囊标题**逻辑完全一致**，包括「未分类」。所有标题地位平等，均可拥有无限层级的子标题。

**关键文件**：
- 仓库：`HomeScreen.js` + `useHomeData.js` + `useCategoryOps.js`
- 想法：`ThoughtsScreen.js` + `useThoughtCategories.js`
- 数据库：`categories.js`（`insertCategory` / `insertSubCategory` / `getCategoriesWithItems`）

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

### 默认存储位置

| 场景 | 默认存储目标 | 实现方式 |
|------|-------------|----------|
| 想法编辑器中 @提及新建实体 | 仓库「未分类」 | `category_id = 'cat_warehouse_uncategorized'` |
| 新建日记 | 想法「日记」的最深子级第一个标题；若无子级则存入日记本身 | — |
| 新建想法（未分类下 FAB） | `parent_id = 'cat_thought_uncategorized'`（不写 null）| `ThoughtsScreen.handleAddThought` |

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
| 内容查询 | `displayItems` 走内存过滤：`parent_id IS NULL` 散落想法（历史数据兼容）|
| 新增想法 | `handleAddThought` 识别 `isSystemTab` → `parentId = null`（不写分类 ID）|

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
