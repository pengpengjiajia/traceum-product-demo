---
name: eng-shared-components
description: 涉及 DraggablePillRow、GlassEditBar、ItemCard 等跨模块共享组件修改时必须参照
---

# 共享 UI 组件 (Shared Components)

> **核心约定**：本 skill 中的每个组件同时被 **多个模块** 使用。
> 修改任意组件前，必须先 grep 搜索所有用到它的文件，逐个验证对应模块 skill 中是否有与该组件相关的铁律。
> **禁止只改一处就声称完成。**

## 影响范围速查表

| 组件 | 使用模块 | 修改前必读 |
|------|---------|-----------|
| `DraggablePillRow` | 仓库首页、想法页分类行 | `mod-warehouse`, `mod-thought-editor` |
| `GlassEditBar` | 仓库首页、想法页 | `mod-warehouse`, `mod-thought-editor` |
| `ItemCard` | 仓库首页 | `mod-warehouse/resources/home-screen.md` |
| `Bounceable` | 全局反馈组件 | `sys-ui-design/resources/animation.md` |

---

## Bounceable (物理回弹容器)

**文件**：`src/shared/components/ui/Bounceable.js`

> **坑位预警（2026-03-28 iOS 灵肉分离与糊化 Bug）**：
> Bounceable 的底层实现是外层 `Pressable` 嵌套内层 `Animated.View`。仅内层参与 `transform: [{scale}]` 缩放。

### 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **外层定界，内层涂色** | 导致卡片视觉边界（颜色、圆角）的属性**必须**写在 `contentStyle` 里，否则缩放时会出现白板底壳不动的“灵肉分离”现象。`style` 仅用于传递 `margin`、`width` 等布局占位。|
| 🔴 P0 | **阴影与背景分离** | 阴影属性（`shadowColor`, `elevation`等）**必须**留在外层的 `style` 中，绝对不能放进 `contentStyle`！如果 `Animated.View` 同时拥有 `shadow` 和内部复杂节点，iOS 会在缩放时强制截取低清位图，导致文字锯齿模糊。|
| 🟡 P1 | **矢量嵌套缩放防护** | 当被 Bounceable 包裹的内容本身也使用了 `transform: [{scale}]`（如白板缩略图），必须在内容根节点开启 `shouldRasterizeIOS={true}` 和 `rasterizationScale={PixelRatio.get()}`，强制生成视网膜级位图缓存，避免 iOS 动画期间高频重新进行字体像素对齐导致狗牙。|

---

## DraggablePillRow

**文件**：`src/features/Home/components/DraggablePillRow.js`

### Props API

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `pills` | `Array<{id, label, color_type}>` | `[]` | 胶囊数据 |
| `activeId` | `string \| null` | — | 当前选中的 pill id（控制聚光灯高亮） |
| `onPress` | `(id) => void` | — | 点击回调 |
| `onReorder` | `(orderedIds[]) => void` | — | 拖拽排序结束回调 |
| `isEditing` | `boolean` | `false` | 编辑模式（多行展开 + 删除/编辑角标） |
| `moveMode` | `boolean` | `false` | 移动模式（禁用排序，但胶囊仍可点击） |
| `leafIds` | `Set<string>` | — | 移动模式下，叶子分类 id 集合（仅用于外部逻辑，组件内不做禁用处理） |
| `onDelete` | `(id) => void` | — | 删除胶囊回调（编辑模式） |
| `onAdd` | `() => void` | — | 末尾 + 按钮回调（编辑模式） |
| `onRename` | `(id, newTitle) => void` | — | 重命名回调 |
| `onDragStart` | `() => void` | — | 拖拽开始回调 |
| `onDragEnd` | `() => void` | — | 拖拽结束回调 |
| `page` | `string` | — | 传入 `useAdaptiveColors` 的 page key |
| `style` | `ViewStyle` | — | 外层容器样式 |

### 视觉状态机

```
正常模式:
  未选中 pill → 毛玻璃半透明 + 浅灰文字
  选中 pill（activeId 匹配）→ 彩色背景 + 聚光灯光晕 + 白色文字

编辑模式 (isEditing=true):
  多行 flexWrap 排列
  每个 pill 右上角显示铅笔角标（编辑菜单）
  末尾显示 + 按钮
  启用 PanResponder 拖拽排序

移动模式 (moveMode=true):
  外观与正常模式完全一致（无任何灰显）
  禁用 PanResponder 拖拽（isEditing && !moveMode 才挂载）
  所有 pill 保持可点击 — 点击逻辑由外部 handler 决定
```

### 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **移动模式不拦截点击** | `moveMode=true` 时禁止对任何胶囊设置 `pointerEvents='none'`。所有触摸事件必须穿透到 Pressable，由 HomeScreen/ThoughtsScreen 的 handler 决定行为（展开子级 or 选为目标）。|
| 🔴 P0 | **moveMode 无灰显** | `moveMode=true` 时禁止修改 `opacity`，所有胶囊与正常浏览无视觉差异。移动目标的区分由 `activeId` 控制高亮，非目标不做任何弱化处理。|
| 🔴 P0 | **编辑与移动互斥** | PanResponder 拖拽排序仅在 `isEditing && !moveMode` 时挂载。移动模式不允许拖拽。|
| 🟡 P1 | **activeId 控制高亮** | 调用方通过传入 `activeId` 控制哪个 pill 亮起聚光灯。组件内部不做任何"选中逻辑"，只做渲染。|
| 🟡 P1 | **同步 pills prop** | `useEffect([pills])` 同步 `orderedPills` state，防止父组件数据更新后排序状态崩溃。|

---

## GlassEditBar

**文件**：`src/features/Home/components/GlassEditBar.js`（或内联于 HomeScreen / ThoughtsScreen）

### 状态规则

```
isEditing / isSelectionMode = false → EditBar 不渲染（或 opacity=0）
isEditing / isSelectionMode = true  → EditBar 展示

selectedIds.size = 0 → 操作按钮 opacity=0.4（防呆）
selectedIds.size ≥ 1 → 操作按钮正常

isMoveMode = true（仓库专属）:
  移动按钮 文字="确定"（moveTargetCatId 已选时）
  其他三个按钮 opacity=0.4 禁用
```

### 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **isVisible 仅绑定编辑模式** | `GlassEditBar isVisible` 严格绑定 `isEditing`，禁止叠加 `selectedIds.size > 0`。按钮透明度随选中数量变化，EditBar 本身的显隐只跟编辑模式走。|
| 🔴 P0 | **操作后不退出编辑** | 置顶/移动/删除/组合执行后，清空 `selectedItemIds` 但不退出编辑模式。仅用户主动点击 ✓ 才退出。|
| 🟡 P1 | **移动模式重置** | 退出编辑模式时（handleToggleEdit），必须同时重置 `isMoveMode=false` 和 `moveTargetCatId=null`。|

---

## ItemCard

**文件**：`src/features/Home/components/ItemCard.js`

### 视觉规格

```
卡片尺寸：FlatList numColumns=3，等宽三列
封面图：expo-image source={imageUri 字符串}（禁止 { uri: path } 对象格式）
占位图：LinearGradient + 分类色系
标题：1 行 numberOfLines=1
置顶标记：右上角裸图标（pin-outline/pin）+ textShadow 紫色散光
```

### 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **expo-image source 格式** | 必须用 `source={path}` 字符串，禁止 `source={{ uri: path }}`。Bounceable 内 Image 的尺寸放在 `contentStyle` 而非 `style`。|
| 🔴 P0 | **置顶图标样式** | 使用裸图标（无色块背景），利用 `padding` + 负 margin 精准对齐第一行右侧边界，使用 `textShadow` 实现紫色散光聚光灯效果。|
| 🔴 P0 | **长按进编辑模式** | 长按优先级最高，触发 `handleCardLongPress`。禁止在 ItemCard 上附加任何 PanResponder。|

---

## 共享组件修改协议（🔴 强制）

修改上述任意组件时，必须执行以下步骤：

1. **Grep 影响范围**：`grep -r "DraggablePillRow\|GlassEditBar\|ItemCard" src/ --include="*.js" -l`
2. **逐个加载关联 skill**：查看影响范围速查表，加载所有模块的 skill
3. **逐条核对铁律**：确保修改不违反任何关联 skill 的铁律
4. **双向验证**：修改后在所有使用模块中验证功能，不只是当前工作模块
5. **回写 SKILL**：如有新的铁律或踩坑，写入本文件

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 仓库首页使用 DraggablePillRow | `mod-warehouse/resources/home-screen.md` |
| 想法页使用 DraggablePillRow | `mod-thought-editor/resources/thoughts-screen.md` |
| UI 样式规范 | `sys-ui-design` |
| 手势协议 | `sys-gesture-principles` |
