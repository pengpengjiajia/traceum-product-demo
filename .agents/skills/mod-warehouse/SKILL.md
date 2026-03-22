---
name: mod-warehouse
description: 涉及仓库/实体系统修改时必须参照
---

# 仓库 (Warehouse)

> **定位**：万物陈列室 — 管理「物」：工具、书籍、设备，追踪使用状态与生命周期。
>
> **哲学锚点**：`product_philosophy.md` §2.4 照面 — 「仓库 = 我与世界接触的证据。意识总是**关于**什么的意识」
>
> 代码目录：`features/Home/`（仓库首页 Tab）+ `features/Museum/`（实体管理子页面）。

## 模块职责

- ✅ 仓库首页 (HomeScreen) — 分类胶囊筛选 + 实体卡片列表
- ✅ 实体详情 — 属性网格、模板切换、自定义字段、图片
- ✅ 新增/编辑实体 (AddItemScreen)
- ✅ 堆叠详情 (StackDetailScreen) — 同类实体合并展示
- ✅ 状态生命周期 — active → cooling → farewell
- ✅ 关联行动 (HabitLogsSection) — 实体与行动的打卡关联
- ✅ 迭代链接 (IterationLinksSection) — 新旧版本链
- ✅ 告别档案 (MuseumDetailScreen) — 复古档案风格展示

## 视觉骨架 (UI Topology)

```text
【仓库首页骨架 (HomeScreen)】
┌────────────────────────────────────────────────────────┐
│ [头像]  仓库                              [⚙️]  │
├────────────────────────────────────────────────────────┤
│ [全部] [数码] [书籍] [工具] [自定义..] (胶囊分类行)  │
├────────────────────────────────────────────────────────┤
│ ┌─────────┐ ┌─────────┐ ┌─────────┐             │
│ │ 📷封面图  │ │ 📷封面图  │ │ 📚×3堆叠  │             │
│ │ xxx实体    │ │ yyy实体    │ │ zzz堆叠    │             │
│ └─────────┘ └─────────┘ └─────────┘             │
│                                          [+ FAB]  │
└────────────────────────────────────────────────────────┘

【实体编辑骨架 (AddItemScreen)】
┌────────────────────────────────────────────────────────┐
│ [←]              编辑实体                      [✎]  │
├────────────────────────────────────────────────────────┤
│ ┌── 白卡 ──────────────────────────────────────────┐ │
│ │            【 徒步鞋 】 (居中加粗大标题)            │ │
│ │              远方 等我  (副标题/描述)               │ │
│ │          [   📷 大尺寸封面图区域   ]                │ │
│ └──────────────────────────────────────────────────┘ │
│                                                        │
│ 实体状态                                                 │
│ [✨使用中]    [🍂落灰期]    [👋告别]  (三态横排)        │
│                                                        │
│ 详细信息                                        [∨]  │
│ ┌── 属性网格 2列 (PropertyGrid) ───────────────────┐ │
│ │ 品牌  xxx   │ 价格  yyy                            │ │
│ │ 型号  aaa   │ 购入日 bbb                           │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 实体小记 / 关联行动 / 迭代链接 / 自定义字段              │
└────────────────────────────────────────────────────────┘

【告别档案骨架 (MuseumDetailScreen)】
┌────────────────────────────────────────────────────────┐
│ 旧纸背景 #F3E5AB + 打字机字体 (Courier)                │
│  [🌅 宝丽来照片框 (sepia 滤镜)]                        │
│  档案信息 / 使用履历 / 记忆碎片                         │
│  [取出] → 恢复为使用中 or 冷落期                       │
└────────────────────────────────────────────────────────┘
```

## 操作映射 (Interaction Map)

### 仓库首页 (HomeScreen)
- **[分类胶囊]**：点击切换筛选 → 毛玻璃 + 紫色聚光灯选中态
- **[实体卡片]**：点击 → `navigate('AddItem')` 进入编辑
- **[堆叠卡片]**：点击 → `navigate('StackDetail')` 查看同类
- **[+ FAB]**：创建实体 → `navigate('AddItem', { categoryId })`
- **[⚙️]**：导航到设置页

### 实体编辑 (AddItemScreen)
- **[封面图]**：ImagePicker → ImageCropModal → 裁剪保存
- **[模板 ▾]**：TemplateSwitcher 切换模板，保留核心字段
- **[分类 ▾]**：CategoryPickerModal — 预设 + 自定义
- **[状态切换]**：使用中/冷落期/告别 三态；冷落期显示倒计时，告别触发 FarewellModal
- **[属性网格]**：PropertyGrid 2列，文本/数字/日期/枚举
- **[关联行动]**：HabitLogsSection — 被哪些行动引用
- **[迭代链接]**：IterationLinksSection — 前代/后代

### 告别档案 (MuseumDetailScreen)
- **[查看档案]**：复古风（旧纸+打字机+褐色墨水），宝丽来照片框
- **[取出按钮]**：恢复为使用中 or 冷落期

## 实体数据模型

```
items 表:
  id, title, category_id, status, template_type
  image_uri, custom_fields (JSON), notes
  purchase_date, farewell_date
  stack_id → 堆叠分组

detail_templates / field_templates → 模板系统

habit_items 表（关联行动）:
  habit_id → plans.id, item_id → items.id
  link_unit: 关联单位
```

### 未分类实体沉淀（自动生命周期）

| 触发 | 行为 |
|------|------|
| 设置页选择沉淀周期 | AsyncStorage `uncategorized_sediment_days` = `0`/`7`/`30`/`90` |
| 未分类实体创建超过 N 天 | 不再显示在"未分类"列表 |
| 设置页 → 查看已沉淀 | SedimentedItemsScreen 展示所有沉淀实体 |
| 长按沉淀实体 → 恢复/删除 | 恢复 = 刷新 created_at；删除 = 永久删除 |

> **铁律**：沉淀 ≠ 删除。实体永远不会被自动删除。

## 约束

1. **`category_id`必须指向叶子分类** — 非叶子分类禁止直接添加实体
2. **SQL NULL 处理** — `WHERE (status IS NULL OR status != '待购买')` 不能省略 NULL
3. **白板坐标** — 先 `ensureSubcategoryGroups()` → 再 `ensureItemBoardPositions()`
4. **编辑模式** — 底栏直接读 `selectedItemIds` state，禁止用 ref
5. **模板切换保留核心** — 切换时保留 title/image/notes，重置模板专属字段
6. **告别不可逆** — farewell 后只能通过档案页「取出」恢复
7. **沉淀默认关闭** — `uncategorized_sediment_days` 默认 `0`

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 实体白板（分类画布） | `mod-whiteboard` / `eng-whiteboard` |
| 实体关联链接 | `eng-relationship-graph` |
| 涉及 UI 样式 | `sys-ui-design` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `Home/screens/HomeScreen.js` | 仓库首页 Tab |
| `Home/components/DraggablePillRow.js` | 分类胶囊行（拖拽排序） |
| `Museum/screens/AddItemScreen.js` | 实体新增/编辑 |
| `Museum/screens/MuseumScreen.js` | 实体画廊（二级入口） |
| `Museum/screens/MuseumDetailScreen.js` | 告别档案 |
| `Museum/screens/StackDetailScreen.js` | 堆叠详情 |
| `Museum/components/PropertyGrid.js` | 属性网格 |
| `Museum/components/TemplateSwitcher.js` | 模板切换 |
| `Museum/components/FarewellModal.js` | 告别仪式 |
| `Museum/components/StatusSection.js` | 状态切换区 |
| `Profile/screens/SedimentedItemsScreen.js` | 已沉淀实体 |
