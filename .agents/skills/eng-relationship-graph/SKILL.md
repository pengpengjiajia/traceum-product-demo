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
全屏关系图谱只渲染“可关系化的内容节点”：具体实体 `item`、具体想法/日记 `thought`、长期目标 `goal`、项目 `project`、行动 `habit`。结构容器节点不得进入图谱：阶段 `stage`、仓库/想法分类 `category`、想法堆/白板/首页胶囊标题 `pile/board` 只能作为组织结构或折叠关系来源，不能成为可见节点、可点击节点、时间轴节点或连接数节点。
**action_moment 行动记录**必须作为独立想法节点出现在图谱中，其 `link_origin='action_moment'` 边也参与图谱构建。**日记分类下的想法**默认不进入图谱，除非该日记被其他节点 @提及（存在 incoming `link_origin='mention'` 链接指向它），此时才显示。
结构容器不入图谱，也不按隐藏容器聚类牵引当前全屏布局。实体环和想法环优先保持全圆方向均匀的自然环带分布；真实关系边、生命周期过滤和用户拖动始终优先。

> ✨ **时间维度与旧物/接替切换（Point-in-Time Snapshot）**：
> 关系图谱不仅是空间拓扑，更是 4D 时间投影。实体发生**告别**后称为「旧物」；新实体只表达为「接替」，禁止再用「继任」作为用户可见命名。
> 1. `graphBuilder` 会解析 `basic_properties` 中的「告别日期」，或提取 `link_origin='system'`（接替系统链接）的精确 `created_at` 作为旧物的 `ended_at`。
> 2. **GraphOverlay 实时滤膜** 不渲染全历史并集，而是以双端时间窗口 `[rangeStart, rangeEnd]` 过滤图谱，并以右端点 `rangeEnd` 作为生命周期快照时间：节点满足 `rangeStart <= created_at <= rangeEnd` 且 `ended_at == null || rangeEnd < ended_at` 才显示；无时间戳节点作为旧数据兼容保留。
> 3. 默认打开图谱时必须以最新有效图谱时间点为标准：最新时间点是什么实体，就显示什么节点；已告别旧物不得继续作为当前未分类实体节点出现。
> 4. 链接同样按时间窗口过滤：两端节点存在，且 `link.created_at == null || rangeStart <= link.created_at <= rangeEnd` 才显示；无时间戳结构边仅要求两端节点存在。

> ⚠️ **时间过滤不在 DB 层完成**：GraphOverlay 通过 `useMemo` 在 JS 内存中按 `rangeStart/rangeEnd`、`created_at`、`ended_at` 和 `link.created_at` 实时过滤节点/链接（零延迟，支持拖拽时流畅更新）。
> `getGraphTimeRange` 的左端必须来自第一个**有效图谱节点**时间，禁止被 `0`、1970 epoch、秒/毫秒混用或系统种子分类污染；`links.created_at` 和旧物「告别日期」只参与事件范围和右端最新时间。默认图谱的 `rangeEnd=maxTime` 代表最新有效图谱时间，而不是墙钟当前时间。

#### `getGraphData` 聚合可见关系边

| 来源 | 描述 |
|------|------|
| A: links 表 | @提及/手动/系统链接 |
| B: plans.parent_id | 目标→项目/行动层级 |
| B2: stages.plan_id + plans.stage_id | 阶段只参与折叠：`goal -> stage -> project` 在图谱层折叠为 `goal -> project`，不显示 stage 节点 |
| C: habit_items | 习惯→实体关联 |
| D: items.parent_id | 实体→实体层级 |
| E: category/pile/board parent | 当前不生成可见边；结构容器只作为组织来源，不参与全屏图谱聚类牵引 |

每个节点附带 `connectionCount` 字段供连接状态兼容和辅助判断；节点半径、透明度和明暗不得由连接数量驱动。
每条边在 JS 图谱数据中附带 `link_origin`（DB links 来源才有）、`relation_kind`、`weight`、`created_at` 元数据；当前 UI 不按这些字段改变颜色或线型，先用于语义保真和后续布局/过滤扩展。
图谱数据 helper 必须保留在 `src/shared/database/graphData.helpers.ts`，并导出 `GraphNode` / `GraphLink` 类型；新增关系来源或节点字段时，先扩展该 TS 边界，再接入 `graphData.js` 查询聚合。

#### `getGraphTimeRange` — 时间范围查询

逐表单独查询有效 `created_at` 列表，每张表独立 try-catch（缺 `created_at` 列的表自动跳过）。
时间戳必须先通过 `normalizeGraphTimestamp` 清洗：`NULL`、空值、`<=0`、1970 epoch、早于 2000-01-01 的占位值均视为无效；秒级时间戳必须转换为毫秒。
`minTime` 必须取第一个有效可见节点时间（thought/item/goal/project/habit），不得直接使用 SQL `MIN(created_at)`，也不得被 stage/category/pile 等结构容器污染；若没有任何有效节点时间，才允许回退到事件时间（links/告别日期）。
`maxTime` 取最新有效图谱时间（节点、关系、告别日期），不得强行拉到 `Date.now()`，避免时间轴右端超出真实图谱。
无有效数据时返回 `{ minTime: 一年前, maxTime: 当前 }`。

#### `getNodeWithConnections` — BFS 展开

从单节点出发 BFS 遍历整个连通分量，聚合同样的可见关系边。
返回子图 `{ nodes, links }`，每个节点标注 `isCenter: true/false`。

## 可视化组件

### GraphView (`shared/components/charts/GraphView.js` + `graphViewHtml.js`)

基于 **WebView + HTML5 Canvas** 的 D3 力导向图：
- d3-force 精简版内嵌（离线可用）
- 同心环布局：规划核心分三层子环（goal=22 / project=46 / habit=74），想法环（thought=125），实体环（item=160）。环带间有确定性轻微错落（bandWidth: 规划环≤8, 想法环≤26, 实体环≤44），禁止首屏出现规整同心圆。真实节点通过软角度牵引保持分散；不使用隐藏容器聚类或连通分量扇区，禁止硬锁坐标、按隐藏容器聚类，或按连通分量压成局部弧段
- 初始布局必须做防纠缠：节点只按可见类型进入对应同心环带，环内使用固定环槽位 + 稳定顺序 + 全圆方向均匀分布；规划核心可用 `plan_parent/auto_goal_project` 层级关系决定同环排序，但最终仍必须覆盖完整核心环带。进入力模拟前，必须在同一环内做确定性的槽位交换优化，以边长、交叉和线穿节点为成本函数：有连线的跨环节点应尽量落到相近角度，可避免的直线交叉应被交换消除，关系线不得穿过非端点节点。默认打开图谱时首帧必须直接显示预结算后的自然分散环带，禁止入场散开动画，也禁止显示规整圆圈中间态；首帧后必须保留受控的自然漂动过程，不能把图谱压成静止截图。漂动使用中低 alpha 和衰减力模拟，碰撞/回环/连线力不得在首屏高能量推散节点。真实连接只能作为弱力模拟参考，不能把同组节点、同容器节点、同连通分量节点重新拉成局部簇。所有关系线统一使用直线，减少交叉只能通过稳定排序、全环方向均匀化、槽位成本优化、预结算、弱力模拟和用户缩放观察处理，禁止为了掩盖布局问题改成曲线。
- 所有真实节点在各自环带内保持全圆方向均匀；若要减少长边、交叉或线穿节点，只能通过稳定排序、槽位成本优化和弱力模拟处理，不能引入隐藏容器聚类或局部扇区。
- 环是语义环带，不是可见几何圆圈；未分类实体也归入实体环，不得被推入第三套特殊环或隐藏容器。
- 时间切片刷新只保留相机状态：节点随时间轴消失后再出现，应按稳定顺序回到同一环上的确定方向；拖动时间轴不得重置缩放/平移。禁止用旧节点坐标缓存恢复局部聚类、连通分量扇区或隐藏容器分组
- 布局不得依赖历史节点位置缓存；节点位置由当前可见节点集合、类型环和稳定排序重新计算，避免旧错误布局在热刷新后复发
- 既定原色板（海洋蓝→银灰渐变）：goal=`#2C7BAF`(清澈蓝L43%)、project=`#5EA0CB`(明亮蓝L56%)、stage=`#5EA0CB`、habit=`#92C2E0`(天空蓝L70%)、thought/diary=`#B5C5CD`(银灰)、item=`#CCD5DA`(淡银)、默认兜底=`#AAAAAA`。三层规划蓝用 HSL(208°) 统一色相，明度等距递进；外环自然过渡到中性银灰。禁止引入高饱和色或暖色。
- 节点内部不得绘制无语义小圆点、内侧高光点或类似状态标记；如果视觉元素看起来像标记，它就必须有明确数据语义，否则删除。
- 节点尺寸以统一基础半径为准，只允许结构锚点小幅放大：普通节点 `2.8`，长期目标 `4.2`，项目 `3.2`；行动保持普通节点尺寸。`connectionCount` 禁止参与半径、透明度或明暗计算。外层实体节点按 ring 初始化均匀铺满圆周，后续必须和内层一样参与力模拟，只允许软角度牵引，不得硬锁为静态装饰环。
- 节点点击交互（聚焦模式）：第一次点击节点进入聚焦模式 — BFS 遍历整个连通分量，高亮所有可达节点 + 标签 + 连线，淡出不相关节点（opacity 0.15）；第二次点击同一节点通过 `postMessage` 跳转到该节点详情；点击空白处取消聚焦。聚焦/取消有 `selectionProgress` 平滑过渡动画。
- 初始沉降动画：打开图谱时节点先离屏预结算，再用低能量力模拟保留受控自然漂移，最终逐步静止。禁止人工正弦漂浮动画。`GRAPH_INITIAL_SETTLE_TICKS=24, GRAPH_ENTRY_ALPHA=0.22`，保证入场有可见漂移但不过度。
- 连接感知初始排列（Connectivity-aware pre-ordering）：外层环按由内向外顺序，每层节点根据其跨环邻居的平均角度贪心分配到最近的空闲槽位，确保有连接的跨环节点从初始布局就在相近角度。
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
- 默认打开图谱不得因时间范围异常或异步竞态渲染空白：如果上游传入的 `graphData.nodes` 仍为空，`GraphOverlay` 必须主动补拉一次 `getGraphData()`；只要原始/补拉图谱节点非空，且用户尚未手动调整时间轴，时间过滤结果为空时必须回退展示当前图谱；用户手动拖动时间轴后允许出现真实空窗口

### 节点点击导航 (`useGraphNodeNavigation`)

| 节点类型 | 跳转目标 |
|---------|---------|
| `thought` / `diary` | 从 DB 查整行 → `BioDetail` |
| `item` | `getItem(id)` → `AddItem` |
| `habit` / `goal` / `project` | 本地 `plans` 或 DB 查表 → `PlanDetail` 弹窗 |

BioDetail 迷你图谱必须复用同一覆盖范围：点击 thought/diary → `BioDetail`，item → `AddItem`，habit/goal/project → `Schedule` 并打开对应规划详情。所有跳转前必须先从 DB 水合完整实体数据。导航 hook 可兼容 legacy stage/category 节点，但全屏图谱和迷你图谱的数据构建层不得再产出 stage/category/pile/board 可见节点。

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
| 🔴 P0 | **所有图谱节点必须可点击跳转** | 每个 `GraphView` 实例必须提供 `onNodePress`。覆盖可见类型：thought/diary、item、habit/goal/project。禁止只展示不可跳转的关系图谱 | ← BioDetail 迷你图谱漏传 onNodePress |
| 🔴 P0 | **图谱节点导航必先水合** | 跳转 AddItem/BioDetail/规划详情/Whiteboard 前，必须先从 DB 获取完整实体数据（`getItem(id)` / `getThought(id)` / `getPlanById(id)` / `getStageById(id)` / board registry）。禁止只传 `nodeId`。同时必须提供 `onSave` 回调（item 用 `updateItemDB`）确保编辑可持久化 | ← 直传 nodeId 导致空白详情页 |
| 🔴 P0 | **图谱来源返回图谱** | 从全屏 GraphOverlay 点进可返回页面时，不得调用 `handleCloseGraph` / `onBeforeNavigate` 先关闭图谱；详情页必须覆盖在图谱之上，返回时回到关系图谱。栈路由带 `source: "relationshipGraph"` / `returnToGraph: true`，BioDetail/AddItem 等同名详情用 `push` | ← 从图谱进想法详情后返回首页 |
| 🔴 P0 | **@mention 跳转等同图谱跳转** | `@标题` 的跳转必须覆盖 thought/item/plan/stage/category，并遵守同一水合规则；禁止对规划/分类只弹提示 | ← 双链不是仅展示文字 |
| 🔴 P0 | **@mention 候选保留结构化节点** | 前端 `useMentionBridge` 的精确命中必须保留 `{id,type,subtype,title}`，跳转动作优先传结构化节点，避免同名/近似标题再搜索导致跳错或状态消失 | ← 双链跳转必须以 DB 节点为真相 |
| 🔴 P0 | **@mention 搜索不得早截断** | `searchNodes` 必须覆盖 thought/item/plan/stage/category 并在 JS 侧跨类型排序；禁止恢复 `LIMIT 20` 让某一类节点把其它类型挤出候选 | ← 双链候选必须全域可信 |
| 🔴 P0 | **图谱默认显示当前快照** | 默认图谱不得返回全历史并集；必须按时间窗口过滤，并以右端 `rangeEnd` 隐藏已告别旧物。拖动右端看某时间点的生命周期状态，拖动左端缩小观察窗口 | ← 旧物留在当前未分类实体 |
| 🔴 P0 | **结构容器不入图谱** | `getGraphData` / `getNodeWithConnections` 不得产出 stage/category/pile/board 节点；阶段关系必须折叠为 goal→project；仓库分类、想法堆、白板、首页胶囊标题不得污染可见节点、连接数或时间轴 | ← 目录树混入关系图谱 |
| 🔴 P0 | **隐藏容器不做聚类牵引** | category/pile/board 不得成为节点、结构边、连接数或时间轴事件，也不得用不可见聚类打乱当前全屏图谱的环上均匀分布；真实关系边和均匀环布局优先 | ← 隐藏聚类导致环分布不均 |
| 🔴 P0 | **所有可见环全圆方向均匀** | goal/project/habit、thought/diary、item 都必须在各自语义环带内全圆方向均匀铺排，但半径和角度要有确定性轻微错落；连通分量、同容器、同环关系和跨环邻居不得把节点压成局部扇区，也不得把节点排成规整几何圆圈 | ← 节点仍聚成一块或变成死板圆圈 |
| 🔴 P0 | **图谱初始布局防纠缠** | 初始角度分配必须保留同心环带层级，优先用稳定顺序、全圆方向均匀、槽位成本优化、自然半径错落、预结算和弱力模拟减少无意义线重叠；成本函数必须惩罚长边、线交叉和线穿非端点节点；缓存角度不得压过全圆方向均匀布局 | ← 打开图谱时线可避免地压在一起 |
| 🔴 P0 | **时间轴左端来自第一个有效节点** | `getGraphTimeRange.minTime` 必须来自第一个有效图谱节点时间；禁止 0/1970/系统种子时间污染时间跨度。关系和告别时间只能补充事件范围，不能把左端拉到节点出现前 | ← 时间轴显示 1970.01.01 |
| 🔴 P0 | **默认图谱不得被异步/时间过滤清空** | 打开图谱时若上游节点仍为空，GraphOverlay 必须主动补拉 `getGraphData()`；若当前图谱节点非空、用户尚未调整时间轴，而时间过滤结果为空，必须回退显示当前图谱；只有用户主动拖动时间轴后才允许空窗口 | ← 时间范围异常或预加载竞态导致打开空白 |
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
- [ ] 🔴 `getGraphData` / `getNodeWithConnections` 是否只产出 thought/item/goal/project/habit，且没有 stage/category/pile/board？
- [ ] 🔴 `goal -> stage -> project` 是否在图谱层折叠为 `goal -> project`，项目没有因隐藏 stage 断线？
- [ ] 🔴 category/pile/board 是否没有生成可见节点、结构边、连接数、时间轴事件，也没有用隐藏聚类牵引打乱环上均匀分布？
- [ ] 🔴 全屏图谱点进详情后，返回是否回到仍打开的图谱，而不是首页？
- [ ] 🔴 默认图谱是否按最新时间点显示当前快照，而非全历史并集？
- [ ] 🔴 默认打开时，若上游 graphData 仍为空是否会补拉图谱；当前图谱有节点时是否不会因时间范围异常被过滤成空白？
- [ ] 🔴 图谱初始布局是否仍保持所有可见环全圆方向均匀、半径自然错落，并通过槽位成本优化/预结算减少长边、交叉和线穿节点，而不是按连通分量、隐藏容器或同组关系聚成局部扇区，也不是规整几何圆圈？
- [ ] 🔴 图谱力模拟是否只做弱连接参考，且不会把同环节点重新拉成局部簇？
- [ ] 🔴 时间轴是否仍是双端点，并且只有端点可拖、空轨道点击收回、触摸热区/标签错层没有退化？
- [ ] 🔴 图谱右上返回按钮是否仍高于时间轴/WebView，点击不会被透明触摸层拦截？
- [ ] 🔴 时间轴左端是否来自第一个有效节点时间，且不会显示 1970.01.01？
- [ ] 🔴 告别旧物是否有 `ended_at`，且不会继续作为当前未分类实体显示？
- [ ] 🟡 `getGraphData` 边去重用了 `key|reverseKey` Set？
- [ ] 🟡 `safeSelect` 对每表独立 try-catch？
- [ ] 🔴 加载实体小记用 `getItemManualNotes` 而非 `getBacklinks`？
- [ ] 🔴 新查询函数的 WHERE link_origin 与写入端 createXxxLink 工厂函数对齐？
