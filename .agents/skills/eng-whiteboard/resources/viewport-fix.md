# 视口修复与仓库白板初始化

## iOS ScrollView 视口修复（四层防御）

> iOS ScrollView 在 `minimumZoomScale < 1` 时，mount 时的 `scrollTo` 可能被静默吞掉，
> 导致视口停留在 (0,0) 而内容在远处。

### 四层防御体系

```
第 1 层：contentOffset 属性   — ScrollView prop 直接设置初始偏移
第 2 层：handleCanvasLayout    — 每次 onLayout 事件强制定位（前 5 次）
第 3 层：梯度 setTimeout 重试  — 50 / 150 / 300 / 500 / 800ms
第 4 层：1200ms 健康检查       — 比对 lastScrollOffset vs target，偏差 >100px 强制修复
```

### 关键 ref

| Ref | 用途 |
|-----|------|
| `initialOffsetRef` | 目标偏移（min(cards+groups) - 40px padding） |
| `lastScrollOffset` | onScroll 事件持续追踪的实际位置 |
| `scrollRetryCount` | handleCanvasLayout 执行计数器（限 5 次） |

---

## 仓库白板初始化顺序（warehouse 类型）

> 初始化顺序错误会导致新实体浮在分组框外面。

### 正确顺序

```
1. ensureBoardPositions(boardId)           — 想法卡片坐标
2. ensureSubcategoryGroups(boardId, catId) — 为子分类创建分组框
3. ensureItemBoardPositions(catId)          — 将无坐标实体放入匹配的分组框
4. loadAll()                               — 加载全部数据
```

### `ensureItemBoardPositions` 核心逻辑

- 按 `category_id` 分组新实体
- 查 `board_groups` 表找 `category_id` 匹配的分组框
- 统计框内已有实体数 → 计算下一个网格位置
- 框高不足时自动 `UPDATE board_groups SET height = ?`
- 无匹配分组框 → 默认位置 `(1000, startY)`
