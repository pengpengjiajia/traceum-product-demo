---
name: mod-warehouse
description: 涉及仓库/实体系统修改时必须参照
---

# 仓库 (Warehouse) — 索引

> **定位**：万物陈列室 — 管理「物」：工具、书籍、设备，追踪使用状态与生命周期。
>
> **哲学锚点**：`product_philosophy.md` §2.4 照面 — 「仓库 = 我与世界接触的证据。意识总是**关于**什么的意识」
>
> 代码目录：`features/Home/`（仓库首页 Tab）+ `features/Museum/`（实体管理子页面）。

## 子页面 Skill 路由

| 工作场景 | 必读文件 |
|---------|---------|
| 仓库首页（分类胶囊 / 实体列表 / 编辑模式 / 移动模式） | `resources/home-screen.md` |
| 实体编辑 / Stack 组合 / 告别生命周期 / 迭代链 | `resources/entity-detail.md` |
| 旧物博物馆 / 告别档案 | `resources/museum.md` |
| 分类层级系统 / N 级选择模型 / useHomeData | `resources/category-hierarchy.md` |
| DraggablePillRow / GlassEditBar / ItemCard 共享组件 | `eng-shared-components/SKILL.md` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `Home/screens/HomeScreen.js` | 仓库首页 Tab |
| `Home/hooks/useHomeData.js` | 仓库数据加载 + N级分类选择 + `filterOutFarewell` 过滤 |
| `Home/hooks/useCategoryOps.js` | 分类 CRUD + `handleSaveItem` / `handleSaveStack` |
| `Home/components/DraggablePillRow.js` | 分类胶囊行（拖拽排序）→ 见 `eng-shared-components` |
| `Museum/screens/AddItemScreen.js` | 实体新增/编辑 + Stack 子实体管理 + `isSavingRef` 并发锁 |
| `Museum/screens/MuseumScreen.js` | 旧物博物馆（直查 SQL: `WHERE status='告别'`） |
| `Museum/screens/MuseumDetailScreen.js` | 告别档案（复古风） |
| `Museum/hooks/useItemLifecycle.js` | 告别/迭代全量生命周期 + `StackActions.pop` 跨 Tab 导航 |
| `Museum/hooks/useItemNotes.js` | 实体小记（combinedNotes / iterationLinks / mentionedDiaries）|
| `Museum/hooks/useItemTemplate.js` | 模板系统（customFields / fieldTemplates / detailTemplates）CRUD — **2026-04-05 从主文件拆出** |
| `Museum/hooks/useItemModalPicker.js` | 瞬态 Modal 状态（OptionPicker / 日历 / 图片裁剪）— **2026-04-05 从主文件拆出** |
| `shared/database/items.js` | `getItem` / `updateItem` / `iterateItem` |
| `shared/database/categories.js` | `getCategoriesWithItems`（树遍历，含 Stack children 聚合） |
| `Schedule/hooks/useOverlayGesture.js` | 图谱节点点击 → 实体/想法导航（水合 + onSave 注入） |
| `Profile/screens/SedimentedItemsScreen.js` | 已沉淀实体 |

## 铁律摘要（P0 高危项）

| 铁律 | 详见 |
|------|------|
| category_id 必须指向叶子分类 | `category-hierarchy.md` |
| 编辑模式取消选中逻辑统一 | `category-hierarchy.md` |
| @提及创建实体到叶子分类 | `category-hierarchy.md` |
| 移动模式叶子判断必须递归 + 不拦截点击 | `home-screen.md` |
| expo-image source 字符串格式 | `entity-detail.md` + `eng-shared-components` |
| insertItem 分类优先级（item.categoryId 优先） | `entity-detail.md` |
| biography 只迁移一次（updateItem 不再处理） | `entity-detail.md` |
| Stack 子实体告别必须 .filter() | `entity-detail.md` |
| isSavingRef 并发锁 | `entity-detail.md` |
| 跨 Tab 告别导航先 pop 再 navigate | `entity-detail.md` |
| 博物馆直查 SQL（禁止树遍历） | `museum.md` |
| GlassEditBar isVisible 仅绑定 isEditing | `eng-shared-components` |
| 🆕 实体小记不自动同步到想法页 | `entity-detail.md` → 实体小记数据边界铁律 |
| 🆕 实体小记不生成独立白板节点（仅卡片内预览） | `eng-whiteboard` → EntityWhiteboardCard 内容预览规范 |
| 🆕 被提及区块只读引用，无 backlink 时不渲染 | `entity-detail.md` → 被提及区块 |
| 🔴 **onSave 回调必须 return id** | goToAddBio/goToEditBio 的 onSave 必须 `return thoughtId`，否则 useBioEditor.liveIdRef 永远 null → 每次 auto-save 都 INSERT 新记录 |
| 🔴 **createLink 必须传正确 link_origin** | 实体小记用 `'manual'`，@提及用 `'mention'`，种植用 `'plant'`。默认值 `'mention'` 会污染 getBacklinks 查询 |

## 核查清单

- [ ] 🔴 category_id 指向叶子分类？
- [ ] 🔴 insertItem 优先采用 `item.categoryId`？
- [ ] 🔴 SQL 查询正确处理 NULL？
- [ ] 🔴 handleUpdateChild 检查了 `status === '告别'` 并 filter？
- [ ] 🔴 MuseumScreen 用直查 SQL 而非树遍历？
- [ ] 🔴 跨 Tab 告别导航先 pop 再 navigate？
- [ ] 🔴 DraggablePillRow 修改前检查 `eng-shared-components` 影响范围？
- [ ] 🔴 移动模式：allLeafIds 递归 + 无 pointerEvents 屏蔽 + __all__→null？
- [ ] 🔴 实体小记未自动推入想法页（ThoughtsScreen 查询已过滤 note_type='item_note'）？
- [ ] 🔴 被提及区块（BacklinksSection）只读，无 backlink 时不渲染？
- [ ] 🟡 白板初始化顺序正确（groups → positions）？
- [ ] 🟡 模板切换保留核心字段？
- [ ] 🟡 退出编辑模式时同时重置 isMoveMode 和 moveTargetCatId？

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 实体白板（分类画布） | `mod-whiteboard` / `eng-whiteboard` |
| 实体关联链接 | `eng-relationship-graph` |
| 共享胶囊行/编辑栏/卡片组件 | `eng-shared-components` |
| 涉及 UI 样式 | `sys-ui-design` |
| 行动关联实体 | `mod-action-detail` |
