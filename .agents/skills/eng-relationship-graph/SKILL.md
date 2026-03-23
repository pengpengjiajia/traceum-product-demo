---
name: eng-relationship-graph
description: 涉及图谱数据查询、@提及链接同步、或可视化图谱构建修改时必须参照
---

# 关系图谱引擎 (Relationship Graph Engine)

> **定位**：应用的神经系统 — 管理所有实体间的链接关系、@提及同步、图谱可视化数据构建。
>
> **哲学锚点**：`product_philosophy.md` §2.6 图谱 — 「图谱不是一个功能页面。图谱是 App 的**操作系统**」
>
> 源码位于 `engines/graph/`，通过 `@shared/database` barrel re-export。

## 子模块

```text
engines/graph/
├── nodeOps.js      (218行) — 节点 CRUD
├── linkCrud.js     (107行) — 链接 CRUD
├── mentionSync.js  (186行) — @提及同步 + 反向链接
├── graphBuilder.js (462行) — 图谱数据构建 + 时间范围
└── index.js        — barrel export
```

## API 速查表

### nodeOps.js — 节点操作

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `getOrCreateNode` | `(title, type='thought')` → node | AutocompleteInput, useBioEditor |
| `getAllPiles` | `()` → pile[] | ThoughtsScreen |
| `getAllNodes` | `(parentId?)` → node[] | ThoughtsScreen, ScheduleScreen, usePlanNavigation |
| `searchNodes` | `(query)` → result[] | AutocompleteInput, mentionSync（内部） |
| `deleteNode` | `(id)` → void | ThoughtsScreen |

`searchNodes` 做 UNION 搜索：thoughts + items + plans + stages + categories，LIMIT 20。

### linkCrud.js — 链接操作

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `createLink` | `(sourceId, sourceType, targetId, targetType='node', linkOrigin='mention')` | mentionSync（内部）, useWhiteboardLinks, useBioEditor |
| `updateLinkLabel` | `(sourceId, targetId, label)` → bool | useWhiteboardLinks |
| `getEntityLinks` | `(sourceId)` → item[] | ScheduleScreen, useScheduleData |
| `getAllLinksFromSource` | `(sourceId)` → link[] | mentionSync（仅内部使用） |
| `deleteLink` | `(sourceId, targetId, targetType, linkOrigin=null)` | mentionSync（传 'mention'）, useWhiteboardLinks |

### mentionSync.js — @提及同步

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `syncMentionLinks` | `(sourceId, sourceType, content)` | useBioEditor, ThoughtsScreen, usePlanNavigation, ActionDetailModal 等（14+ refs） |
| `getBacklinks` | `(targetId)` → backlink[] | BioDetailScreen, useBioEditor, VisionDetailModal |
| `getLinkedPlansForThought` | `(thoughtId)` → plan[] | BioDetailScreen, useBioEditor |

#### `syncMentionLinks` 算法流程

```
1. 正则提取所有 @Name → matches
2. 逐个 searchNodes(name) → 精确匹配标题（大小写不敏感）
3. 比对 DB 已有链接 vs 当前文本提及
4. 新增差集 → createLink(origin='mention')
5. 删除差集 → deleteLink（仅删 link_origin='mention'，保护种植/手动/系统链接）
```

> ⛔ **铁律**：只清理 `link_origin='mention'` 的链接。种植链接（`plant`）、手动链接（`manual`）、白板连线（`whiteboard`）不受影响。

### graphBuilder.js — 图谱构建

| 函数 | 签名 | 消费者 |
|------|------|--------|
| `getGraphData` | `()` → `{ nodes, links }` | ScheduleScreen → GraphOverlay → GraphView |
| `getGraphTimeRange` | `()` → `{ minTime, maxTime }` | GraphOverlay → GraphTimeline |
| `getNodeWithConnections` | `(nodeId, nodeType='thought')` → `{ nodes, links }` | useBioEditor → GraphView |
| `getThoughtTree` | `()` → root[] | ThoughtsScreen（树视图模式） |

#### `getGraphData` 节点数据

每种实体通过 `safeSelect()` 安全查询 `created_at`（表若缺该列则回退为 `null`）。
每个节点包含字段：`id`(字符串)、`title`、`type`、`created_at`(可能 null)、`connectionCount`(连接数)。

> ⚠️ **时间过滤不在 DB 层完成**：GraphOverlay 通过 `useMemo` 在 JS 内存中按 `created_at` 实时过滤节点/链接（零延迟，支持拖拽时流畅更新）。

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
- 环形布局：goal/category 居中 → stage/project 第二环 → item/thought 外环
- 节点颜色：item/category=橙色、thought=灰色、habit/goal/stage/project=蓝色
- 节点点击通过 `postMessage` 回传给 RN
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
| `thought` / `diary` | `BioDetail` 页面 |
| `item` | `AddItem` 页面 |
| `habit` / `goal` / `project` | `PlanDetail` 弹窗 |
| `stage` | 查找父级目标 → `PlanDetail` |
| `category` | 暂不跳转 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **引擎层依赖** | `engines/graph/` 只能 import `@shared/`，绝不 import `@features/` | ← 引擎是基础设施 |
| 🔴 P0 | **link_origin 保护** | 删除只清理 `mention` 来源，永不误删 plant/manual/whiteboard 链接。`deleteLink` 必须传 `linkOrigin='mention'` | ← 误删种植链接 |
| 🔴 P0 | **内容保存必同步** | 所有支持编辑内容的组件保存后必须调 `syncMentionLinks(id, type, content)` | ← 遗漏导致@提及不生效 |
| 🔴 P0 | **节点 ID 必须字符串** | 所有节点 `id` 使用 `String(id)` 统一为字符串，`addLink` 会验证两端节点存在 | ← ID 类型不一致导致边丢失 |
| 🟡 P1 | **mentionSync 幂等** | 多次调用同内容结果相同，不会重复创建链接 | ← 重复链接 |
| 🟡 P1 | **去重** | `getGraphData`/`getNodeWithConnections` 用 `key|reverseKey` Set 去重 | ← 重复边 |
| 🟡 P1 | **safeSelect 防护** | `getGraphData`/`getGraphTimeRange` 对每个表独立 try-catch，缺 `created_at` 列不崩溃 | ← 旧数据库兼容 |
| 🟢 P2 | **空标题过滤** | 过滤 `title IS NULL OR title = '' OR title = '无题'` 的 thought | ← 无意义节点 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------| 
| 修改 @提及后的用户界面交互 | `mod-thought-editor` |
| 修改白板连线 UI | `mod-whiteboard` / `eng-whiteboard` |
| 修改图谱可视化页面 | `mod-thought-editor`（ThoughtsScreen GraphView） |
| 修改图谱下拉手势 | `sys-gesture-principles`（useOverlayGesture 阈值/弹簧参数） |

## 关键文件

| 文件 | 职责 |
|------|------|
| `engines/graph/nodeOps.js` | 节点 CRUD（跨 thoughts + items 表） |
| `engines/graph/linkCrud.js` | 链接 CRUD |
| `engines/graph/mentionSync.js` | @提及同步 + 反向链接 |
| `engines/graph/graphBuilder.js` | 全量图谱数据 + 时间范围查询 + BFS 展开 + 想法树 |
| `shared/database/graph.js` | re-export proxy（3 行） |
| `shared/database/index.js` | barrel export 入口 |
| `shared/components/charts/GraphView.js` | D3 Canvas 力导向图可视化 |
| `shared/components/charts/GraphTimeline.js` | 极简时间轴控件（可折叠） |
| `features/Schedule/components/GraphOverlay.js` | 全屏图谱覆盖层 + 内存实时过滤 |
| `features/Schedule/hooks/useOverlayGesture.js` | 图谱下拉手势 + 节点点击导航 |
