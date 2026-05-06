# 仓库首页 (HomeScreen)

> 文件：`src/features/Warehouse/screens/HomeScreen.js`
> 相关：`src/features/Warehouse/hooks/useHomeData.js` · `src/features/Warehouse/hooks/useCategoryOps.js` · `src/features/Warehouse/components/DraggablePillRow.js`

## 组件树

```
仓库首页：

  Header：[头像]  仓库                     [✓ 搜索]

  胶囊标题行：[未分类] [生活装备] [上手工具] [...]
  子标题行：选中后展开 [子栏1] [子栏2] [+]

  实体卡片网格（3 列）

  右下角添加按钮（仅叶子分类可见）

  编辑模式底栏
```

## 胶囊标题

| 标题 | 可删 |
|------|------|
| 未分类 | ❌ |
| 自定义分类 | ✅ |

> 所有标题地位完全平等，均支持多级子标题。区别只有一个：未分类不可删除。
> 视觉合同：仓库分类胶囊统一复用 `DraggablePillRow` 共享合同。未选中态必须保留“极淡体块 + 柔和结构边界”，普通选中态必须是与实体状态按钮同源的白色软浮卡 + 连续极轻灰色 rim + 三层黑色弥散阴影，禁止顶部边界断圈，也禁止退回裸字、灰色染色选中块或发平弱阴影。
> 切换反馈由共享 `DraggablePill` 负责：普通选中态使用 `120-180ms` 软点亮，新选中项点亮、旧选中项灰下去；实现上用 inactive / selected 两层 token surface 交叉淡入淡出，并配合轻微上浮/缩放/阴影淡入淡出，不直接插值颜色值，也不得把普通选中态做成 spotlight。

## 分类层级系统（N 级）

> 详细规范见 `category-hierarchy.md`。

**useHomeData 核心状态**：
- `selectionPath: string[]` — 从一级到最深选中层级的 category id 数组
- `categories: Category[]` — 树状结构（含 children 递归）
- `pillRows[][]` — 按 selectionPath 各级展开的子栏
- `selectedCategory` — 当前最深选中节点；有 children → 不显示实体；无 children（叶子）→ 显示实体列表

**关键 hooks**：
- `selectAtLevel(level, id)` — 选中某级的某个分类
- `deselectAtLevel(level)` — 取消某级选中
- `setSelectionPath(prev => ...)` — 直接操作路径（子栏点击用）

**编辑模式取消选中**：
- 点击已选中的一级标题后，`selectionPath` 必须保持为 `[]`，表示根编辑态。
- 根编辑态下没有任何一级标题被选中，只显示一级标题行，一级行末尾出现唯一的 `+`。
- 禁止在 `selectionPath=[]` 后自动回填 `WAREHOUSE_UNCATEGORIZED_ID`；首次进入页面默认未分类由 `useState([WAREHOUSE_UNCATEGORIZED_ID])` 负责，而不是空路径守卫。

## 首页实体卡片文字层级

`ItemCard` 与想法首页 / 白板卡片共享同一套阅读层级：标题保持清楚，正文类内容保持可读，辅助信息才后退。

- 实体名称：保留卡片级 `13 / 18`，字重/颜色/字间距跟随想法模板正文 `READING.body`（`400 / #2C2C2E / 0`），点击态不改变文字颜色。
- 实体短描述 / 数量 / 徽标：`micro / #8E8E93`，只作为辅助信息。
- 卡片 rim / bottom edge 必须读取共享 `GLASS` token，禁止在仓库首页再手写第二套边界色。
- Press 态只允许来自 `Bounceable` 的整体缩放或卡片材质变化，不允许让文字从灰色跳成黑色。

## 首页视觉骨架

仓库首页与想法根首页、当下首页共享 `src/shared/theme/homeLayout.js` 的根首页布局合同；Header、胶囊行、内容底部留白、FAB 位置、3 列网格左右 padding / 列间距 / 行距都必须从 `HOME_LAYOUT` 读取，禁止在页面内继续手写一套临时值。

实体卡片必须保留仓库自己的内容语言：封面图片是浮在标题文字外面的独立视觉体，标题/摘要在图片下方；禁止把图片和文字包进同一个白色内容卡。图片加载失败时必须显示中性占位面，不能露出错误截图、堆栈文本或黑块。

## 编辑模式 (GlassEditBar)

> 共享组件规范见 `../../eng-shared-components/SKILL.md`。

| 按钮 | 行为 |
|------|------|
| ✓ | 进入/退出编辑模式；退出时清空 selectedItemIds、isMoveMode、moveTargetCatId |
| 置顶 | 批量置顶/取消置顶 |
| 移动 | 进入移动模式（见下方状态机） |
| 组合 | 多选 ≥2 创建 Stack |
| 删除 | 确认后软删除 |

## 移动模式

统一状态机见 `category-hierarchy.md` 的「统一移动模式（仓库首页 + 想法根首页）」；这里仅记录仓库页差异：

| 维度 | 仓库页实现 |
|------|------------|
| 选择集合 | `selectedItemIds` |
| 源归属字段 | `item.category_id`，兼容 `categoryId / parentCategoryId` |
| 当前叶子候选 | `homeData.selectedCategory` 且无 children |
| 候选目标 state | `moveTargetCatId` |
| 写库 | `moveItem(id, targetCategoryId)` |

必须保持：底栏点「移动」后立即显示 checkmark +「确定」；目标等于原分类时「确定」灰显禁用；`useWarehouseBulkActions` 禁止自建第二套源归属快照或目标校验逻辑，必须调用 `src/shared/hooks/useSelectionMoveTarget.js`。

## 操作逻辑

### 浏览模式（默认）

| 交互 | 行为 |
|------|------|
| 点击胶囊标题 | 选中 → 展开子标题行、显示该分类内容；再点 → 取消选中 |
| 双击胶囊标题（已选中） | 打开该分类的白板 |
| 点击子标题 | 同上，支持逐级导航 |
| 点击实体卡片 | 进入实体编辑页 |
| 点击堆叠卡片 | 进入堆叠编辑页 |
| 长按实体卡片 | 进入编辑模式 |
| 右下角添加按钮 | 新建实体，自动归属到当前选中的分类 |
| 搜索按钮 | 打开最简搜索页：只保留搜索框、取消和结果列表，不显示状态筛选胶囊 |
| 点击搜索结果 | 先关闭 `SearchOverlay`，再进入实体详情 / 实体组合详情；详情返回必须回到仓库首页当前导航层，禁止回到搜索页 |

### 编辑模式（✓ 按钮触发）

| 按钮 | 行为 | 条件 |
|------|------|------|
| 📌 置顶 | 置顶/取消置顶 | ≥1 项 |
| 📂 移动 | 进入移动模式，选择目标分类 | ≥1 项 |
| 📑 组合 | 输入堆叠名，将选中实体合并为堆叠 | ≥2 项 |
| 🗑 删除 | 确认后删除 | ≥1 项 |

### 删除仓库标题

- 删除分类标题时，`categories` 标题树物理删除，但其下实体不得物理删除。
- 删除树内所有实体必须设置 `deleted_at` 进入回收站；Stack 子实体随根实体一起软删。
- 根实体在软删前必须改挂 `cat_warehouse_uncategorized`，保证之后从回收站恢复时不会指向已删除分类，也不会触发 `items.category_id` 硬孤儿。
- 删除确认文案必须明确“实体会进入回收站”，禁止继续提示“不可恢复”。

## 铁律（HomeScreen 专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **叶子判断递归** | `allLeafIds` 用 `collectLeaves(nodes)` 递归，禁止只遍历第一层 |
| 🔴 P0 | **移动模式不禁用胶囊点击** | moveMode 时所有胶囊可点，逻辑由 handler 决定，组件层不做屏蔽 |
| 🔴 P0 | **移动确认态即刻切换** | 点「移动」进入 moveMode 后，底栏第二项必须显示 checkmark +「确定」；可点性由 isMoveReady 决定 |
| 🔴 P0 | **原分类不可确认** | moveTargetCatId 必须排除选中实体的原 category_id；目标等于原分类时「确定」灰显且不执行 moveItem |
| 🔴 P0 | **当前叶子可作候选目标** | 进入 moveMode 时若当前选中分类是叶子，先按同一套原分类校验设置为候选目标 |
| 🔴 P0 | **移动目标共享实现** | 仓库首页必须通过 `src/shared/hooks/useSelectionMoveTarget.js` 判定源分类、候选目标与可移动 id，禁止复制一套只属于仓库的移动目标状态机 |
| 🔴 P0 | **未分类真实 id** | 未分类移动目标必须使用 `WAREHOUSE_UNCATEGORIZED_ID`（`cat_warehouse_uncategorized`）真实分类 id；禁止恢复旧 `__all__` / `null` 目标语义 |
| 🔴 P0 | **实体长按防冲突** | 长按优先进编辑模式，禁止附加竞争 PanResponder |
| 🔴 P0 | **编辑栏生命周期** | isVisible 仅绑定 isEditing，操作后不退出编辑模式 |
| 🔴 P0 | **搜索只做搜索** | 仓库首页搜索禁止恢复「正在使用 / 冷落期 / 告别 / 待购买」等状态筛选胶囊；空搜索词不展示全量实体 |
| 🔴 P0 | **首页搜索必须全局** | 仓库首页搜索必须通过 `searchWarehouseHomeItems(query)` 跨全部叶子分类检索实体，并水合 `parentCategoryId/linkCount/stack children` 后交给 `ItemCard`；禁止用当前叶子分类的 `homeData.getFlatItems` 做局部过滤 |
| 🔴 P0 | **首页搜索视觉固定** | 仓库首页全屏搜索框不显示“搜索实体”等占位字；结果固定三列 `numColumns={CARD_COLUMNS}` 且 `CARD_COLUMNS=3`，搜索列表必须取消 `SearchOverlay` 默认横向 padding，避免三列卡片被二次 padding 挤压 |
| 🔴 P0 | **搜索结果不留中间层** | 仓库搜索结果卡片必须从 `SearchOverlay` 接收 `closeSearch`，并通过 `ItemCard` 的 `onNavigateStart` 在 `navigation.navigate("AddItem")` 前关闭搜索层；禁止让 AddItem 返回后露出上一次搜索页面 |
| 🔴 P0 | **删标题进回收站** | 仓库分类删除只删除标题树，实体统一软删进回收站，禁止硬删 |
| 🟡 P1 | **移动模式退出清理** | handleToggleEdit 必须同时重置 isMoveMode=false 和 moveTargetCatId=null |
| 🟡 P1 | **添加按钮仅叶子显示** | 当前选中的分类有子标题时添加按钮隐藏 |
| 🟢 P2 | **editBar 读 state** | 底栏读 selectedItemIds state，禁止用 ref |
