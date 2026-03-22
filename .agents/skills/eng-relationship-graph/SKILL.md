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

## 4 个子模块

```text
engines/graph/
├── nodeOps.js      (223行) — 节点 CRUD
├── linkCrud.js     (95行)  — 链接 CRUD
├── mentionSync.js  (169行) — @提及同步 + 反向链接
├── graphBuilder.js (438行) — D3 图谱数据构建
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
| `deleteLink` | `(sourceId, targetId, targetType)` | mentionSync（内部）, useWhiteboardLinks |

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
| `getGraphData` | `()` → `{ nodes, links }` | ScheduleScreen → GraphView |
| `getNodeWithConnections` | `(nodeId, nodeType='thought')` → `{ nodes, links }` | useBioEditor → GraphView |
| `getThoughtTree` | `()` → root[] | ThoughtsScreen（树视图模式） |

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

#### `getNodeWithConnections` — BFS 展开

从单节点出发 BFS 遍历整个连通分量，聚合同样 6 类边。
返回子图 `{ nodes, links }`，每个节点标注 `isCenter: true/false`。

## 约束

1. **引擎层依赖** — `engines/graph/` 只能 import `@shared/`，绝不 import `@features/`
2. **mentionSync 幂等** — 多次调用同内容结果相同，不会重复创建链接
3. **link_origin 保护** — 删除只清理 `mention` 来源，永不误删其他来源链接
4. **去重** — `getGraphData` 和 `getNodeWithConnections` 都用 `key|reverseKey` Set 去重，保证无重复边
5. **空标题过滤** — `getGraphData` 过滤 `title IS NULL OR title = '' OR title = '无题'` 的 thought

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改 @提及后的用户界面交互 | `mod-thought-editor` |
| 修改白板连线 UI | `mod-whiteboard` / `eng-whiteboard` |
| 修改图谱可视化页面 | `mod-thought-editor`（ThoughtsScreen GraphView） |

## 关键文件

| 文件 | 职责 |
|------|------|
| `engines/graph/nodeOps.js` | 节点 CRUD（跨 thoughts + items 表） |
| `engines/graph/linkCrud.js` | 链接 CRUD |
| `engines/graph/mentionSync.js` | @提及同步 + 反向链接 |
| `engines/graph/graphBuilder.js` | D3 图谱数据 + BFS 展开 + 想法树 |
| `shared/database/graph.js` | re-export proxy（3 行） |
| `shared/database/index.js` | barrel export 入口 |
| `shared/components/charts/GraphView.js` | D3 力导向图可视化组件 |
