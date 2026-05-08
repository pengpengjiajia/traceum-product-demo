# 视口修复与仓库白板初始化

## 统一 transform 视口真相源

> 2026-04-24 起，iOS 发布窗口恢复原生 `ScrollView + zoomScale` 作为白板母版。
> Android 仍使用 `Animated.View(transformOrigin: top left)` +
> `PanResponder` 维护 `translate + scale` 真相源，并通过同一 hook API 贴齐。

### 现在必须成立的 4 个条件

```
第 1 层：handleCanvasLayout       — 记录 viewport 宽高，首帧后统一应用 pending jump
第 2 层：jumpTo(canvasX, canvasY) — iOS 写 native scroll offset，Android 写 translate + scale ref
第 3 层：getViewportCenter()      — 从平台视口真相源反推当前中心
第 4 层：viewportBounds           — 从同一真相源反推当前可渲染世界坐标范围
第 5 层：pan / pinch              — 手势实现只留在 useCanvasGesture 平台层，不回流页面编排
```

### 关键 ref

| Ref | 用途 |
|-----|------|
| `viewportRef` | 当前白板可视区域大小 |
| `translateXRef / translateYRef` | 当前平移真相源 |
| `scaleRef` | 当前缩放真相源 |
| `pendingJumpRef` | layout 完成前暂存的目标中心点 |
| `viewportBounds` | 当前视口附近的世界坐标范围，供点阵 tile 渲染使用 |

> ⚠️ 抽 hook 或重构组件时，**页面层不要知道 iOS offset / Android transform 的差异**。  
> 一旦平台差异漏回 `WhiteboardScreen`，就会出现“定位正常但新增跑屏外”“修 Android 抽搐 iOS”的回归。

### 大画布视口渲染

- 逻辑画布尺寸、中心点、缩放上下限、网格 tile 尺寸统一来自 `whiteboardCanvasConfig.js`。
- iOS 的 `viewportBounds` 由 native `contentOffset + zoomScale + layoutMeasurement` 反推。
- iOS 空白长按只能由 `WhiteboardCanvas` 内的专门空白触摸层承接被动 `touch` 监听，禁止用 responder 抢占触摸开始，也禁止靠 `target === currentTarget` 判断空白；否则要么原生 `ScrollView` 单指平移先卡住，要么空白长按被子层误判吞掉。
- Android/shared 的 `viewportBounds` 由 `translateX / translateY / scale + viewportRef` 反推。
- `GridLines` 只能按 `viewportBounds + buffer` 生成可见 tile；禁止恢复全画布 `GRID_TILES`。
- 最小缩放必须保留，不能支持无限缩小到一次性显示完整 12000 逻辑画布。
- `WhiteboardCanvas` 只装配平台宿主；背景/连线/卡片分别放在 `WhiteboardCanvasLayers.js` 的 memo 层，避免 viewport 更新带动整棵卡片树。
- 分组拖拽移动中只更新 `groupDragPreview`，禁止批量 set 三类卡片数组；松手后一次性写 DB 并 reload。

### Pinch 焦点换算铁律

双指缩放时，`touch.pageX/pageY` 是**相对 React root view 的 page 坐标**，而白板的 `translateX / translateY` 是**viewport 局部坐标**。

因此 focal 必须先做这一步：

```js
localFocalX = pageCenterX - viewportRef.current.x
localFocalY = pageCenterY - viewportRef.current.y
```

更稳妥的写法是直接复用统一 helper：

```js
focalCanvas = getCanvasPointFromPage(pageCenterX, pageCenterY)
```

> ⚠️ 不能直接拿 `pageX/pageY` 和局部 `translate` 混算，也不要再额外引入 `measureInWindow` 的窗口绝对偏移。  
> Android 上这会表现成“不是围绕双指中点缩放”，视觉上像缩放中心漂移。

### Responder 让位铁律

空白区单指平移和双指 pinch 如果是两套 responder，单指 responder 在 `touches.length > 1` 时必须立刻停写 transform，并允许双指 responder 接管。

最低要求：

- `backgroundPan` 只响应 `touches.length <= 1`
- 双指出现时清掉长按计时器
- 双指期间禁止继续把 `gestureState.dx/dy` 写回 `translate`

> ⚠️ 否则 Android 上会出现“pinch 和 pan 同时写同一套 transform”的抽风现象，即看起来缩放中心不跟双指中点走。

---

## 仓库白板初始化顺序（warehouse 类型）

> 初始化顺序错误会导致新实体浮在分组框外面。

### 正确顺序

```
1. ensureBoardPositions(boardId)           — 想法卡片坐标
2. ensureSubcategoryGroups(boardId, catId) — 为子分类创建分组框
3. ensureItemBoardPositions(catId, boardId) — 将无坐标实体放入匹配的分组框
4. loadAll()                               — 加载全部数据
```

### `ensureItemBoardPositions` 核心逻辑

- 按 `category_id` 分组新实体
- 查 `board_groups` 表必须用 `board_id + category_id` 匹配当前白板分组框
- 统计框内已有实体数 → 计算下一个网格位置
- 框高不足时自动 `UPDATE board_groups SET height = ?`
- 无匹配分组框 → 默认位置 `(1000, startY)`

> 兼容铁律：旧数据库可能已有不带 `category_id` / `stage_id` 的 `board_groups` 表；`compatibilityColumns` 必须补齐这两个字段。否则有二级分类的仓库白板会在分组初始化时失败，只剩头部和空画布。
