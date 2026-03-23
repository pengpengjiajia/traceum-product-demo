---
name: eng-whiteboard
description: 涉及白板卡片组件API、拖拽手势协议、端口连线系统修改时必须参照
---

# 白板画布引擎 (Whiteboard Engine)

> **定位**：白板系统的可复用组件层 — 卡片、拖拽、连线、径向菜单。
>
> **哲学锚点**：`product_philosophy.md` §2.5 第二层 — 「空间化的意义在于你**自己**决定它们的位置」
>
> 源码位于 `engines/whiteboard/`。上层编排（WhiteboardScreen）见 `mod-whiteboard`。

## 子模块结构

```text
engines/whiteboard/
├── cards/
│   ├── WhiteboardCard.js         (130行) — 想法卡片
│   ├── PlanWhiteboardCard.js     (145行) — 规划卡片
│   ├── EntityWhiteboardCard.js   (161行) — 实体卡片
│   └── PortDot.js                (91行)  — 连接端口点
├── hooks/
│   ├── useCardDrag.js            (140行) — 卡片拖拽
│   ├── useWhiteboardLinks.js     (127行) — 连线几何
│   └── useWhiteboardRadialMenu.js (220行) — 径向菜单
├── WhiteboardPreview.js          (269行) — 缩略图预览
├── WhiteboardSubComponents.js    (197行) — 网格线+端口+菜单
└── index.js                      — barrel export
```

## 组件 API

### WhiteboardCard

```js
const WhiteboardCard = ({
    item,           // { id, title, content, color, date, type }
    editMode,       // bool — 编辑模式下显示端口
    selected,       // bool — 选中高亮
    onPress,        // (item) => void
    zoomScaleRef,   // ref — 画布当前缩放
    setScrollEnabled, // (bool) => void — 锁定画布滚动
    onDragEnd,      // (id, x, y) => void — 拖拽结束
    onDragMove,     // (id, x, y) => void — 拖拽中
    onSelect,       // (id) => void — 编辑模式选中
    boardPositions, // Map<id, {x,y}> — 所有卡片位置
    onLinkCreated,  // (srcId, tgtId) => void -- 端口连线
})
```

`PlanWhiteboardCard` 和 `EntityWhiteboardCard` 基本相同，增加类型特定样式。

### PortDot — 端口系统

```js
// 获取卡片 4 个方向的端口坐标
export const getPortPositions = (w, h = CARD_H_DEFAULT) => ({
    top:    { x: w / 2, y: 0 },
    bottom: { x: w / 2, y: h },
    left:   { x: 0,     y: h / 2 },
    right:  { x: w,     y: h / 2 },
});

// CARD_H_DEFAULT = 90, CARD_W 依赖卡片类型
```

### WhiteboardPreview

```js
const WhiteboardPreview = React.memo(({ cards, groups, onPress }) => { ... })
// 缩略图：无交互画布，等比缩放展示，点击进入全屏
```

## Hook API

### useCardDrag

```js
const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
    initialX, initialY,   // 初始位置
    zoomScaleRef,          // 画布缩放 ref
    onDragEnd,             // (id, x, y) => void
    onDragMove,            // (id, x, y) => void
    onPress,               // () => void — 普通模式短按（<200ms）
    onLongPress,           // () => void — 长按250ms不移动（详情弹窗）
    onSelect,              // () => void — 编辑模式短按
    setScrollEnabled,      // (bool) => void
    editMode,              // bool
});
// 返回:
//   pan — PanResponder (绑定到 Animated.View)
//   posState — { x, y } 当前位置
//   elevated — bool 拖拽中
//   zIdx — number 层级
//   scaleAnim — Animated.Value 拖拽缩放动画
```

**交互模型**：
- 短按 (<200ms, 无移动) → `onPress`（想法模板 / BioDetail）
- 长按 250ms 不移动 → `onLongPress`（详情弹窗）+ Heavy 震动
- 长按 200ms + 移动 >5px → 拖拽
- 拖拽时 `setScrollEnabled(false)` 锁定画布
- 坐标修正：`dx / zoomScaleRef.current` 适配缩放

### useWhiteboardLinks

计算卡片间连线的 SVG 路径：
- `getCardWidth(id)` — 根据 id 前缀判断卡片宽度
- `getLinkType(id)` — `entity_` → item, `plan_` → plan, 其他 → thought
- `makeCurvePath(x1, y1, x2, y2)` — 贝塞尔曲线，偏移量 = `min(max(|d|*0.4, 40), 200)`

### useWhiteboardRadialMenu

长按空白处弹出径向菜单：
- 3 个选项位于 72px 半径的圆上（`RADIAL_ITEMS`）
- `hitTestRadialItem` — 手指位置 → 命中哪个选项
- 返回 `{ radialMenu, highlightedKey, radialAnim, radialRef, longPressTimer, ... }`

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **引擎层依赖** | `engines/whiteboard/` 只 import `@shared/`，不 import `@features/` | ← 引擎是基础设施 |
| 🔴 P0 | **缩放修正** | 拖拽距离必须除以 `zoomScaleRef.current` | ← 缩放后拖拽位移不准 |
| 🟡 P1 | **端口坐标一致** | `getPortPositions` 返回坐标 + 卡片 `posState` = 绝对端口位置 | ← 端口位置偏移 |
| 🟡 P1 | **连线贝塞尔** | 偏移量基于方向（水平 vs 垂直）自适应 | ← 连线不自然 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改白板页面整体编排 | `mod-whiteboard` |
| 涉及拖拽手势原则 | `sys-gesture-principles` |
| 涉及连线数据（createLink/deleteLink） | `eng-relationship-graph` |
