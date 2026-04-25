---
name: sys-data-lifecycle
description: 减熵 App 数据流转与生命周期原则 — 涉及删除、沉淀、查询过滤时必须自动遵守的铁律
depends: ["sys-naming-and-data"]
---

# 数据流转与生命周期原则 (Data Lifecycle & Flow)

> **适用场景**：只要你在修改/编写涉及**数据创建、保存、分类归属、列表刷新、跨模块联动、删除**的代码，AI 必须自动遵守本 Skill。

减熵 App 遵循的哲学是："数据不轻易消失，但绝不干扰当下"。

---

## 1. 三大核心数据类型 (Core Entity Types)

| 类型 | 数据库表 | 创建函数 | 编辑页面 | 保存模式 | 归属字段 |
|------|---------|---------|---------|---------|---------|
| **想法 (Thought)** | `thoughts` | `insertThought(title, content, date, images, status, type, parentId, color)` | `BioDetailScreen` → `useBioEditor` | Save-on-Back（`beforeRemove`） | `parent_id`（指向 thoughts 或 categories） |
| **实体 (Item)** | `items` | `insertItem(categoryId, item)` | `AddItemScreen` | Save-on-Back（`beforeRemove`） | `category_id`（指向 categories） |
| **规划 (Plan)** | `plans` | `insertPlan(type, title, ...)` | 各模块模态框直接操作 | 即时保存（按钮触发） | `parent_id`（层级：goal→project→habit） |

---

## 2. 数据创建流转 (Creation Flow)

### 空内容判定铁律

```
保存前必须先问：这是“有意义内容”，还是只有 Markdown 壳子？
```

- 禁止把 `trim().length > 0` 当作最终落库标准
- 纯 scaffold 内容（如 `##`、`- [ ]`、`1.`、`---`、单独引用符 `>`）必须视为空
- 涉及想法/日记保存时，统一走共享 helper：`hasMeaningfulMarkdownContent(...)`
- “空内容关闭不落库” 和 “已有记录被清空后要删除/回收” 必须基于同一判定，不能一处认为有内容、一处认为没内容

### 想法 (Thought)

```
用户点击 [+ 添加想法]
    │
    ├── ThoughtsScreen.handleAddThought()
    │     构造 bioItem = { title:'', content:'', date:今天 }
    │     传递 defaultParentId = activeDrawerTab（当前分类 ID）
    │     navigate('BioDetail', { bioItem, defaultParentId })
    │
    └── BioDetailScreen
          │
          ├── useBioEditor 初始化
          │     isNew = !bioItem.id
          │     parentId = route.params.defaultParentId || bioItem.parent_id
          │     所有字段 → state + 同步 ref (Ref-Sync 模式)
          │
          └── beforeRemove 触发 → saveNow()
                │
                ├── isNew → insertThought(title, content, date, images, status, type, parentId, color)
                │            → syncMentionLinks(newId, 'thought', content)
                │
                └── !isNew → updateThought(id, title, content, date, images, status, color)
                              → syncMentionLinks(id, 'thought', content)
```

### 实体 (Item)

```
用户点击 [FAB +]（仓库页面右下角）
    │
    ├── HomeScreen.handleFabPress()
    │     targetCatId = 最深选中分类的 ID（未分类 = 'cat_warehouse_uncategorized'）
    │     navigate('AddItem', {
    │       categoryId: targetCatId,
    │       onSave: (newItem) => ops.handleSaveItem(targetCatId, newItem)
    │     })
    │
    └── AddItemScreen
          │
          ├── 提取 route.params: { onSave, item, categoryId }
          │   selectedCategory = item?.category_id || categoryId || 'cat_warehouse_uncategorized'
          │   所有字段 → state + 同步 ref (Ref-Sync 模式)
          │
          └── beforeRemove 触发 → saveData()
                │
                ├── isNew（无 item.id）
                │     → onSave(newItem)
                │       → useCategoryOps.handleSaveItem(categoryId, newItem)
                │         → insertItem(categoryId, newItem)
                │           🔴 内部优先级：finalCategoryId = item.categoryId ?? categoryId
                │           → INSERT INTO items (..., category_id=finalCategoryId, uncategorized_since=进入未分类时刻, ...)
                │
                └── !isNew
                      → onSave(updatedItem)
                        → updateItem(updatedItem)
                          → UPDATE items SET ..., category_id = ?, uncategorized_since = ?, ...
```

### 规划 (Plan: Goal/Project/Habit)

```
规划体系没有 Save-on-Back，全部即时保存：

愿景 (Goal):
  ScheduleScreen → VisionDetailModal → insertPlan('goal', ...)

项目 (Project):
  PlanDetailModal / PlanPanoramaScreen → insertPlan('project', ..., parentId=goalId)

行动 (Habit):
  ActionDetailModal / usePlanActions → insertPlan('habit', ..., parentId=projectId)
  　　→ 创建后立刻 loadPlans() 刷新列表
```

---

## 3. 🔴 Save-on-Back 模式详解 (Delegated Persistence Lifecycle)

想法和实体共享同一个保存时机：**页面被移除时**（`navigation.addListener('beforeRemove', saveNow)`）。

### Ref-Sync 铁律

> `saveNow` / `saveData` 闭包在 `addListener('beforeRemove')` 时被注册，之后**永远不会更新**。因此内部读取 state 值必然是注册时的旧值（**闭包陈旧**）。

**解决方案**：所有表单字段必须同时维护 `state` + `ref`，保存时只从 `ref.current` 读取。

```javascript
// ✅ 正确（Ref-Sync）
const [title, setTitle] = useState('');
const titleRef = useRef(title);
titleRef.current = title;  // 每次 render 同步

const saveNow = useCallback(async () => {
  const currentTitle = titleRef.current;  // 永远拿最新值
  await updateThought(id, currentTitle, ...);
}, []);  // 依赖为空，但 ref 保证数据新鲜

// ❌ 错误（闭包陈旧）
const saveNow = useCallback(async () => {
  await updateThought(id, title, ...);  // title 是注册时的旧值！
}, [title]);  // 加依赖也没用，beforeRemove 只注册一次
```

### 并发锁

`AddItemScreen` 使用 `isSavingRef` (原子锁) 防止双重保存：告别流程手动调用 `saveData()` 和 `beforeRemove` 自动触发的 `saveData()` 可能竞态。

### 显式提交 vs cleanup 兜底

- 显式点击“完成/提交”后，如果已经成功落库，卸载 cleanup 只能跳过或兜底，不能把同一份草稿再保存一次
- cleanup 的职责是防异常离场丢数据，不是重放正常提交流程
- 否则会造成：
  - 双写数据库
  - 双次刷新列表
  - 键盘或焦点闪动
  - 旧 id / 新 id 状态错位

---

## 4. 分类归属流转 (Category Assignment Flow)

### 两种归属体系

| 数据类型 | 归属字段 | 归属表 | 特殊说明 |
|---------|---------|-------|---------|
| 想法 | `thoughts.parent_id` | `thoughts` 或 `categories` | 多态：既可指向父想法，也可指向分类 |
| 实体 | `items.category_id` | `categories` | 单态：只指向分类 |

### 想法的归属规则

```
thoughts.parent_id 指向 ─┬─ NULL / ''  → 显示在「未分类」标签下
                          ├─ thoughts.id → 子想法（堆内/册内）
                          └─ categories.id → 自定义分类标签下
```

### 白板想法的双身份规则

```
白板内新建想法 → thoughts.parent_id = <boardId>
                → 白板私有卡，只在该白板显示
                → 想法首页 / 全局搜索 / @补全必须排除

导入已有想法   → 源 thoughts.parent_id 不变
                → board_thought_items(board_id, thought_id, x, y) 保存投影
                → 白板删除只删投影映射，不删源想法
```

**铁律**：白板导入绝不能通过 `UPDATE thoughts SET parent_id=<boardId>` 搬走源想法。那会导致原分类丢失，并把“映射删除”误变成“源数据删除”。

**孤儿修复 SQL 必须排除双表**（`core.js` 初始化 + `ThoughtsScreen.loadThoughts`）：
```sql
UPDATE thoughts SET parent_id = NULL
WHERE parent_id IS NOT NULL AND parent_id != ''
  AND type = 'thought' AND deleted_at IS NULL
  AND parent_id NOT IN (SELECT id FROM thoughts)
  AND parent_id NOT IN (SELECT id FROM categories)  -- 🔴 缺少这行 = 分类想法被清空
```

### 实体的归属规则

```
items.category_id 指向 ─┬─ 'cat_warehouse_uncategorized' → 显示在「未分类」标签下
                         └─ categories.id                 → 对应分类下
```

**insertItem 优先级铁律**：
```javascript
// 🔴 必须优先使用 item.categoryId（编辑器内用户修改的值）
const finalCategoryId = item.categoryId !== undefined ? item.categoryId : categoryId;
```

---

## 5. 页面返回后的数据刷新 (Focus-Refresh Pattern)

从编辑页面返回列表页面时，列表必须**立即反映新数据**。

### 刷新机制

```
navigation.addListener('focus', () => {
  // 1. 主数据加载（root-level）
  loadThoughts();   // getAllNodes(null) → thoughts state
  loadPlans();
  loadDiaries();
  ...

  // 2. 🔴 分类子内容加载（自定义分类标签）
  const currentTab = activeDrawerTabRef.current;
  if (currentTab && currentTab !== '__all__' && currentTab !== '__boards__') {
    loadTabContent(currentTab);  // getAllNodes(tabId) → tabContentItems state
  }
});
```

### 为什么两层都要刷新？

```
displayItems 来源 ─┬─ activeDrawerTab === '__all__'  → 从 thoughts (主列表) 过滤
                    ├─ activeDrawerTab === '__boards__' → 从 thoughts 过滤白板类型
                    └─ activeDrawerTab === '自定义ID'   → 直接返回 tabContentItems
                                                          ↑
                                                    loadTabContent(tabId) 单独加载
                                                    getAllNodes(tabId) → setTabContentItems
```

> **只调用 `loadThoughts()` 而不调用 `loadTabContent()`** = 自定义分类下新创建的想法不出现，需要手动切换标签才显示。

### Ref-Sync 闭包安全

`activeDrawerTab` 是 state 值，在 `focus` listener 闭包中会陈旧。必须用 ref：
```javascript
const activeDrawerTabRef = useRef(activeDrawerTab);
activeDrawerTabRef.current = activeDrawerTab;  // 每次 render 同步
```

---

## 6. 跨模块数据联动 (@提及 / 图谱同步)

### syncMentionLinks 管线

任何包含 Markdown 文本的保存操作，必须在写入数据库后**立即调用** `syncMentionLinks`：

```
保存 content → syncMentionLinks(sourceId, sourceType, content)
               │
               ├─ 解析 content 中的 @Name 提及
               ├─ 查找对应的 thought/item/plan 目标
               ├─ DELETE FROM links WHERE source_id=? AND link_origin='mention'
               └─ INSERT INTO links (source→target) 新的提及关系
```

| 调用场景 | sourceType | 调用位置 |
|---------|-----------|---------|
| 想法保存 | `'thought'` | `useBioEditor.saveNow` |
| 想法白板卡片保存 | `'thought'` | `WhiteboardScreen` |
| 实体小记新增/编辑 | `'thought'` | `useItemNotes` |
| 行动详情描述 | `'habit'` | `useActionDetail` |
| 项目/愿景描述 | `'project'`/`'goal'` | `PlanDetailModal`, `useVisionDetail`, `PlanPanoramaScreen` |
| 阶段描述 | `'stage'` | `useVisionDetail`, `usePlanNavigation` |
| 日记保存 | `'thought'` | `DiarySheetContent` |

---

## 7. 数据的四阶生存状态 (Lifecycle States)

| 状态 | 核心定义 | 触发动作 | 代码体现 |
|------|---------|---------|---------| 
| **1. 活跃 (Active)** | 正常显示 | 默认创建 | 无软删标记 |
| **2. 未分类观察期 (Uncategorized Window)** | 顶层未分类实体等待归类 | 进入仓库未分类 | `category_id='cat_warehouse_uncategorized'` + `uncategorized_since` |
| **3. 回收站 (Soft Deleted)** | 用户删除或未分类到期，30天保护 | 点击删除 / 自动到期 | `UPDATE SET deleted_at = Date.now()` |
| **4. 湮灭 (Hard Deleted)** | 彻底物理删除 | 超过30天/手动清空 | `DELETE FROM ...` + 级联清理 |

### 规划树删除合同

- `plans` 是三层树：`goal → project → habit`，但历史数据可能出现更深层级；删除逻辑必须按树递归处理，禁止只处理一层 `parent_id`。
- 软删除统一走 `softDeletePlanTree(db, rootId)`：目标、项目、行动及更深后代必须一起进入回收站。
- 回收站恢复统一走 `restorePlanTree(db, rootId)`：恢复目标/项目时必须恢复所有被级联软删的后代。
- 硬删除统一走 `hardDeletePlanTree(db, rootId)`：必须清理 `habit_logs`、`plan_logs`、`focus_sessions`、`habit_items`、`goal_milestones`、`item_logs`、`planning_board_items`、`stages`、阶段 `board_groups`、以及 raw id / `plan_${id}` / stage id 形式的 `links`。
- 修改规划删除链路后必须跑 `npm run audit:db-integrity`，防止目标删除后留下孤儿行动或白板死链。

### 数据库生存合同

- 运行时代码禁止删除 SQLite 数据库文件，禁止调用 `deleteDatabase*`，禁止在 `core.js` 初始化阶段做文件级清除。
- 启动迁移禁止“每次启动都清理用户数据”。历史清理型迁移必须走 `runOnceMigration(db, key, operation)`，并由 `migration_meta` 记录执行状态。
- `DROP TABLE` 只能用于明确的表结构重建白名单；新增 `DROP TABLE` 前必须全局查引用并补审计。
- 全表清空只允许出现在“用户主动导入备份”的恢复流程里，且必须先解析并校验备份 payload，再在事务内按 `BACKUP_CLEAR_ORDER` 清理。
- 任何修改数据库初始化、迁移、恢复、清理逻辑后，必须跑 `npm run audit:db-survival`。

---

## 🔴 铁律汇总

| # | 铁律名 | 约束 | 失败后果 |
|---|--------|------|---------|
| 1 | **SELECT 必须过滤回收站** | 所有 SELECT 必须带 `AND deleted_at IS NULL` | 已删数据"秽土转生" |
| 2 | **软删除代替物理删除** | 三大核心表禁止裸 `DELETE`，用 `UPDATE SET deleted_at` | 数据丢失不可恢复 |
| 3 | **物理删除无残留契约** | `DELETE` 必须级联清理所有子表 (logs, links, etc.) | 死链孤儿残留 |
| 4 | **Ref-Sync 保存** | `saveNow`/`saveData` 必须从 ref 读取，禁止读 state 闭包 | 返回时保存旧数据 |
| 5 | **Focus 回调双层刷新** | `focus` 回调必须同时 `loadThoughts` + `loadTabContent(tab)` | 自定义分类下新数据不出现 |
| 6 | **insertItem 分类优先级** | `item.categoryId` 优先于函数参数 `categoryId` | 编辑器内切换分类无效 |
| 7 | **孤儿修复排除 categories** | orphan-fix SQL 必须排除 thoughts 和 categories 双表 | 分类下想法被清空 |
| 8 | **保存后同步图谱** | 内容保存后必须调用 `syncMentionLinks` | @提及断链 |
| 9 | **Migration 竞态安全** | `ALTER TABLE` 必须用 `db.execSync` 在最早时机执行 | `no such column` 崩溃 |
| 10 | **分类删除域感知级联** | `deleteCategory` 必须按 `domain` 区分：`thought` 域 → 软删除子想法（`UPDATE SET deleted_at`）；`warehouse` 域 → 物理删除子实体及关联数据。不区分 = 想法变孤儿落入未分类 | 想法从分类消失后出现在未分类而非回收站 |
| 11 | **规划树递归删除/恢复** | `goal/project/habit` 删除、恢复、硬删必须走 `softDeletePlanTree` / `restorePlanTree` / `hardDeletePlanTree` | 删除目标后行动孤儿、白板死链、回收站恢复不完整 |
| 12 | **数据库不得自动消失** | 运行时禁止删 DB 文件；启动清理必须 `runOnceMigration`；恢复清空必须先校验再事务执行 | 用户数据被初始化/迁移/恢复流程误清空 |
| 13 | **白板导入只建投影** | 导入想法到白板必须写 `board_thought_items`，禁止改源想法 `parent_id`；白板删除导入卡只删映射 | 原分类丢失、源想法被误删 |

---

## 核查清单

- [ ] 🔴 SELECT 查询带了 `deleted_at IS NULL`？
- [ ] 🔴 删除操作用的是软删除（`UPDATE SET deleted_at`）而非裸 `DELETE`？
- [ ] 🔴 物理删除级联清理了所有子表（links, logs, etc.）？
- [ ] 🔴 保存函数从 ref 读取字段而非 state 闭包？
- [ ] 🔴 focus 回调同时刷新了主列表和分类子内容？
- [ ] 🔴 `insertItem` 优先采用 `item.categoryId`？
- [ ] 🔴 孤儿修复 SQL 排除了 thoughts 和 categories 双表？
- [ ] 🔴 内容保存后调用了 `syncMentionLinks`？
- [ ] 🔴 分类删除是否按 domain 区分了想法软删 vs 实体物理删？
- [ ] 🔴 规划删除/恢复/硬删是否走了递归 plan tree helper？
- [ ] 🔴 白板导入想法是否只写 `board_thought_items`，没有改源 `parent_id`？
- [ ] 🔴 修改规划生命周期后，`npm run audit:db-integrity` 是否通过？
- [ ] 🔴 修改数据库初始化/迁移/恢复/清理后，`npm run audit:db-survival` 是否通过？
- [ ] 🔴 触及未分类生命周期后，`npm run audit:uncategorized-item-lifecycle` 与 `npm run audit:uncategorized-restore` 仍然通过？
- [ ] 🟡 数据库迁移用了同步方式避免竞态？
