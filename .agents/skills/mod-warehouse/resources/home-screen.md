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
> 视觉合同：仓库分类胶囊统一复用 `DraggablePillRow` 共享合同。未选中态必须保留“极淡体块 + 柔和结构边界”，普通选中态必须是与实体状态按钮同源的白色软浮卡 + 三层黑色弥散阴影，禁止退回裸字、灰色染色选中块或发平弱阴影。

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

```
未选中实体 → 移动按钮禁用
选中 ≥1 实体 → 点「移动」
    ↓
进入移动模式：
  底部「移动」半透明；置顶/组合/删除禁用
  胶囊标题外观与浏览时完全一致（无灰显）
    │
    ├─ 点「有子标题的胶囊」 → 正常展开子级
    ├─ 点「叶子胶囊」 → 胶囊聚光灯亮起，底部变「确定」
    ├─ 点「确定」 → 批量移动 → 退出移动模式
    └─ 点「移动」（无目标）→ 取消移动模式
```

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

### 编辑模式（✓ 按钮触发）

| 按钮 | 行为 | 条件 |
|------|------|------|
| 📌 置顶 | 置顶/取消置顶 | ≥1 项 |
| 📂 移动 | 进入移动模式，选择目标分类 | ≥1 项 |
| 📑 组合 | 输入堆叠名，将选中实体合并为堆叠 | ≥2 项 |
| 🗑 删除 | 确认后删除 | ≥1 项 |

## 铁律（HomeScreen 专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **叶子判断递归** | `allLeafIds` 用 `collectLeaves(nodes)` 递归，禁止只遍历第一层 |
| 🔴 P0 | **移动模式不禁用胶囊点击** | moveMode 时所有胶囊可点，逻辑由 handler 决定，组件层不做屏蔽 |
| 🔴 P0 | **`__all__` → null** | moveTargetCatId=`'__all__'` 传给 moveItem 时转 null |
| 🔴 P0 | **实体长按防冲突** | 长按优先进编辑模式，禁止附加竞争 PanResponder |
| 🔴 P0 | **编辑栏生命周期** | isVisible 仅绑定 isEditing，操作后不退出编辑模式 |
| 🟡 P1 | **移动模式退出清理** | handleToggleEdit 必须同时重置 isMoveMode=false 和 moveTargetCatId=null |
| 🟡 P1 | **添加按钮仅叶子显示** | 当前选中的分类有子标题时添加按钮隐藏 |
| 🟢 P2 | **editBar 读 state** | 底栏读 selectedItemIds state，禁止用 ref |
