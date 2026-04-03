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
│   ├── WhiteboardCard.js         (164行) — 想法卡片
│   ├── PlanWhiteboardCard.js     (211行) — 规划卡片
│   ├── EntityWhiteboardCard.js   (196行) — 实体卡片
│   └── PortDot.js                (93行)  — 连接端口点
├── hooks/
│   ├── useCardDrag.js            (183行) — 卡片拖拽
│   ├── useWhiteboardLinks.js     (127行) — 连线几何
│   └── useWhiteboardRadialMenu.js (232行) — 径向菜单
├── WhiteboardPreview.js          (271行) — 缩略图预览
├── WhiteboardSubComponents.js    (219行) — 网格线+端口+菜单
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

### PlanWhiteboardCard 内容预览规范

> **哲学**：白板是「结构层」，卡片应是「碎片」而非「标签」。内容预览让白板从拓扑图升级为思维画布。

```
┌──────────────────────┐
│ ▮▮▮▮ 顶部色带          │  ← config.color
│ 🎯 行动               │  ← 类型标签 (icon + label)
│ 标题文字 (2行截断)      │  ← title, NotoSerif 14px
│                      │
│ 内容预览文字 (2行截断)  │  ← content, 系统字体 11px, text3 色
│                      │
│ [状态/进度]            │  ← 类型差异化区块 (可选)
└──────────────────────┘
```

**渲染规则**：
| 字段 | 条件 | 样式 |
|------|------|------|
| `content` 预览 | `item.content` 非空 | `fontSize: 11`, `color: text3`, `numberOfLines: 2`, `lineHeight: 15` |
| 进度条 | `planType === 'project'` 且有 `progress` 字段 | 高度 3px, 圆角, 底色 `config.color+'15'`, 填充 `config.color` |
| 状态徽章 | `status !== 'todo'` 且 `status` 非空 | 保持现有逻辑 |

**铁律**：
- 🔴 P0: `content` 预览必须去除 Markdown 语法标记（`#``*``-``@` 等），只显示纯文字
- 🟡 P1: 卡片高度变化通过现有 `onHeightChange` 回调自动通知连线系统，无需额外处理

### EntityWhiteboardCard 内容预览规范（2026-03-29 确立）

> **哲学**：实体小记属于「物的私属记忆」，不作为独立白板节点存在。白板只呈现实体主卡，卡片内展示最近一条小记预览，提供信息密度而不产生新节点。

```
┌─────────────────────────┐
│ ▮▮▮▮ 顶部色带（状态色）  │  ← 状态颜色（正在使用/冷落期/告别）
│ 📦 实体标题 (2行截断)    │  ← title, 14px
│                         │
│ 最近小记预览文字...       │  ← 最新一条 biography 小记，2行截断，浅色
│                         │
│ [正在使用] · 12天前      │  ← 状态徽章 + 最近更新时间
└─────────────────────────┘
```

**渲染规则**：
| 字段 | 条件 | 样式 |
|------|------|------|
| 最近小记预览 | `latestNote.content` 非空 | `fontSize: 11`, `color: text3（rgba(0,0,0,0.4)）`, `numberOfLines: 2`, `lineHeight: 15` |
| 状态徽章 | `status` 非空 | 状态色背景小胶囊 |
| 最近更新 | `latestNote.created_at` 非空 | `fontSize: 10`, `color: text3`, 相对时间（X天前） |

**铁律**：
- 🔴 P0: **小记不生成独立白板卡片** — 实体小记永远不出现为白板上的独立节点，只在实体主卡内预览
- 🔴 P0: 预览文字必须去除 Markdown 标记（stripMarkdown）
- 🟡 P1: `latestNote` 为空时只显示状态徽章，无需留空白占位
- 🟡 P1: 点击卡片仍然只打开实体详情（`navigate('AddItem', { item })`），不打开小记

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
const WhiteboardPreview = React.memo(({ cards, groups, onPress, boardTitle }) => { ... })
// 缩略图：无交互画布，等比缩放展示，点击进入全屏
```

**Props API**

| Prop | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `cards` | `Array` | `[]` | 卡片数据：`{id, title, content, board_x, board_y, color?, date?}` |
| `groups` | `Array` | `[]` | 分组框数据：`{id, title, x, y, width, height}` |
| `onPress` | `() => void` | — | 点击进入空白白板全屏 |
| `boardTitle` | `string` | `'我的白板'` | 右下角胶囊徽章显示的白板名称 |

> **`boardTitle` 数据来源铁律（2026-03-29 踩坑）**
>
> - 正确来源：`pile.title`（`pinnedPiles` 数组元素的 `title` 字段）
> - 禁止：`goalBoard?.title`（board 对象 title 有时为空）
> - 禁止：`goal.title`（`goal` prop 实际是 `tab.goalData` 子对象，无 `title` 字段）
>
> 真正的调用点：`LinkedThoughtsSection.js`（不是 `DaseinView.js` 的 `PanoramaGoalCard`）
>
> ```jsx
> <WhiteboardPreview
>     cards={pile.recentChildren || []}
>     groups={[]}
>     boardTitle={pile.title}   // 必须传，缺少则退到默认值我的白板
>     onPress={() => handleOpenPile(pile)}
>     // 铁律：禁止传 onCardPress，该 prop 已删除
> />
> ```

> **胶囊徽章规格**（右下角，勿改为全宽底栏）：
> - 毛玻璃背景：isDark ? rgba(60,60,67,0.85) : rgba(255,255,255,0.92)
> - borderRadius: 16，paddingHorizontal: 12，paddingVertical: 6
> - 左侧 easel-outline(size=11) + 右侧 boardTitle（fontSize=10, fontWeight=600）
> - N 张卡片 数字已删除，不允许复原

> **渲染铁律（iOS 矢量字体抗锯齿与缩放抖动约束）**：
> WhiteboardPreview 内部的每一个卡片都是通过 `transform: [{ scale }]` 实现缩略的。当它被 `Bounceable` 包裹并在点击时触发二次缩放时，iOS CoreAnimation 会对深层嵌套的矢量文字执行极差的亚像素对齐补帧，导致文字出现剧烈抖动和锯齿马赛克。
>
> **必需的补丁**：
> 1. 必须在内容包裹层（`<View style={{flex:1, overflow:'hidden'...}}>`）上添加 `shouldRasterizeIOS={true}` 和 `rasterizationScale={PixelRatio.get()}`。
> 2. 利用原生硬件缓存，在动画触白前将结构打平为 Retina 级别的静态位图供缩放使用。
> 3. 外层 `Bounceable` 的 `shadow` 必须留在 `style`，而 `backgroundColor` 必须传入 `contentStyle`，以保证卡片整体完美缩放，不留底层白框。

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

**连线端口模型（2026-04-02 重构）**：
- 连线创建时确定 `source_port` / `target_port`（`top`|`bottom`|`left`|`right`），存入 links 表
- 渲染时直接 `getPortPositions(w,h)[port]` + 卡片位置 = 绝对坐标，不再每帧遍历 4×4 端口对
- 存量数据（无 port 字段）首次加载时 fallback 到 `getNearestPorts` 计算一次，回写 DB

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
| 🔴 P0 | **小记不生成独立白板节点** | 实体小记永远不出现为白板上的独立节点；小记信息展示在 `EntityWhiteboardCard` 内部预览区域 | ← 2026-03-29 |
| 🔴 P0 | **连线端口固定** | 创建时用 `bestPorts` O(1) 方向判定存入 `source_port`/`target_port`；渲染用 `portXY` switch 计算坐标；拖拽中禁止切换端口 | ← 动态切换 = 端口跳变 |
| 🔴 P0 | **拖拽期间连线冻结** | `handleDragMove` 中仅更新 `cardPosMap.current`，禁止调用任何 `setState`/`setLinksVersion`；连线位置在拖拽结束（`handleDragEnd`）时一次性吸附 | ← SVG Bridge 每帧更新 = iOS 崩溃 |
| 🔴 P0 | **useMemo 禁止副作用 DB 写** | `computedLinks` useMemo 中禁止调用任何异步 DB 写；纯计算函数，无副作用 | ← 每次 linksVersion 变化触发 N 条 DB 写入风暴 |
| 🔴 P0 | **拖拽结束强制刷新** | `handleDragEnd`/`handleEntityDragEnd`/`handlePlanDragEnd` 末尾必须调用 `setLinksVersion(v=>v+1)` 使连线吸附到最终位置 | ← 拖拽期间冻结必须配套结束刷新 |
| 🔴 P0 | **per-link 独立小 SVG** | 每条连线渲染为独立 `<Svg>` 组件（仅覆盖自身 bounding box），禁止用全画布 `<Svg style={absoluteFill}>`；用 `React.memo` 阻止未变化连线重渲染 | ← 全画布 3000×3000 CAShapeLayer 与 PanResponder 线程竞争导致崩溃 |
| 🔴 P0 | **re-export 同步** | 向 `@engines/whiteboard/WhiteboardSubComponents.js` 添加新组件时，必须同步更新 `features/Thought/screens/WhiteboardSubComponents.js` 的 re-export 列表 | ← 漏加导致 import undefined，运行时崩溃 |
| 🟡 P1 | **连线贝塞尔** | 偏移量基于方向（水平 vs 垂直）自适应 | ← 连线不自然 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改白板页面整体编排 | `mod-whiteboard` |
| 涉及拖拽手势原则 | `sys-gesture-principles` |
| 涉及连线数据（createLink/deleteLink） | `eng-relationship-graph` |

## 核查清单

- [ ] 🔴 `engines/whiteboard/` 没有 import `@features/`？
- [ ] 🔴 拖拽距离除以了 `zoomScaleRef.current`？
- [ ] 🔴 内容预览已去除 Markdown 语法标记（stripMarkdown）？
- [ ] 🟡 `getPortPositions` 返回坐标与实际卡片 `posState` 一致？
- [ ] 🟡 连线贝塞尔偏移量按方向自适应？
