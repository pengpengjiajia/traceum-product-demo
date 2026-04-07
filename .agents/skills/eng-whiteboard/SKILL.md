---
name: eng-whiteboard
description: 涉及白板画布或白板卡片组件修改时必须参照
---

# 白板引擎 (Whiteboard)

> **定位**：自由空间画布 — 引擎层（cards/hooks/preview）+ 产品层（WhiteboardScreen 编排）合一。
> 源码: `engines/whiteboard/`（引擎）+ `Thought/screens/WhiteboardScreen.js`（编排）

## 三种白板类型

| boardType | 真相源 | 白板角色 | 卡片组件 | 入口 |
|-----------|--------|---------|---------|------|
| `thought` | 堆=白板（双向同步） | 同一数据的二维展示 | WhiteboardCard | 堆详情页白板按钮 |
| `warehouse` | 实体列表/分类 | 分类投影，删卡只清 board_x | EntityWhiteboardCard | 仓库 HomeScreen |
| `panorama` | Plans 表（跨目标） | 全景战略投影 | PlanWhiteboardCard (compactMode) | PlanPanoramaScreen 🗺️ |

> ⚠️ `goal` 类型是遗留死代码：`VisionDetailModal` 入口已移除。`useBoardType()` L80-84 检测分支未清理，下次 /code-audit 删除。

## 铁律

### 产品层（WhiteboardScreen 编排）

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **board 绝不出现在想法瀑布流** | `ThoughtsScreen` 必须过滤 `type='board'` | ← 2026-04-07 |
| 🔴 | **单向映射：列表为真相源** | 源端删→白板自动消失（软删 `deleted_at`+查询过滤）；白板删只清 `board_x=NULL` 不影响源端 | ← 2026-04-07 |
| 🔴 | **Canvas 手势：PanResponder + Ref** | 平移/Pinch 用 PanResponder(JS线程)；位置用 ref 追踪仅手势结束 setState；禁止 RNGH GestureDetector | ← PanResponder 竞争 |
| 🔴 | **全屏沉浸 + HeaderPill** | root View 禁 paddingTop；StatusBar translucent；HeaderPill 三胶囊 h=38 | ← 画布截断 |
| 🔴 | **WhiteboardPreview 渲染三铁律** | ①禁内联骨架版 ②`overflow:hidden`必须是 fullSizeCard 直接父级 ③fullSizeCard 写死 `position:absolute,top:0,left:0` | ← 白屏 |
| 🔴 | **视口修复四层防御** | contentOffset→onLayout→梯度setTimeout→健康检查。**详见** `resources/viewport-fix.md` | ← iOS scrollTo 被吞 |
| 🟡 | **Canvas 居中 + Pinch 公式** | Pinch: `newPanX = startPanX*ratio + (focal-W/2)*(1-ratio)` | ← focal 点公式差 |
| 🟡 | **仓库白板初始化顺序** | `ensureBoardPositions→ensureSubcategoryGroups→ensureItemBoardPositions→loadAll` | ← 实体浮在框外 |
| 🟡 | **State 快照 + 保存时机** | 分组框拖拽开始 snapshot；手势结束批量写 DB，禁止拖拽中写 | ← 卡顿 |
| 🟢 | **类型检测 + 导航去重** | `useBoardType()` 先异步检测；`key: wb_${pile.id}` 避免重复打开 | — |

### 引擎层（cards / hooks）

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **引擎层依赖** | `engines/whiteboard/` 只 import `@shared/`，禁 import `@features/` | ← 引擎是基础设施 |
| 🔴 | **缩放修正** | 拖拽距离必须除以 `zoomScaleRef.current` | ← 缩放后位移不准 |
| 🔴 | **小记不生成独立白板节点** | 实体小记只在 EntityWhiteboardCard 内预览 | ← 2026-03-29 |
| 🔴 | **content 预览去 Markdown** | 内容预览必须 `stripMarkdown()`，只显示纯文字 | ← 语法符号噪音 |
| 🔴 | **连线端口固定** | 创建时确定 `source_port/target_port` 存入 DB，拖拽中禁止切换 | ← 端口跳变 |
| 🔴 | **拖拽期间连线冻结** | `handleDragMove` 仅更新 `cardPosMap.current`，禁止 setState/setLinksVersion | ← iOS 崩溃 |
| 🔴 | **拖拽结束强制刷新** | `handleDragEnd` 末尾必须 `setLinksVersion(v=>v+1)` | ← 连线不吸附 |
| 🔴 | **per-link 独立小 SVG** | 每条连线独立 `<Svg>`(仅覆盖 bounding box) + React.memo，禁全画布 absoluteFill | ← CAShapeLayer 竞争崩溃 |
| 🔴 | **useMemo 禁止副作用 DB 写** | `computedLinks` useMemo 纯计算无 DB 操作 | ← 触发写入风暴 |
| 🔴 | **re-export 同步** | 向 WhiteboardSubComponents 添加新组件时同步更新 re-export 列表 | ← import undefined |
| 🔴 | **setLinksVersion 节流≥60ms** | 连线版本号更新需节流 | ← 高频 SVG 更新崩溃 |
| 🟡 | **boardTitle 来源** | 必须用 `pile.title`，禁 `goalBoard?.title` 或 `goal.title` | ← 2026-03-29 踩坑 |
| 🟡 | **WhiteboardPreview 矢量缩放** | 被 Bounceable 包裹时必须 `shouldRasterizeIOS={true}` + `rasterizationScale={PixelRatio.get()}` | ← 文字锯齿 |

## Resources 子文件路由

| 工作场景 | 必读文件 |
|---------|---------|
| WhiteboardScreen 组件树、HeaderPill 材质、坐标变换公式 | `resources/ui-tree.md` |
| 交互行为（拖拽/分组框/连线/径向菜单） | `resources/interaction-map.md` |
| 视口 Bug 排查 / iOS scrollTo / 仓库初始化顺序 | `resources/viewport-fix.md` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `Thought/screens/WhiteboardScreen.js` | 全屏白板主体 |
| `Thought/components/BoardGroupFrame.js` | 分组框组件 |
| `engines/whiteboard/cards/WhiteboardCard.js` | 想法卡片 |
| `engines/whiteboard/cards/EntityWhiteboardCard.js` | 实体卡片 |
| `engines/whiteboard/cards/PlanWhiteboardCard.js` | 规划卡片 |
| `engines/whiteboard/cards/PortDot.js` | 连接端口点 |
| `engines/whiteboard/hooks/useCardDrag.js` | 卡片拖拽 hook |
| `engines/whiteboard/hooks/useWhiteboardLinks.js` | 连线计算 hook |
| `engines/whiteboard/hooks/useWhiteboardRadialMenu.js` | 径向菜单 hook |
| `engines/whiteboard/WhiteboardPreview.js` | 缩略图预览 |
| `engines/whiteboard/WhiteboardSubComponents.js` | 网格线+端口+菜单 |
| `Schedule/components/LinkedThoughtsSection.js` | 沉淀区（消费 WhiteboardPreview） |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 连线数据 createLink/deleteLink | `eng-relationship-graph` |
| 拖拽手势原则 | `sys-gesture-principles` |
