---
name: eng-relationship-graph
description: 涉及图谱数据查询、@提及链接同步、可视化图谱构建修改，或询问图谱引擎是否可收尾、可发布、可上架时必须参照
---

# 关系图谱引擎 (Relationship Graph Engine)

> **定位**：应用的神经系统 — 管理所有实体间的链接关系、@提及同步、图谱可视化数据构建。
>
> **哲学锚点**：`product_philosophy.md` §2.6 图谱 — 「图谱不是一个功能页面。图谱是 App 的**操作系统**」
> **收尾判断**：凡是询问本引擎是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。
>
> 当前源码位于 `src/shared/database/graphNodes.ts`、`src/shared/database/graphMentions.ts`、`src/shared/database/mentionParser.ts`、`src/shared/database/links.ts`、`src/shared/database/relationshipTypes.ts`、`src/shared/database/graphData.js`，通过 `@shared/database` barrel re-export。

## 子模块

```text
shared/database/
├── relationshipTypes.ts — 双链/反链/节点查询类型合同
├── graphNodes.ts        — 节点 CRUD
├── links.ts             — 链接 CRUD
├── graphMentions.ts     — @提及同步 + 反向链接 + 实体小记查询
├── mentionParser.ts     — @提及标题解析唯一真相源
├── graphData.js         — 图谱数据构建 + 时间范围
├── graph.js             — 图谱 barrel export
└── index.js             — 全局数据库 barrel export
```

## API 速查表

### relationshipTypes.ts — 双链类型合同

| 类型 | 约束 |
|------|------|
| `LinkOrigin` | 只能是 `mention/manual/plant/whiteboard/upgrade/system/auto_goal_project/unknown` |
| `LinkEntityType` | 只能表达实体类型，不表达关系语义 |
| `LinkRecord` | `links` 表行边界，`source_id/target_id` 在读写层统一字符串化 |
| `BacklinkRecord` | `getBacklinks` / `getItemManualNotes` 的共享返回边界 |

新增关系来源或节点类型必须先扩展 `relationshipTypes.ts`，再更新 `scripts/check_database_type_boundaries.js`，禁止只在调用点散落字符串。

### graphNodes.ts — 节点操作

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `getOrCreateNode` | `(title, type='thought')` → node | AutocompleteInput, useBioEditor |
| `getAllPiles` | `()` → pile[] | ThoughtsScreen |
| `getAllNodes` | `(parentId?)` → node[] | ThoughtsScreen, ScheduleScreen, usePlanNavigation |
| `searchNodes` | `(query)` → result[] | AutocompleteInput, mentionSync（内部） |
| `deleteNode` | `(id)` → void | ThoughtsScreen |

`searchNodes` 做 UNION 搜索：thoughts + items + plans + stages + categories；不得先用 DB `LIMIT 20` 截断，再展示 @候选。必须先拿到跨类型候选，再按精确匹配 / 前缀匹配 / 包含匹配 / 类型优先级排序，最后在 JS 侧截取展示量，避免普通想法标题把实体、长期目标、阶段、项目、行动、分类挤掉。

### links.ts — 链接操作

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `createLink` | `(sourceId, sourceType, targetId, targetType, linkOrigin)` ★ **无默认值** | 底层函数，通常用工厂函数代替 |
| `createMentionLink` | `(sourceId, sourceType, targetId, targetType)` | syncMentionLinks |
| `createManualLink` | `(sourceId, sourceType, targetId, targetType)` | useItemNotes, ThoughtsScreen, items.js |
| `createWhiteboardLink` | `(sourceId, sourceType, targetId, targetType)` | WhiteboardScreen, useWhiteboardLinks |
| `createPlantLink` | `(sourceId, sourceType, targetId, targetType)` | SchedulePlanDetail 新建确认后 |
| `updateLinkLabel` | `(sourceId, targetId, label, linkOrigin?)` → bool | useWhiteboardLinks（必须传 `whiteboard`） |
| `getEntityLinks` | `(sourceId)` → item[] | 历史兼容；行动打卡不得使用 |
| `getAllLinksFromSource` | `(sourceId)` → link[] | mentionSync（仅内部使用） |
| `deleteLink` | `(sourceId, targetId, targetType, linkOrigin=null)` | mentionSync（传 'mention'）, useWhiteboardLinks |

### graphMentions.ts — @提及同步

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `syncMentionLinks` | `(sourceId, sourceType, content)` | useBioEditor, ThoughtsScreen, usePlanNavigation, ActionDetailModal 等（14+ refs） |
| `getBacklinks` | `(targetId, targetType?)` → backlink[] | BioDetailScreen, useBioEditor, VisionDetailModal |
| `getItemManualNotes` | `(itemId)` → thought[] | useItemNotes（实体小记列表） |
| `getLinkedPlansForThought` | `(thoughtId)` → plan[] | BioDetailScreen, useBioEditor |

> ⚠️ **`getBacklinks` 只返回 `link_origin='mention'`**。手动关联小记（`manual`）需用 `getItemManualNotes`。
> 实体详情页必须同时调用两者，但只能并列分区展示：`getItemManualNotes` 进入“实体小记”，`getBacklinks(itemId, "item")` 进入“被提及”。禁止把 mention 反链合入实体小记列表；同一 thought 同时存在 manual 与 mention 时，manual 归属优先，被提及中要过滤掉它。
> `plant` 链接只表示“源想法复制生成了某个规划节点”。关系图谱可显示这条边，但生命周期仍由两端各自拥有：删除规划不能级联删除源想法，删除源想法也不能把规划当成同一对象迁移处理。

#### `syncMentionLinks` 算法流程

```
1. `mentionParser.extractMentionTitles(content)` 提取所有有边界的 @Name / `@[Name]` / `@[[Name]]`
2. 逐个 searchNodes(name) → 精确匹配标题（大小写不敏感）
3. 比对 DB 已有链接 vs 当前文本提及
4. 新增差集 → createLink(origin='mention')
5. 删除差集 → deleteLink（仅删 link_origin='mention'，保护建立规划/手动/系统链接）
```

> ⛔ **铁律**：只清理 `link_origin='mention'` 的链接。建立规划链接（`plant`）、手动链接（`manual`）、白板连线（`whiteboard`）不受影响。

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

> ✨ **时间维度与旧物/接替切换（Point-in-Time Snapshot）**：
> 关系图谱不仅是空间拓扑，更是 4D 时间投影。实体发生**告别**后称为「旧物」；新实体只表达为「接替」，禁止再用「继任」作为用户可见命名。
> 1. `graphBuilder` 会解析 `basic_properties` 中的「告别日期」，或提取 `link_origin='system'`（接替系统链接）的精确 `created_at` 作为旧物的 `ended_at`。
> 2. **GraphOverlay 实时滤膜** 不渲染全历史并集，而是以双端时间窗口 `[rangeStart, rangeEnd]` 过滤图谱，并以右端点 `rangeEnd` 作为生命周期快照时间：节点满足 `rangeStart <= created_at <= rangeEnd` 且 `ended_at == null || rangeEnd < ended_at` 才显示；无时间戳节点作为旧数据兼容保留。
> 3. 默认打开图谱时必须以最新有效图谱时间点为标准：最新时间点是什么实体，就显示什么节点；已告别旧物不得继续作为当前未分类实体节点出现。
> 4. 链接同样按时间窗口过滤：两端节点存在，且 `link.created_at == null || rangeStart <= link.created_at <= rangeEnd` 才显示；无时间戳结构边仅要求两端节点存在。

> ⚠️ **时间过滤不在 DB 层完成**：GraphOverlay 通过 `useMemo` 在 JS 内存中按 `rangeStart/rangeEnd`、`created_at`、`ended_at` 和 `link.created_at` 实时过滤节点/链接（零延迟，支持拖拽时流畅更新）。
> `getGraphTimeRange` 的左端必须来自第一个**有效图谱节点**时间，禁止被 `0`、1970 epoch、秒/毫秒混用或系统种子分类污染；`links.created_at` 和旧物「告别日期」只参与事件范围和右端最新时间。默认图谱的 `rangeEnd=maxTime` 代表最新有效图谱时间，而不是墙钟当前时间。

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

每个节点附带 `connectionCount` 字段供连接状态兼容和辅助判断；节点半径、透明度和明暗不得由连接数量驱动。
每条边在 JS 图谱数据中附带 `link_origin`（DB links 来源才有）、`relation_kind`、`weight`、`created_at` 元数据；当前 UI 不按这些字段改变颜色或线型，先用于语义保真和后续布局/过滤扩展。
图谱数据 helper 必须保留在 `src/shared/database/graphData.helpers.ts`，并导出 `GraphNode` / `GraphLink` 类型；新增关系来源或节点字段时，先扩展该 TS 边界，再接入 `graphData.js` 查询聚合。

#### `getGraphTimeRange` — 时间范围查询

逐表单独查询有效 `created_at` 列表，每张表独立 try-catch（缺 `created_at` 列的表自动跳过）。
时间戳必须先通过 `normalizeGraphTimestamp` 清洗：`NULL`、空值、`<=0`、1970 epoch、早于 2000-01-01 的占位值均视为无效；秒级时间戳必须转换为毫秒。
`minTime` 必须取第一个有效节点时间（thought/item/plan/stage/category），不得直接使用 SQL `MIN(created_at)`；若没有任何有效节点时间，才允许回退到事件时间（links/告别日期）。
`maxTime` 取最新有效图谱时间（节点、关系、告别日期），不得强行拉到 `Date.now()`，避免时间轴右端超出真实图谱。
无有效数据时返回 `{ minTime: 一年前, maxTime: 当前 }`。

#### `getNodeWithConnections` — BFS 展开

从单节点出发 BFS 遍历整个连通分量，聚合同样 6 类边。
返回子图 `{ nodes, links }`，每个节点标注 `isCenter: true/false`。

## 可视化组件

### GraphView (`shared/components/charts/GraphView.js` + `graphViewHtml.js`)

基于 **WebView + HTML5 Canvas** 的 D3 力导向图：
- d3-force 精简版内嵌（离线可用）
- 同心环布局：规划（goal/project/habit/stage）是中心核心；想法（thought/diary）是第一环；实体/分类（item/category）统一在实体环，未分类实体也归入实体环，不再放到更外层。内层可按连通分量聚拢，外层实体/分类环必须做全环均匀化，并通过软角度牵引保持分散，禁止硬锁坐标或堆在一段弧上
- 初始布局必须做防纠缠：连通分量扇区权重要考虑最大环内密度；规划核心同环节点优先按 `plan_parent/stage_parent/stage_project/auto_goal_project` 层级顺序排布，并使用更大的核心角距、更弱的父子角度吸附和软角度牵引，避免 goal/stage/project 在力模拟后重新挤成一团或穿插；核心层级顺序不得被布局缓存覆盖；跨环节点必须先按已放置邻居的角度排序并轻牵引，外层实体/分类环均匀化时必须保留原始锚点方向，外环确定后想法环还要反向参考外层连接点做二次轻锚定，避免同一组关系被排到相反方向造成直线交叉；同一节点连向多个同环目标时必须做稳定 fan-out；外层实体/分类环要在 fan-out 后按 ring 全环均匀分布；每个环内要保留最小角距，避免多条线无必要地压成一条。所有关系线统一使用直线，减少交叉只能通过初始节点分布、角度排序、扇区分配和力模拟处理，禁止为了掩盖布局问题改成曲线。
- 时间切片刷新会缓存节点角度和相机状态：节点随时间轴消失后再出现，应回到原扇区方向，拖动时间轴不得重置缩放/平移
- 布局缓存只能作为方向偏好，不能覆盖防纠缠结果；如果缓存角度造成节点/线明显重叠，新的扇区密度、fan-out 和最小角距优先
- 节点色板：使用既定原色板，不随意重设计；规划核心（goal/project/habit/stage）为 `#5C8EBC`，想法（thought/diary）为 `#8E9EAB`，实体/分类（item/category）为 `#E07A5F`，默认兜底为 `#999999`。色彩只表达环层/类型语义，禁止引入新的业务状态色。
- 节点内部不得绘制无语义小圆点、内侧高光点或类似状态标记；如果视觉元素看起来像标记，它就必须有明确数据语义，否则删除。
- 节点尺寸以统一基础半径为准，只允许结构锚点小幅放大：普通节点 `2.8`，一级分类标题 `3.6`，二级分类标题 `3.4`，三级分类标题 `3.2`，更深层分类回到普通节点 `2.8`，长期目标 `3.6`，项目 `3.2`，阶段 `3.4`。`connectionCount` 禁止参与半径、透明度或明暗计算。分类层级主要通过位置表达：一级分类在第二环内略外，二级分类比一级更内，深层继续向内收。外层实体/分类节点按各自 ring 初始化均匀铺满圆周，后续必须和内层一样参与力模拟，只允许软角度牵引，不得硬锁为静态装饰环。
- 节点点击通过 `postMessage` 回传给 RN
- 所有 `GraphView` 实例必须传入 `onNodePress`，节点点击必须可跳转；禁止出现只展示、不可点击跳转的关系图谱
- 数据注入：`useEffect([graphDataJson])` → `injectJavaScript` → `initGraph()`

> ⚠️ `initGraph()` 会完整重建力模拟，频繁调用（如时间轴快速拖拽）可能导致节点位置跳动。

### GraphTimeline (`shared/components/charts/GraphTimeline.js`, ~230行)

极简可折叠时间轴：
- **折叠态**：顶部居中 36×4px 横线提示条（iOS 风格 dash），点击展开
- **展开态**：居中短轨道 + 高亮选区 + 左右两个时间端点 + 两个日期标签
- 图谱是“时间窗口 + 右端生命周期快照”：`GraphTimeline` 必须暴露 `startTime/endTime/onRangeChange` 双端点 API，禁止改成单点游标
- 原始交互分工必须保持清晰：折叠态 dash 点击展开；展开态只有左右端点热区负责拖动时间范围；点击轨道空白区/高亮线中段必须收回时间条，禁止顺手移动最近端点
- 两个端点都必须支持拖动，触摸热区不小于 56px；空轨道点击收回必须有 >5px 位移守卫，滑动/拖拽不能误触发收回；日期标签接近时必须错层避免重叠
- spring 弹性折叠动画 + haptic 反馈

### GraphOverlay (`features/Schedule/components/GraphOverlay.js`, ~195行)

全屏关系图谱覆盖层，由 `DaseinView` 下拉手势激活：
- 壁纸背景 + 毛玻璃层
- `useMemo` 内存实时过滤：按时间范围过滤节点和链接，零 DB 调用
- 浮动关闭按钮
- 右上浮动关闭按钮是返回主界面的最高优先级触点，必须明确高于 `GraphTimeline` 和 `GraphView/WebView` 的触摸层级；按钮位置保持在顶部视觉带内，默认中心线与折叠时间条的灰色 dash 对齐，不得被时间轴透明区域拦截

### 节点点击导航 (`useGraphNodeNavigation`)

| 节点类型 | 跳转目标 |
|---------|---------|
| `thought` / `diary` | 从 DB 查整行 → `BioDetail` |
| `item` | `getItem(id)` → `AddItem` |
| `habit` / `goal` / `project` | 本地 `plans` 或 DB 查表 → `PlanDetail` 弹窗 |
| `stage` | 查找父级目标 → `PlanDetail` |
| `category` | 获取分类专属白板 → `Whiteboard` 页面 |

BioDetail 迷你图谱必须复用同一覆盖范围：点击 thought/diary → `BioDetail`，item → `AddItem`，habit/goal/project/stage → `Schedule` 并打开对应规划详情，category → `Whiteboard`。所有跳转前必须先从 DB 水合完整实体数据。

全屏关系图谱是导航来源上下文：从 GraphOverlay 点击节点进入任何可返回详情页时，禁止先关闭图谱；目标页应作为 stack/detail/modal 覆盖在仍打开的图谱之上，返回时必须回到关系图谱，而不是回到首页。栈页面路由参数必须带 `source: "relationshipGraph"` 与 `returnToGraph: true`，同名详情页用 `navigation.push()` 保留返回栈。

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **引擎层依赖** | `engines/graph/` 只能 import `@shared/`，绝不 import `@features/` | ← 引擎是基础设施 |
| 🔴 P0 | **link_origin 保护** | 删除只清理 `mention` 来源，永不误删 plant/manual/whiteboard 链接。`deleteLink` 必须传 `linkOrigin='mention'` | ← 误删建立规划链接 |
| 🔴 P0 | **mention 与 manual 可并存** | `syncMentionLinks` 判断“已存在”时必须限定 `link_origin='mention'`；已有 manual/plant/whiteboard 链接不能阻止创建 mention 链接 | ← 反链只查 mention |
| 🔴 P0 | **createLink 禁止默认 linkOrigin** | `createLink` 无默认值，必须显式传入。高频场景用工厂函数 `createMentionLink` / `createManualLink` / `createWhiteboardLink` / `createPlantLink` | ← 默认 'mention' 污染 getBacklinks 2026-04-02 |
| 🔴 P0 | **link_origin 值域** | 合法值：`mention` / `manual` / `plant` / `whiteboard` / `upgrade` / `system` / `auto_goal_project` / `unknown`。其他值禁止使用 | ← 2026-04-02 |
| 🔴 P0 | **target_type 不编码关系语义** | target_type 只表示目标实体类型（item/thought/plan/...）。禁止使用 `item_manual` 等混合值。关系语义通过 link_origin 区分 | ← item_manual 消除 2026-04-02 |
| 🔴 P0 | **内容保存必同步** | 所有支持编辑内容的组件保存后必须调 `syncMentionLinks(id, type, content)`；BioDetail 由 `useBioEditor.saveNow` 集中兜底，外部 `onSave` 不能成为唯一同步点 | ← 遗漏导致@提及不生效 |
| 🔴 P0 | **空内容也要清理 mention** | `syncMentionLinks(id, type, "")` 必须清理旧的 `link_origin='mention'` 链接；禁止因为 content 为空提前 return | ← 删除 @ 后旧反链残留 |
| 🔴 P0 | **@解析器是唯一真相源** | DB 同步必须使用 `shared/database/mentionParser.extractMentionTitles`，支持中文标点边界与 `@[[标题]]` 显式边界；禁止回退到 `/@([^\s@]+)/` | ← 中文正文误吞后文导致双链失效 |
| 🔴 P0 | **节点 ID 必须字符串** | 所有节点 `id` 使用 `String(id)` 统一为字符串，`addLink` 会验证两端节点存在 | ← ID 类型不一致导致边丢失 |
| 🟡 P1 | **mentionSync 幂等** | 多次调用同内容结果相同，不会重复创建链接 | ← 重复链接 |
| 🟡 P1 | **去重** | `getGraphData`/`getNodeWithConnections` 用 `key|reverseKey` Set 去重 | ← 重复边 |
| 🟡 P1 | **safeSelect 防护** | `getGraphData`/`getGraphTimeRange` 对每个表独立 try-catch，缺 `created_at` 列不崩溃 | ← 旧数据库兼容 |
| 🟢 P2 | **空标题过滤** | 过滤 `title IS NULL OR title = '' OR title = '无题'` 的 thought | ← 无意义节点 |
| 🔴 P0 | **所有图谱节点必须可点击跳转** | 每个 `GraphView` 实例必须提供 `onNodePress`。覆盖类型：thought/diary、item、habit/goal/project、stage、category。禁止只展示不可跳转的关系图谱 | ← BioDetail 迷你图谱漏传 onNodePress |
| 🔴 P0 | **图谱节点导航必先水合** | 跳转 AddItem/BioDetail/规划详情/Whiteboard 前，必须先从 DB 获取完整实体数据（`getItem(id)` / `getThought(id)` / `getPlanById(id)` / `getStageById(id)` / board registry）。禁止只传 `nodeId`。同时必须提供 `onSave` 回调（item 用 `updateItemDB`）确保编辑可持久化 | ← 直传 nodeId 导致空白详情页 |
| 🔴 P0 | **图谱来源返回图谱** | 从全屏 GraphOverlay 点进可返回页面时，不得调用 `handleCloseGraph` / `onBeforeNavigate` 先关闭图谱；详情页必须覆盖在图谱之上，返回时回到关系图谱。栈路由带 `source: "relationshipGraph"` / `returnToGraph: true`，BioDetail/AddItem 等同名详情用 `push` | ← 从图谱进想法详情后返回首页 |
| 🔴 P0 | **@mention 跳转等同图谱跳转** | `@标题` 的跳转必须覆盖 thought/item/plan/stage/category，并遵守同一水合规则；禁止对规划/分类只弹提示 | ← 双链不是仅展示文字 |
| 🔴 P0 | **@mention 候选保留结构化节点** | 前端 `useMentionBridge` 的精确命中必须保留 `{id,type,subtype,title}`，跳转动作优先传结构化节点，避免同名/近似标题再搜索导致跳错或状态消失 | ← 双链跳转必须以 DB 节点为真相 |
| 🔴 P0 | **@mention 搜索不得早截断** | `searchNodes` 必须覆盖 thought/item/plan/stage/category 并在 JS 侧跨类型排序；禁止恢复 `LIMIT 20` 让某一类节点把其它类型挤出候选 | ← 双链候选必须全域可信 |
| 🔴 P0 | **图谱默认显示当前快照** | 默认图谱不得返回全历史并集；必须按时间窗口过滤，并以右端 `rangeEnd` 隐藏已告别旧物。拖动右端看某时间点的生命周期状态，拖动左端缩小观察窗口 | ← 旧物留在当前未分类实体 |
| 🔴 P0 | **图谱初始布局防纠缠** | 初始角度分配必须保留同心环层级和连通扇区，同时用环内密度扩扇区、同源多边 fan-out、环内最小角距减少无意义线重叠；缓存角度不得压过防纠缠结果 | ← 打开图谱时线可避免地压在一起 |
| 🔴 P0 | **时间轴左端来自第一个有效节点** | `getGraphTimeRange.minTime` 必须来自第一个有效图谱节点时间；禁止 0/1970/系统种子时间污染时间跨度。关系和告别时间只能补充事件范围，不能把左端拉到节点出现前 | ← 时间轴显示 1970.01.01 |
| 🔴 P0 | **时间轴是双端点且空轨道可收回** | GraphTimeline 必须保留双端 `startTime/endTime/onRangeChange`；只有端点热区拖动，空轨道/高亮线中段点击收回，禁止移动最近端点；触摸热区不小于 56px，标签接近时错层 | ← 时间轴难拖且展开后收不回 |
| 🔴 P0 | **图谱返回按钮不可被拦截** | GraphOverlay 右上关闭按钮必须有高于时间轴和 WebView 的 `zIndex/elevation` 与足够 hitSlop，点击必须调用 `onClose` 返回主界面 | ← 关闭按钮点击无效 |
| 🔴 P0 | **旧物/接替命名** | 告别后的实体用户侧叫「旧物」；新实体只作为「接替」关系出现。禁止再生成 `（继任）` 节点标题或显示「继任」标签 | ← 物品生命周期命名不清 |
| 🔴 P0 | **@mention 创建 item → 仓库未分类根记录** | `getOrCreateNode(title,'item')` 必须直接写入仓库系统「未分类」真实记录 `category_id = 'cat_warehouse_uncategorized'`，并记录 `uncategorized_since = Date.now()`；禁止再下钻到子分类，也禁止写 `NULL` | ← 2026-04-17 |
| 🔴 P0 | **@mention 创建 item → status = NULL** | `getOrCreateNode` 新建实体时 `status` 必须为 `NULL`，不预设「正在使用」。用户在编辑模式下手动添加状态。与通过 FAB 新建实体的默认行为一致 | ← 2026-03-28 |
| 🔴 P0 | **查询端 link_origin 必须与写入端对齐** | 写入时用哪个 `link_origin`，查询时必须用同一个值。`getBacklinks` 只查 `mention`，不可用于加载 `manual` 小记。加载实体小记必须用 `getItemManualNotes`(`manual`)。实体详情的“被提及”必须用 `getBacklinks(itemId, "item")` 并与 manual 小记互斥。**禁止凭函数名推测其过滤条件** | ← 实体小记消失 2026-04-02 |
| 🔴 P0 | **links 多态唯一约束包含类型** | `links` 的唯一语义是 `(source_id, source_type, target_id, target_type, link_origin)`；读写删除同一条关系时必须尽量同时限定 id、type、origin，禁止只靠 source/target id 猜关系 | ← 不同实体类型 id 重叠污染 |
| 🔴 P0 | **白板连线全链路限定白板语义来源** | 普通白板读取、重连、删除、改 label 必须限定 `link_origin='whiteboard'`；规划白板读取额外允许系统生成的 `auto_goal_project`。查询当前白板连线时两端都必须属于当前白板节点集合 | ← 提及/建立规划/系统链接误显示成白板线 |
| 🔴 P0 | **行动想法限定 system** | `createActionThought` 写入 `link_origin='system'`，对应读取只能查 `system`；禁止把用户 @mention 或 plant 的 thought 拉进当下行动记录 | ← 行动记录串线 |
| 🔴 P0 | **行动↔实体只走 habit_items** | 打卡日志、行动详情实体列表必须用 `getHabitLinkedItems` / `habit_items`；禁止用通用 `links/getEntityLinks` 推断行动关联实体 | ← 打卡实体日志误记 |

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
| `shared/database/relationshipTypes.ts` | 双链/反链/节点查询类型合同 |
| `shared/database/graphNodes.ts` | 节点 CRUD（跨 thoughts + items 表） |
| `shared/database/links.ts` | 链接 CRUD |
| `shared/database/graphMentions.ts` | @提及同步 + 反向链接 |
| `shared/database/mentionParser.ts` | @提及标题解析唯一真相源 |
| `shared/database/graphData.js` | 全量图谱数据 + 时间范围查询 + BFS 展开 + 想法树 |
| `shared/database/graph.js` | re-export proxy（3 行） |
| `shared/database/index.js` | barrel export 入口 |
| `shared/components/charts/GraphView.js` | RN WebView 壳层、数据注入、节点点击回传 |
| `shared/components/charts/graphViewHtml.js` | Canvas 布局、同心环半径、力模拟、绘制与触摸交互 |
| `shared/components/charts/GraphTimeline.js` | 极简时间轴控件（可折叠） |
| `features/Schedule/components/GraphOverlay.js` | 全屏图谱覆盖层 + 内存实时过滤 |
| `features/Schedule/hooks/useGraphNodeNavigation.js` | 图谱覆盖层节点点击水合与导航 |
| `features/Schedule/hooks/useOverlayGesture.js` | 图谱 / 设置覆盖层手势 |

## 核查清单

- [ ] 🔴 `engines/graph/` 没有 import `@features/`？
- [ ] 🔴 `deleteLink` 传了 `linkOrigin='mention'` 保护非提及链接？
- [ ] 🔴 内容保存后调用了 `syncMentionLinks`？
- [ ] 🔴 所有节点 ID 使用 `String(id)` 统一为字符串？
- [ ] 🔴 图谱节点跳转前水合了完整实体数据？
- [ ] 🔴 所有 `GraphView` 实例都传了 `onNodePress`？
- [ ] 🔴 全屏图谱点进详情后，返回是否回到仍打开的图谱，而不是首页？
- [ ] 🔴 默认图谱是否按最新时间点显示当前快照，而非全历史并集？
- [ ] 🔴 图谱初始布局是否仍有环内密度扩扇区、同源 fan-out、最小角距，避免线无意义重叠？
- [ ] 🔴 时间轴是否仍是双端点，并且只有端点可拖、空轨道点击收回、触摸热区/标签错层没有退化？
- [ ] 🔴 图谱右上返回按钮是否仍高于时间轴/WebView，点击不会被透明触摸层拦截？
- [ ] 🔴 时间轴左端是否来自第一个有效节点时间，且不会显示 1970.01.01？
- [ ] 🔴 告别旧物是否有 `ended_at`，且不会继续作为当前未分类实体显示？
- [ ] 🟡 `getGraphData` 边去重用了 `key|reverseKey` Set？
- [ ] 🟡 `safeSelect` 对每表独立 try-catch？
- [ ] 🔴 加载实体小记用 `getItemManualNotes` 而非 `getBacklinks`？
- [ ] 🔴 新查询函数的 WHERE link_origin 与写入端 createXxxLink 工厂函数对齐？
