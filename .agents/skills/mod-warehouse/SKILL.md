---
name: mod-warehouse
description: 涉及仓库/实体系统修改，或询问仓库/实体模块是否可收尾、可发布、可上架时必须参照
---

# 仓库 (Warehouse) — 索引

> **定位**：万物陈列室 — 管理「物」：工具、书籍、设备，追踪使用状态与生命周期。
>
> **哲学锚点**：`product_philosophy.md` §2.4 照面 — 「仓库 = 我与世界接触的证据。意识总是**关于**什么的意识」
> **收尾判断**：凡是询问本模块是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。
>
> 代码目录：`src/features/Warehouse/`（仓库首页 Tab + 实体管理子页面）。

## 子页面 Skill 路由

| 工作场景 | 必读文件 |
|---------|---------|
| 仓库首页（分类胶囊 / 实体列表 / 编辑模式 / 移动模式） | `resources/home-screen.md` |
| 实体编辑 / Stack 组合 / 告别生命周期 / 迭代链 | `resources/entity-detail.md` |
| 旧物博物馆 / 告别档案 | `resources/museum.md` |
| 实体价值馆 / 价值档案 | `src/features/Warehouse/screens/EntityValueMuseumScreen.js` |
| 分类层级系统 / N 级选择模型 / useHomeData | `resources/category-hierarchy.md` |
| DraggablePillRow / GlassEditBar / ItemCard 共享组件 | `../eng-shared-components/SKILL.md` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/features/Warehouse/screens/HomeScreen.js` | 仓库首页 Tab |
| `src/features/Warehouse/hooks/useHomeData.js` | 仓库数据加载 + N级分类选择 + `filterOutFarewell` 过滤 |
| `src/features/Warehouse/hooks/useCategoryOps.js` | 分类 CRUD + `handleSaveItem` / `handleSaveStack` |
| `src/features/Warehouse/components/DraggablePillRow.js` | 分类胶囊行（拖拽排序）→ 见 `eng-shared-components` |
| `src/features/Warehouse/screens/AddItemScreen.js` | 实体新增/编辑 + Stack 子实体管理 + `isSavingRef` 并发锁 |
| `src/features/Warehouse/screens/MuseumScreen.js` | 旧物博物馆（走数据库层专用告别查询，禁止树遍历） |
| `src/features/Warehouse/screens/EntityValueMuseumScreen.js` | 实体价值馆（展示同时有日期和价格的非待购买实体，按日均持有价查看价值） |
| `src/features/Warehouse/screens/MuseumDetailScreen.js` | 告别档案（复古风） |
| `src/features/Warehouse/hooks/useItemLifecycle.js` | 告别/迭代全量生命周期 + `StackActions.pop` 跨 Tab 导航 |
| `src/features/Warehouse/hooks/useItemNotes.js` | 实体小记（combinedNotes / iterationLinks / mentionedDiaries）|
| `src/features/Warehouse/hooks/useItemTemplate.js` | 模板系统（customFields / fieldTemplates / detailTemplates）CRUD — **2026-04-05 从主文件拆出** |
| `src/features/Warehouse/hooks/useItemModalPicker.js` | 瞬态 Modal 状态（OptionPicker / 日历 / 图片裁剪）— **2026-04-05 从主文件拆出** |
| `src/shared/database/items.js` | `getItem` / `updateItem` / `iterateItem` |
| `src/shared/database/categories.js` | `getCategoriesWithItems`（树遍历，含 Stack children 聚合） |
| `src/features/Schedule/hooks/useOverlayGesture.js` | 图谱节点点击 → 实体/想法导航（水合 + onSave 注入） |

## 铁律摘要（P0 高危项）

| 铁律 | 详见 |
|------|------|
| category_id 必须指向叶子分类 | `category-hierarchy.md` |
| 编辑模式取消选中逻辑统一 | `category-hierarchy.md` |
| @提及创建实体到叶子分类 | `category-hierarchy.md` |
| 移动模式叶子判断必须递归 + 不拦截点击 + 共享目标校验 | `category-hierarchy.md` + `home-screen.md` |
| expo-image source 字符串格式 | `entity-detail.md` + `eng-shared-components` |
| 实体封面图片持久化与 partial update 防丢失 | `entity-detail.md` |
| insertItem 分类优先级（item.categoryId 优先） | `entity-detail.md` |
| @新建实体必须复用 insertItem 真相源 | `entity-detail.md` + `eng-thought-template` |
| biography 只迁移一次（updateItem 不再处理） | `entity-detail.md` |
| Stack 子实体告别必须 .filter() | `entity-detail.md` |
| isSavingRef 并发锁 | `entity-detail.md` |
| 跨 Tab 告别导航先 pop 再 navigate | `entity-detail.md` |
| 博物馆专用告别查询（禁止树遍历） | `museum.md` |
| GlassEditBar isVisible 仅绑定 isEditing | `eng-shared-components` |
| **🔴 实体详情封版保护门禁** | 实体详情页已收尾；未明确提及实体详情 / AddItem / 状态 / 小记 / 组合 / 告别 / 模板 / 封面 / 属性时，禁止修改 `entity-detail.md` 受保护文件清单中的文件，或通过共享组件间接改变本页表现 |
| **🔴 实体详情 icon-only 按钮不得手写孤岛** | AddItem / Museum / Stack 顶部返回或保存走 `ToolbarIconButton`；字段删除 / 图片移除 / 折叠箭头走 `InlineIconButton`；覆盖内容的浮动圆钮才允许 `GlassAddButton` |
| **🔴 实体详情顶部工具随内容滚动** | AddItem 顶部返回 / 编辑按钮必须作为 ScrollView 顶部内联工具行，随上滑一起出屏；禁止固定在导航栏或绝对定位悬浮层 |
| 🟡 **实体状态按钮视觉合同** | AddItem 状态三按钮保持未选中灰玻璃体块 / 选中白色浮卡，label 最高 `11/600`；禁止硬边框分段控件或 700+ 字重 |
| 🟡 **实体小记预览字体合同** | NotesList 标题 `13/18/600`、日期 `13/18/500`、正文预览 `13/21/500`；禁止用正文级 15px 压重小卡 |
| 🔴 **实体详情结构骨架不得分裂** | “详细信息 / 实体小记”等区块标题必须走 `SectionHeaderRow` 或 `DisclosureRow`；“添加实体状态 / 添加数据项 / 添加自定义区块”必须走 `InlineCreateAction`；仓库空态统一走 `EmptyStateBlock` |
| 🔴 **仓库轻边界必须读共享 token** | Stack 子卡片预览、实体详情轻结构按钮等 `hairline/rim light` 边界必须回到共享 token（如 `GLASS.borderColor / borderBottomColor`），不要在仓库模块手写 `rgba(150,150,150,0.12)` 第二套常量 |
| 🆕 实体小记不自动同步到想法页 | `entity-detail.md` → 实体小记数据边界铁律 |
| 🆕 实体小记不生成独立白板节点（仅卡片内预览） | `eng-whiteboard` → EntityWhiteboardCard 内容预览规范 |
| 🆕 被提及区块只读引用，无 backlink 时不渲染 | `entity-detail.md` → 被提及区块 |
| 🔴 **onSave 回调必须 return id** | goToAddBio/goToEditBio 的 onSave 必须 `return thoughtId`，否则 useBioEditor.liveIdRef 永远 null → 每次 auto-save 都 INSERT 新记录 |
| 🔴 **createLink 必须传正确 link_origin** | 实体小记用 `'manual'`，@提及用 `'mention'`，种植用 `'plant'`。默认值 `'mention'` 会污染 getBacklinks 查询 |
| 🔴 **仓库页 LayoutAnimation 兼容必须走共享 helper** | `DraggablePillRow` / `AddItemScreen` 若需要开启 Android `LayoutAnimation` 支持，只能调用共享 `enableLayoutAnimationExperimental()`，禁止组件内再写 `Platform.OS === 'android'` |
| 🟡 **实体价值馆只读入口** | EntityValueMuseumScreen 只做“日期 + 价格 → 日均持有价”的价值记录浏览与跳转实体详情；列表必须展示价值区间、持有天数、单项日均值和总价；顶部主指标必须展示所有单项日均值的加总；不得在馆内复刻仓库首页、分类胶囊、编辑模式或删除生命周期 |

## 国际化边界（中英文切换）

- 仓库模块所有系统 UI 文案必须走 `useLanguage().t(...)` 或仓库显示 helper；包括页面标题、按钮、弹窗、状态文案、数据项 label、空态、回望馆入口和旧物博物馆详情。
- 数据库存储的生命周期枚举和模板字段真相源保持中文 canonical 值，例如 `正在使用`、`冷落期`、`告别`、`日期`、`价格`、`开始落灰`、`告别日期`。显示时通过 `src/features/Warehouse/utils/displayLabels.js` 转换，禁止把英文值写回数据库。
- 用户内容不翻译：实体名称、副标题、小记、标签、用户自定义分类名、用户自定义模板字段名和用户输入的数值都按原文展示。
- `ItemCard` / `StackDetailScreen` / `MuseumDetailScreen` / `EntityValueMuseumScreen` / `DataCenterScreen` 这类跨入口页面必须同时验证中文与英文模式；只允许系统 chrome 变化，用户内容和数据关系不能变化。

## 核查清单

- [ ] 🔴 category_id 指向叶子分类？
- [ ] 🔴 insertItem 优先采用 `item.categoryId`？
- [ ] 🔴 @ 新建实体没有绕过 `insertItem` 直写 SQL？
- [ ] 🔴 SQL 查询正确处理 NULL？
- [ ] 🔴 handleUpdateChild 检查了 `status === '告别'` 并 filter？
- [ ] 🔴 MuseumScreen 使用数据库层专用告别查询，而非树遍历？
- [ ] 🔴 跨 Tab 告别导航先 pop 再 navigate？
- [ ] 🔴 DraggablePillRow 修改前检查 `eng-shared-components` 影响范围？
- [ ] 🔴 移动模式：allLeafIds 递归 + 无 pointerEvents 屏蔽 + `useSelectionMoveTarget` 共享目标校验 + 未分类目标使用 `WAREHOUSE_UNCATEGORIZED_ID` 真实分类 id？
- [ ] 🔴 实体小记未自动推入想法页（ThoughtsScreen 查询已过滤 note_type='item_note'）？
- [ ] 🔴 被提及区块（BacklinksSection）只读，无 backlink 时不渲染？
- [ ] 🟡 白板初始化顺序正确（groups → positions）？
- [ ] 🟡 模板切换保留核心字段？
- [ ] 🟡 退出编辑模式时同时重置 isMoveMode 和 moveTargetCatId？
- [ ] 🟡 英文模式下系统文案已翻译，但实体标题 / 小记 / 自定义分类名未被自动翻译？
- [ ] 🟡 生命周期枚举和模板字段没有被英文写回数据库，只在展示层翻译？

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 实体白板（分类画布） | `eng-whiteboard` |
| 实体关联链接 | `eng-relationship-graph` |
| 共享胶囊行/编辑栏/卡片组件 | `eng-shared-components` |
| 涉及 UI 样式 | `sys-ui-design` |
| 行动关联实体 | `../mod-schedule-homepage/resources/action-detail.md` |
