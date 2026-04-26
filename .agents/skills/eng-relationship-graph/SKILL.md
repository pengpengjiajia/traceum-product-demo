---
name: eng-relationship-graph
description: 涉及图谱数据查询、@提及链接同步、或可视化图谱构建修改时必须参照
---

# 关系图谱引擎 (Relationship Graph Engine)

> **定位**：应用的神经系统 — 管理所有实体间的链接关系、@提及同步、图谱可视化数据构建。
>
> **哲学锚点**：`product_philosophy.md` §2.6 图谱 — 「图谱不是一个功能页面。图谱是 App 的**操作系统**」
>
> 当前源码位于 `src/shared/database/graphNodes.js`、`src/shared/database/graphMentions.js`、`src/shared/database/graphData.js` 与 `src/shared/database/links.js`，通过 `@shared/database` barrel re-export。

## 子模块

```text
shared/database/
├── graphNodes.js    — 节点 CRUD
├── links.js         — 链接 CRUD
├── graphMentions.js — @提及同步 + 反向链接 + 实体小记查询
├── graphData.js     — 图谱数据构建 + 时间范围
├── graph.js         — 图谱 barrel export
└── index.js         — 全局数据库 barrel export
```

## API 速查表

### graphNodes.js — 节点操作

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `getOrCreateNode` | `(title, type='thought')` → node | AutocompleteInput, useBioEditor |
| `getAllPiles` | `()` → pile[] | ThoughtsScreen |
| `getAllNodes` | `(parentId?)` → node[] | ThoughtsScreen, ScheduleScreen, usePlanNavigation |
| `searchNodes` | `(query)` → result[] | AutocompleteInput, mentionSync（内部） |
| `deleteNode` | `(id)` → void | ThoughtsScreen |

`searchNodes` 做 UNION 搜索：thoughts + items + plans + stages + categories，LIMIT 20。

### links.js — 链接操作

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `createLink` | `(sourceId, sourceType, targetId, targetType, linkOrigin)` ★ **无默认值** | 底层函数，通常用工厂函数代替 |
| `createMentionLink` | `(sourceId, sourceType, targetId, targetType)` | syncMentionLinks |
| `createManualLink` | `(sourceId, sourceType, targetId, targetType)` | useItemNotes, ThoughtsScreen, items.js |
| `createWhiteboardLink` | `(sourceId, sourceType, targetId, targetType)` | WhiteboardScreen, useWhiteboardLinks |
| `createPlantLink` | `(sourceId, sourceType, targetId, targetType)` | useBioEditor.plantAs |
| `updateLinkLabel` | `(sourceId, targetId, label)` → bool | useWhiteboardLinks |
| `getEntityLinks` | `(sourceId)` → item[] | ScheduleScreen, useScheduleData |
| `getAllLinksFromSource` | `(sourceId)` → link[] | mentionSync（仅内部使用） |
| `deleteLink` | `(sourceId, targetId, targetType, linkOrigin=null)` | mentionSync（传 'mention'）, useWhiteboardLinks |

### graphMentions.js — @提及同步

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `syncMentionLinks` | `(sourceId, sourceType, content)` | useBioEditor, ThoughtsScreen, usePlanNavigation, ActionDetailModal 等（14+ refs） |
| `getBacklinks` | `(targetId)` → backlink[] | BioDetailScreen, useBioEditor, VisionDetailModal |
| `getItemManualNotes` | `(itemId)` → thought[] | useItemNotes（实体小记列表） |
| `getLinkedPlansForThought` | `(thoughtId)` → plan[] | BioDetailScreen, useBioEditor |

> ⚠️ **`getBacklinks` 只返回 `link_origin='mention'`**。手动关联小记（`manual`）需用 `getItemManualNotes`。
> 实体详情页必须同时调用两者，合并展示。

#### `syncMentionLinks` 算法流程

```
1. 正则提取所有 @Name → matches
2. 逐个 searchNodes(name) → 精确匹配标题（大小写不敏感）
3. 比对 DB 已有链接 vs 当前文本提及
4. 新增差集 → createLink(origin='mention')
5. 删除差集 → deleteLink（仅删 link_origin='mention'，保护种植/手动/系统链接）
```

> ⛔ **铁律**：只清理 `link_origin='mention'` 的链接。种植链接（`plant`）、手动链接（`manual`）、白板连线（`whiteboard`）不受影响。

### graphData.js — 图谱构建

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `getGraphData` | `()` → `{ nodes, links }` | ScheduleScreen → GraphOverlay → GraphView |
| `getGraphTimeRange` | `()` → `{ minTime, maxTime }` | GraphOverlay → GraphTimeline |
| `getNodeWithConnections` | `(nodeId, nodeType='thought')` → `{ nodes, links }` | useBioEditor → GraphView |
| `getThoughtTree` | `()` → root[] | ThoughtsScreen（树视图模式） |

#### `getGraphData` 节点数据与生命周期 (Lifespan Time Dimension)

每种实体通过 `safeSelect()` 安全查询 `created_at`。
每个节点包含字段：`id`(字符串)、`title`、`type`、`created_at`(可能 null)、`connectionCount`(连接数)、`ended_at` (生命终点，可选)。

> ✨ **时间维度与迭代切换（Time Dimension Swapping）**：
> 关系图谱不仅是空间拓扑，更是 4D 时间投影。当实体发生**告别**或**迭代（继任）**时：
> 1. `graphBuilder` 会解析 `basic_properties` 中的告别日期，或提取 `link_origin='system'`（迭代系统链接）的精确 `created_at` 作为前任实体的 `ended_at`。
> 2. **GraphOverlay 实时滤膜** 会根据时间轴的 `rangeEnd` 匹配节点的 `[created_at, ended_at]` 区间。
> 3. 当时间游标拨到“告别/迭代瞬间”之后，前任实体节点（`ended_at < rangeEnd`）会**优雅谢幕（隐藏）**，而它的继任者（新 `created_at`）会无缝接力出现，实现极致的时间切片游历。

> ⚠️ **时间过滤不在 DB 层完成**：GraphOverlay 通过 `useMemo` 在 JS 内存中按 `created_at` 和 `ended_at` 实时过滤节点/链接（零延迟，支持拖拽时流畅更新）。

#### `getGraphData` 聚合 6 类边

| 来源 | 描述 |
|------|------|
| A: links 表 | @提及/手动/系统链接 |
| B: plans.parent_id | 目标→行动层级 |
| B2: stages.plan_id | 目标→阶段 |
| B3: plans.stage_id | 阶段→项目 |
| C: habit_items | 习惯→实体关联 |
| D: categories.parent_id | 分类层级 |
| E: items.category_id | 实体→分类归属 |

每个节点附带 `connectionCount` 字段供可视化节点缩放。
每条边在 JS 图谱数据中附带 `link_origin`（DB links 来源才有）、`relation_kind`、`weight`、`created_at` 元数据；当前 UI 不按这些字段改变颜色或线型，先用于语义保真和后续布局/过滤扩展。
图谱数据 helper 必须保留在 `src/shared/database/graphData.helpers.ts`，并导出 `GraphNode` / `GraphLink` 类型；新增关系来源或节点字段时，先扩展该 TS 边界，再接入 `graphData.js` 查询聚合。

#### `getGraphTimeRange` — 时间范围查询

逐表单独查询 `MIN/MAX(created_at)`，每张表独立 try-catch（缺 `created_at` 列的表自动跳过）。
无有效数据时返回 `{ minTime: 一年前, maxTime: 当前 }`。

#### `getNodeWithConnections` — BFS 展开

从单节点出发 BFS 遍历整个连通分量，聚合同样 6 类边。
返回子图 `{ nodes, links }`，每个节点标注 `isCenter: true/false`。

## 可视化组件

### GraphView (`shared/components/charts/GraphView.js`, 674行)

基于 **WebView + HTML5 Canvas** 的 D3 力导向图：
- d3-force 精简版内嵌（离线可用）
- 三环布局：半径仍由节点类型决定，连通分量只占用圆周扇区，让相连节点在同一方向聚拢但不破坏内中外三层语义
- 时间切片刷新会缓存节点角度和相机状态：节点随时间轴消失后再出现，应回到原扇区方向，拖动时间轴不得重置缩放/平移
- 节点颜色：统一 #3C3C43 图标灰（无彩色区分，通过图标形状识别类型）
- 节点点击通过 `postMessage` 回传给 RN
- 所有 `GraphView` 实例必须传入 `onNodePress`，节点点击必须可跳转；禁止出现只展示、不可点击跳转的关系图谱
- 数据注入：`useEffect([graphDataJson])` → `injectJavaScript` → `initGraph()`

> ⚠️ `initGraph()` 会完整重建力模拟，频繁调用（如时间轴快速拖拽）可能导致节点位置跳动。

### GraphTimeline (`shared/components/charts/GraphTimeline.js`, ~230行)

极简可折叠时间轴：
- **折叠态**：顶部居中 36×4px 横线提示条（iOS 风格 dash），点击展开
- **展开态**：居中 220px 短轨道 + 靛蓝色活跃段 + 两个白色珍珠触控点 + 日期标签
- 拖拽左/右点调节起止时间 → `onRangeChange(startTime, endTime)` 实时回调
- spring 弹性折叠动画 + haptic 反馈

### GraphOverlay (`features/Schedule/components/GraphOverlay.js`, ~195行)

全屏关系图谱覆盖层，由 `DaseinView` 下拉手势激活：
- 壁纸背景 + 毛玻璃层
- `useMemo` 内存实时过滤：按时间范围过滤节点和链接，零 DB 调用
- 浮动关闭按钮

### 节点点击导航 (`useOverlayGesture.handleGraphNodePress`)

| 节点类型 | 跳转目标 |
|---------|---------|
| `thought` / `diary` | 从 DB 查整行 → `BioDetail` |
| `item` | `getItem(id)` → `AddItem` |
| `habit` / `goal` / `project` | 本地 `plans` 或 DB 查表 → `PlanDetail` 弹窗 |
| `stage` | 查找父级目标 → `PlanDetail` |
| `category` | 获取分类专属白板 → `Whiteboard` 页面 |

BioDetail 迷你图谱必须复用同一覆盖范围：点击 thought/diary → `BioDetail`，item → `AddItem`，habit/goal/project/stage → `Schedule` 并打开对应规划详情，category → `Whiteboard`。所有跳转前必须先从 DB 水合完整实体数据。

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **引擎层依赖** | `engines/graph/` 只能 import `@shared/`，绝不 import `@features/` | ← 引擎是基础设施 |
| 🔴 P0 | **link_origin 保护** | 删除只清理 `mention` 来源，永不误删 plant/manual/whiteboard 链接。`deleteLink` 必须传 `linkOrigin='mention'` | ← 误删种植链接 |
| 🔴 P0 | **createLink 禁止默认 linkOrigin** | `createLink` 无默认值，必须显式传入。高频场景用工厂函数 `createMentionLink` / `createManualLink` / `createWhiteboardLink` / `createPlantLink` | ← 默认 'mention' 污染 getBacklinks 2026-04-02 |
| 🔴 P0 | **link_origin 值域** | 合法值：`mention` / `manual` / `plant` / `whiteboard` / `upgrade` / `system` / `auto_goal_project` / `unknown`。其他值禁止使用 | ← 2026-04-02 |
| 🔴 P0 | **target_type 不编码关系语义** | target_type 只表示目标实体类型（item/thought/plan/...）。禁止使用 `item_manual` 等混合值。关系语义通过 link_origin 区分 | ← item_manual 消除 2026-04-02 |
| 🔴 P0 | **内容保存必同步** | 所有支持编辑内容的组件保存后必须调 `syncMentionLinks(id, type, content)` | ← 遗漏导致@提及不生效 |
| 🔴 P0 | **节点 ID 必须字符串** | 所有节点 `id` 使用 `String(id)` 统一为字符串，`addLink` 会验证两端节点存在 | ← ID 类型不一致导致边丢失 |
| 🟡 P1 | **mentionSync 幂等** | 多次调用同内容结果相同，不会重复创建链接 | ← 重复链接 |
| 🟡 P1 | **去重** | `getGraphData`/`getNodeWithConnections` 用 `key|reverseKey` Set 去重 | ← 重复边 |
| 🟡 P1 | **safeSelect 防护** | `getGraphData`/`getGraphTimeRange` 对每个表独立 try-catch，缺 `created_at` 列不崩溃 | ← 旧数据库兼容 |
| 🟢 P2 | **空标题过滤** | 过滤 `title IS NULL OR title = '' OR title = '无题'` 的 thought | ← 无意义节点 |
| 🔴 P0 | **所有图谱节点必须可点击跳转** | 每个 `GraphView` 实例必须提供 `onNodePress`。覆盖类型：thought/diary、item、habit/goal/project、stage、category。禁止只展示不可跳转的关系图谱 | ← BioDetail 迷你图谱漏传 onNodePress |
| 🔴 P0 | **图谱节点导航必先水合** | 跳转 AddItem/BioDetail/规划详情/Whiteboard 前，必须先从 DB 获取完整实体数据（`getItem(id)` / `getThought(id)` / `getPlanById(id)` / `getStageById(id)` / board registry）。禁止只传 `nodeId`。同时必须提供 `onSave` 回调（item 用 `updateItemDB`）确保编辑可持久化 | ← 直传 nodeId 导致空白详情页 |
| 🔴 P0 | **@mention 创建 item → 仓库未分类根记录** | `getOrCreateNode(title,'item')` 必须直接写入仓库系统「未分类」真实记录 `category_id = 'cat_warehouse_uncategorized'`，并记录 `uncategorized_since = Date.now()`；禁止再下钻到子分类，也禁止写 `NULL` | ← 2026-04-17 |
| 🔴 P0 | **@mention 创建 item → status = NULL** | `getOrCreateNode` 新建实体时 `status` 必须为 `NULL`，不预设「正在使用」。用户在编辑模式下手动添加状态。与通过 FAB 新建实体的默认行为一致 | ← 2026-03-28 |
| 🔴 P0 | **查询端 link_origin 必须与写入端对齐** | 写入时用哪个 `link_origin`，查询时必须用同一个值。`getBacklinks` 只查 `mention`，不可用于加载 `manual` 小记。加载实体小记必须用 `getItemManualNotes`(`manual`)。**禁止凭函数名推测其过滤条件** | ← 实体小记消失 2026-04-02 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------| 
| 修改 @提及后的用户界面交互 | `mod-thought-editor` |
| 修改白板连线 UI | `eng-whiteboard` |
| 修改图谱可视化页面 | `mod-thought-editor`（BioDetailScreen GraphView） |
| 修改图谱下拉手势 | `sys-gesture-principles`（useOverlayGesture 阈值/弹簧参数） |

## 关键文件

| 文件 | 职责 |
|------|------|
| `shared/database/graphNodes.js` | 节点 CRUD（跨 thoughts + items 表） |
| `shared/database/links.js` | 链接 CRUD |
| `shared/database/graphMentions.js` | @提及同步 + 反向链接 |
| `shared/database/graphData.js` | 全量图谱数据 + 时间范围查询 + BFS 展开 + 想法树 |
| `shared/database/graph.js` | re-export proxy（3 行） |
| `shared/database/index.js` | barrel export 入口 |
| `shared/components/charts/GraphView.js` | D3 Canvas 力导向图可视化 |
| `shared/components/charts/GraphTimeline.js` | 极简时间轴控件（可折叠） |
| `features/Schedule/components/GraphOverlay.js` | 全屏图谱覆盖层 + 内存实时过滤 |
| `features/Schedule/hooks/useOverlayGesture.js` | 图谱下拉手势 + 节点点击导航 |

## 核查清单

- [ ] 🔴 `engines/graph/` 没有 import `@features/`？
- [ ] 🔴 `deleteLink` 传了 `linkOrigin='mention'` 保护非提及链接？
- [ ] 🔴 内容保存后调用了 `syncMentionLinks`？
- [ ] 🔴 所有节点 ID 使用 `String(id)` 统一为字符串？
- [ ] 🔴 图谱节点跳转前水合了完整实体数据？
- [ ] 🔴 所有 `GraphView` 实例都传了 `onNodePress`？
- [ ] 🟡 `getGraphData` 边去重用了 `key|reverseKey` Set？
- [ ] 🟡 `safeSelect` 对每表独立 try-catch？
- [ ] 🔴 加载实体小记用 `getItemManualNotes` 而非 `getBacklinks`？
- [ ] 🔴 新查询函数的 WHERE link_origin 与写入端 createXxxLink 工厂函数对齐？
