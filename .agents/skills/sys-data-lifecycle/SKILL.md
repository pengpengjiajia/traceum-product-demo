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
    │     targetCatId = 最深选中分类的 ID（或 null = 未分类）
    │     navigate('AddItem', {
    │       categoryId: targetCatId,
    │       onSave: (newItem) => ops.handleSaveItem(targetCatId, newItem)
    │     })
    │
    └── AddItemScreen
          │
          ├── 提取 route.params: { onSave, item, categoryId }
          │   selectedCategory = item?.category_id || categoryId || null
          │   所有字段 → state + 同步 ref (Ref-Sync 模式)
          │
          └── beforeRemove 触发 → saveData()
                │
                ├── isNew（无 item.id）
                │     → onSave(newItem)
                │       → useCategoryOps.handleSaveItem(categoryId, newItem)
                │         → insertItem(categoryId, newItem)
                │           🔴 内部优先级：finalCategoryId = item.categoryId ?? categoryId
                │           → INSERT INTO items (..., category_id=finalCategoryId, ...)
                │
                └── !isNew
                      → onSave(updatedItem)
                        → updateItem(updatedItem)
                          → UPDATE items SET ..., category_id = COALESCE(?, category_id), ...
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
items.category_id 指向 ─┬─ NULL → 显示在「未分类」标签下
                         └─ categories.id → 对应分类下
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
| **1. 活跃 (Active)** | 正常显示 | 默认创建 | 无软删/沉淀标记 |
| **2. 沉淀 (Sedimented)** | 未分类实体超过 X 天 | 自动计算 | `category_id IS NULL AND created_at < 切分点` |
| **3. 回收站 (Soft Deleted)** | 用户删除，30天保护 | 点击删除 | `UPDATE SET deleted_at = Date.now()` |
| **4. 湮灭 (Hard Deleted)** | 彻底物理删除 | 超过30天/手动清空 | `DELETE FROM ...` + 级联清理 |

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
- [ ] 🟡 数据库迁移用了同步方式避免竞态？
