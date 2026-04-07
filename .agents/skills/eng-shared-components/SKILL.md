---
name: eng-shared-components
description: 涉及 DraggablePillRow、GlassEditBar、ItemCard 等跨模块共享组件修改时必须参照
---

# 共享 UI 组件 (Shared Components)

> **核心约定**：本 skill 中的每个组件同时被 **多个模块** 使用。
> 修改前必须 `grep -r "组件名" src/ --include="*.js" -l` 确认全部使用方。
> **禁止只改一处就声称完成。**

## 影响范围速查表

| 组件 | 文件 | 使用模块 |
|------|------|---------|
| `Bounceable` | `shared/components/ui/Bounceable.js` | **全局** |
| `DraggablePillRow` | `features/Home/components/DraggablePillRow.js` | mod-warehouse, mod-thought-editor |
| `GlassEditBar` | `features/Home/components/GlassEditBar.js` | mod-warehouse, mod-thought-editor |
| `ItemCard` | `features/Home/components/ItemCard.js` | mod-warehouse |

## Bounceable 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **外层定界，内层涂色** | 视觉边界（颜色、圆角）写在 `contentStyle`；`style` 仅传 margin/width 等布局占位。否则缩放时"灵肉分离" |
| 🔴 | **阴影与背景分离** | 阴影属性留在外层 `style`，绝不放 `contentStyle`。否则 iOS 强制截取低清位图 → 文字锯齿模糊 |
| 🟡 | **矢量嵌套缩放防护** | 内容本身有 `transform:[{scale}]`（如白板缩略图）时，必须 `shouldRasterizeIOS={true}` + `rasterizationScale={PixelRatio.get()}` |

## DraggablePillRow 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **moveMode 不拦截点击** | `moveMode=true` 禁止 `pointerEvents='none'`，触摸事件必须穿透到 Pressable |
| 🔴 | **moveMode 无灰显** | `moveMode=true` 禁止修改 opacity |
| 🔴 | **编辑与移动互斥** | PanResponder 拖拽排序仅在 `isEditing && !moveMode` 时挂载 |
| 🟡 | **activeId 控制高亮** | 组件内部不做选中逻辑，只做渲染 |

## GlassEditBar 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **isVisible 仅绑定编辑模式** | 严格绑定 isEditing，禁叠加 selectedIds.size > 0 |
| 🔴 | **操作后不退出编辑** | 置顶/移动/删除后清空 selectedIds 但不退出编辑模式 |
| 🟡 | **移动模式重置** | 退出编辑时同时重置 isMoveMode + moveTargetCatId |

## ItemCard 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **expo-image source 格式** | 用 `source={path}` 字符串，禁 `source={{ uri: path }}` |
| 🔴 | **置顶图标样式** | 裸图标（无色块背景），textShadow 紫色散光 |
| 🔴 | **长按进编辑模式** | 长按优先级最高，禁止附加 PanResponder |

## 修改协议（🔴 强制）

1. Grep 影响范围
2. 逐个加载关联 Skill
3. 逐条核对铁律
4. 在所有使用模块中验证
5. 回写 SKILL

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 仓库首页使用 DraggablePillRow | `mod-warehouse/resources/home-screen.md` |
| 想法页使用 DraggablePillRow | `mod-thought-editor/resources/thoughts-screen.md` |
| UI 样式规范 | `sys-ui-design` |
