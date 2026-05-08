# 白板双端合同

日期：2026-05-06

## 统一目标

白板在 iOS 和 Android 上必须是同一个产品，而不是“功能相近的两套实现”。

这份合同固定 6 件事：

1. 头部结构一致：左返回，中标题胶囊，右编辑模式入口。
2. 卡片外壳一致：thought / entity / plan 共用一套表面、描边和阴影合同。
3. 背景身份一致：点阵背景双端都可见，不能一端存在一端消失。
4. 几何规则一致：命中、连线、定位、初始视口统一走一套 helper。
5. iOS 手势体验以原生 `UIScrollView` 缩放为母版，Android 在 adapter 层贴齐，不反向牺牲 iOS。
6. 大画布实现一致：逻辑画布可以更大，但背景只渲染当前视口附近的 tile。
7. 分组框在编辑模式下也是白板节点，可通过同一套端口和 links 链路连接 thought / entity / plan / group。

## 视觉合同

### 头部

- 左侧是统一圆形返回按钮。
- 中间是白板真实标题胶囊。
- 右侧只有一个编辑模式入口；不能再额外长出第二个 `+`。
- 非编辑态点击右侧按钮只进入编辑模式，显示连接端口和编辑工具；禁止把它改成新增菜单。
- 顶部三处悬浮控件必须复用想法详情顶部按钮同款白色 overlay 玻璃材质与软阴影；左/右圆形控件统一 `40 × 40`、图标 `22`，标题胶囊高度统一 `40`。右侧入口禁止再套灰色内底或灰色实心圆。
- 编辑模式下右侧动作胶囊展开后，确认、分组、删除必须统一为 `40 × 40` 透明圆形命中面、`22` 图标和黑白灰视觉；外层只保留白色 overlay 玻璃胶囊，按钮内部不加灰底；删除不常驻红色裸图标，危险语义由删除确认表达。

### 卡片

- `WhiteboardCard`、`EntityWhiteboardCard`、`PlanWhiteboardCard` 必须共用 `whiteboardCardChrome.js`。
- 白板卡片属于内容层，不使用平台分叉的实时模糊。
- 双端统一使用静态 `surface + wash + rim` 壳层。
- 选中态高亮、空闲阴影、圆角半径都由共享 helper 控制。
- 卡片 rim / selected border 必须按当前画布缩放反向补偿，屏幕上保持稳定可见；禁止直接使用会随画布缩小到亚像素的固定 hairline。
- 分组框统一使用普通中性灰虚线框与灰色标题胶囊；规划白板不渲染 Stage 分组框，`stage_id` 只表达项目归属、阶段周期约束和默认布局 lane。
- 规划白板布局准备必须清理历史带 `stage_id` 的 `board_groups`、同名空分组、无效 `stage_id` 分组及其白板连线，不能把旧分组框继续留在画布上。
- 规划白板布局准备只补缺失的投影坐标；已有规划卡片坐标必须保留用户手动调整结果，禁止 focus 或重新进入页面时被默认布局覆盖。
- 规划白板是普通白板交互层 + Plans / Stages 当前投影；当前活跃目标、项目不能在白板里被隐藏或删除，缺失投影行应由布局准备补回，已完成、告别、过期或未来节点不进入当前投影。

### 背景

- 点阵背景是白板的视觉身份，双端必须都能看到。
- 点阵和画布宿主不能被 `canvasReady`、数据初始化或布局定位状态阻断；即使数据加载失败，用户也必须先看到可操作的白板点阵，而不是纯空白页面。
- 允许实现层做性能降级，但不能直接变成空白背景。
- 网格实现不得再使用单个超大 `Svg` 直接覆盖整张白板；大画布必须分块平铺，否则 Android 会在绘制阶段触发超大 bitmap 崩溃。
- 点阵背景必须按 `viewportBounds + buffer` 生成可见 tile；禁止按完整逻辑画布预生成 `GRID_TILES`。
- 背景长按是新增入口；如果保留，必须双端一致并复用同一组新增动作，不能混入编辑模式开关。

### 渲染层

- `WhiteboardCanvas` 只负责平台宿主装配：iOS 原生 `ScrollView` 或 Android/shared transform 宿主。
- `canvasReady` 只允许表达初始化定位是否完成，不能作为 `WhiteboardCanvas` 是否挂载点阵、手势宿主和内容层的渲染开关。
- `WhiteboardScreen` 禁止再把 `canvasReady` 作为 prop 传给 `WhiteboardCanvas`；画布是否挂载只由 active board 类型决定，不能被异步初始化状态控制。
- 背景、连线、卡片必须分别收在 `WhiteboardGridLayer`、`WhiteboardLinkLayer`、`WhiteboardCardLayer`。
- 三个渲染层都必须 `React.memo`；视口 tile 更新不能带动整棵卡片树重渲染。
- thought/entity/plan 卡片、便签、分组框应保持 memo 化，避免父层刷新时无意义重算。

### 大画布

- 白板画布尺寸、中心点、缩放上下限、网格 tile 尺寸必须来自 `whiteboardCanvasConfig.js`，禁止在样式、hook 或组件内散落 `3000 / 1500` 这类尺寸常量。
- 逻辑画布当前为 `12000 × 12000`；这不是要求一次性渲染完整画布，而是扩大坐标世界。
- `useCanvasGesture` 双端实现必须暴露 `viewportBounds`，用于背景网格和后续可见区域渲染。
- 快速滑动时可以替换可见 tile，但不能触发全画布网格重建。
- 最小缩放必须保留，不支持无限缩小到整张超大白板一次性塞进屏幕。

## 交互合同

### 打开入口

- 所有业务页面打开白板必须统一调用 `openWhiteboard(navigation, options)`；禁止在各页面手写 `navigation.navigate("Whiteboard")` 或 `navigate({ name: "Whiteboard" })`。
- `openWhiteboard` 必须在 route params 中显式写入最终 `boardType`：普通想法堆白板固定为 `thought`，仓库白板为 `warehouse`，规划全景为 `panorama`；业务入口不得让普通白板进入页后再异步检测类型，否则可能让 `boardTypeReady/canvasReady` 卡住，只显示头部而不显示点阵和内容。
- `openWhiteboard` 负责统一生成 `params`，并优先调用 `navigation.push("Whiteboard", params)`；白板是全屏工作台，返回后再次打开同一个白板必须得到新的 route 实例，不能靠 `navigate` 复用旧实例。
- 只有导航对象没有 `push` 时才 fallback 到 `navigate({ merge: false, key: 唯一打开 key })`；fallback 必须显式保留 `merge: false`，避免 React Navigation 把上一次的 `boardType/categoryId` 或旧 state 合并到下一次打开。

### 新增与编辑

- 白板新增能力统一收口到同一组动作，不允许页面里再长第二套业务链路。
- 动作入口统一调用 `useWhiteboardRadialMenu.js` 暴露的 `runAction`。
- 空白区长按若保留，双端都应弹出圆形径向菜单；它是新增/导入/便签/图片动作入口，不能变成 Android 或 iOS 的独占主入口。
- 空白区长按弹出径向菜单后，手指不松开继续滑动必须高亮目标圆形项；选中项变化或直接点选时触发一次轻量 selection haptic；松手时菜单必须自动收回，若命中目标项才调用同一 `runAction` 执行该新增动作；系统中断只收回菜单，不执行新增动作。
- 径向菜单高亮态只能使用黑白灰，不使用紫色强调；震动反馈必须集中在径向菜单状态 hook 中，不能散落到每个视觉按钮组件。
- thought / warehouse / panorama 白板空白长按都必须复用同一组六槽径向菜单：“卡片 / 便签 / 照片 / 拍照 / 导入 / 分组”；菜单外观、滑动高亮、松手选择一致，业务动作按各自真相源落地；禁止仓库白板另起“便签 / 导入实体”两项菜单。
- thought / warehouse 白板径向菜单必须包含“分组”槽位，用于在长按坐标附近直接创建空白分组框；panorama 可显示同一槽位，但只能提示规划空间不使用分组框，不得手动新建普通分组。
- 导入卡片弹窗输入搜索词后必须调用 @ 提及同源的 `searchMentionCandidates(query)`，覆盖想法、实体和规划节点，并保留 `MENTION_SEARCH_DEBOUNCE_MS=120` 防抖与旧请求丢弃；弹窗只保留一个全局搜索框，空搜索不展示默认列表、不加载默认想法、不显示 Tab / 类型筛选横条，搜索框不显示 placeholder 文案；键盘避让只交给共享 `BottomSheet` 壳层，`ImportCardModal` 禁止再监听 `Keyboard.addListener` 或维护 `keyboardHeight` 二次改高度；结果只允许导入 thought / item / goal / project / habit，stage / category 不作为普通白板卡片导入。panorama 中 Action 不作为独立卡片，只随当前 Project 内嵌显示。键盘弹起时结果列表必须保留稳定可见高度，不能出现“搜到了但列表被弹层/键盘坍缩掉”的假空结果。
- 导入必须落到当前白板实际会读取的投影：thought 走 `board_thought_items`，item 走 `board_item_items`，普通白板 plan 走 `plans.board_parent_id`，panorama 的当前 goal/project 走 `planning_board_items`；禁止出现“弹窗可选中但当前白板不显示”的假成功。
- thought / warehouse / panorama 白板的“照片/拍照”动作必须直接生成可视照片卡；创建时必须写入 `WHITEBOARD_IMAGE_CARD_STATUS` 内部状态标记，渲染时通过 `isWhiteboardImageOnlyCard` 强制显示照片本身，不能靠标题/正文为空来猜，也不能显示成“无题/日期”的普通想法模板；禁止把图片卡标记写进用户语义字段 `tag_label`。
- 编辑模式必须由右侧编辑按钮进入；进入后显示连接端口、连线端点和选中/分组/删除工具。
- `boardType='panorama'` 的编辑模式允许移动、缩放、连接当前规划节点和普通白板本地卡片；不得删除规划卡片或手动创建普通分组，相关规划数据调整必须回到规划列表。
- 编辑模式批量删除选中卡片时必须逐个 `await` 删除，禁止 `Promise.all` 并发删除；`deleteThought` 内部有事务，并发事务会导致 SQLite 报 `cannot start a transaction within a transaction` 或 `cannot rollback - no transaction is active`，从而只删一部分卡片。
- thought / entity / plan 卡片和分组框都必须使用同一套端口拖拽链路；分组框节点 ID 固定为 `group_<board_groups.id>`。
- 同一个 thought / entity / plan / group 节点允许同时连向多个不同目标；从已有连线的 source 端点继续拖到新卡片时必须新增分支，不能替换掉原连线。
- 仓库白板的实体和实体之间也必须能连接；`getBoardLinks(boardId, categoryId)` 必须按当前分类/未分类画布实际可见实体集合过滤，不能只靠 `categories.board_id` 推断，否则未分类实体互连会创建后读不回。
- 仓库白板有二级分类时，初始化必须先为子分类创建 `board_groups.category_id` 分组，再用 `board_id + category_id` 给实体补坐标；兼容迁移必须补齐旧库缺失的 `board_groups.category_id` / `stage_id`，禁止只在新库 DDL 中声明字段。

### 分组框

- 标题胶囊点击只负责重命名普通分组；删除入口不得混在重命名 prompt 里。
- 标题胶囊不得显示“长按拖动”等说明文字；拖动能力通过静止长按到阈值触发，不靠显性文案占用标题。
- 标题胶囊或框体空白静止长按到阈值后拖动整个分组框，框内显式视觉成员和完全落在框内的卡片一起移动；实体 `category_id` 与规划 `stage_id` 只是数据语义，不能让已拖出框外的卡片继续跟随。
- 右下角手柄只负责缩放分组框。
- 编辑模式短按分组框体触发 selection haptic 和删除确认；确认后只删除分组框，不删除框内卡片；长按框体仍然拖动分组框。
- `boardType='panorama'` 不渲染 Stage 分组框；分组框重命名、删除、拖拽和缩放只适用于普通白板分组。

### 分组拖拽

- thought / entity / plan 卡片必须先静止长按到阈值才允许拖拽；如果在阈值前发生滑动，必须取消卡片拖拽并允许白板平移接管，避免滑动页面时误移动卡片。
- 分组拖拽开始时只建立成员卡片位置 snapshot。
- snapshot 必须同时包含显式视觉成员和完全落在分组框内部的 thought / entity / plan 卡片；完全在框内的卡片随分组框一起移动，拖出框外后再次拖分组框必须不再跟随。
- 移动过程中通过 `groupDragPreview` 给成员卡片做位移预览，禁止在 move 阶段批量 `setCards / setEntityCards / setPlanCards`。
- 松手后一次性写入分组和成员卡片坐标；写入成功后必须先把成员卡片最终坐标提交到本地 state 并清空 `groupDragPreview`，再 `loadAll()`，禁止出现“新坐标 + 旧 preview”双重位移闪动。
- 手势被系统终止时必须清空 preview，避免卡片停留在临时位移状态。
- 分组框的 `x/y/width/height` 必须同步到 `cardPosMap[group_<id>]`，用于连线端口定位、拖线命中和重开白板后的连线恢复。

### 画布手势

- 白板必须支持空白区单指双轴平移，不能退回“只能上下滑”的单轴实现。
- 白板必须支持双指缩放；iOS 使用原生 `ScrollView pinchGestureEnabled`，Android 使用共享 `translate + scale` 手势基座。
- iOS 母版禁止为了 Android 手写 PanResponder pinch 而牺牲自然缩放焦点、惯性和长按卡片拖动。
- Android 双指缩放焦点必须先从 root-view `page` 坐标折回 viewport 局部坐标，再参与 `translate + scale` 公式；禁止直接拿 `pageX/pageY` 与局部 `translate` 混算，也禁止再额外引入窗口绝对偏移形成第二套坐标基准。
- `WhiteboardScreen` 继续只 import `useCanvasGesture` 这一个统一接口；若手势实现需要分平台，必须只下沉到 `useCanvasGesture.ios.js / useCanvasGesture.android.js`，不能把平台差异抬回页面编排层。
- `jumpTo()`、`getViewportCenter()`、空白区拖动、双指缩放必须通过同一套 hook API 暴露；实现层可按平台分别维护 native scroll offset 或 transform ref。iOS 初始定位的 `scrollTo` 重试必须在用户开始触摸/拖动时取消；页面 focus 刷新只更新数据，不得重新 `jumpTo` 把用户视口拉回中心。
- `useBoardType()` 必须按最新 route params 同步 `boardType/categoryId/boardTypeReady`；React Navigation 复用 `Whiteboard` 路由实例时，不能沿用上一次 mount 的 thought/warehouse/panorama 类型去加载新白板。
- `useWhiteboardLifecycle` 初始化和 focus reload 必须有当前 board/type/category 过期保护；`useWhiteboardData` 的异步 loaders 在 setState 前也必须确认当前 data key；旧异步刷新不得清空或覆盖新白板的坐标缓存和 state。
- `viewportBounds` 必须由同一套 hook API 暴露；iOS 从 native scroll offset + zoomScale 反推，Android 从 translate + scale 反推。
- iOS 使用原生 `ScrollView` 缩放时，仍必须通过 `backgroundPanHandlers` 保留空白长按添加；该长按只能挂在 `WhiteboardCanvas` 内专门的空白触摸层上，用被动 `touch` 监听观察空白触摸，不能用 responder 在触摸开始时抢占原生平移，也不能靠 `target === currentTarget` 判断空白；移动超过阈值必须取消长按并让 ScrollView 立即接管。
- 空白区手势宿主必须是整张 canvas 根层；如果把背景手势藏在被内容层完全覆盖的下层 sibling，Android 会直接退化成“白板看得见但几乎没功能”。
- 如果单指平移和双指 pinch 使用两套 responder，单指 responder 在 `touches.length > 1` 时必须立刻让位并停止写 `translate`；禁止 pinch 与 pan 同时写同一套 transform。

### 几何规则

- `whiteboardGeometry.js` 是卡片几何真相源。
- 连线命中、拖拽落点、分组框包围、定位中心、初始视口都必须复用它。
- 分组框作为白板节点时仍由 `whiteboardGeometry.js` 判断尺寸，禁止在连线 hook 里写单独的分组框命中算法。
- 禁止在各 hook / component 里继续写死 thought-only 宽高常量。

### 定位

- “回到内容中心” 和“首次进入白板”必须基于同一套 bounds 计算。
- 定位结果应落在真实内容区域，而不是随平台漂到左上角空白处。

## 真机验收清单

1. 打开白板后，标题正确显示真实对象名。
2. iOS 和 Android 都能看到点阵背景。
3. 头部右上角只有一个编辑入口，没有第二个 `+`。
4. 空白区可以双向拖动画布，Android 不再只有纵向滚动。
5. 双指缩放在 iOS 和 Android 上都能工作。
6. 缩小到最小缩放附近时，thought / entity / plan 卡片边框仍然可见，不出现局部断边或整圈消失。
7. 长按空白区的新建卡片 / 新建便签会落在长按位置附近，不会跑到屏幕外。
8. 导入 thought / entity / project 后，卡片能正常出现并可点击。
9. 拖拽 thought、entity、plan 三类卡片后，位置会持久化。
10. 连线在三类卡片和分组框之间都能稳定命中，不会吸到错误边界。
11. 混合选中不同类型卡片后，分组框能完整包裹内容。
12. 点击“回到内容中心”会回到真实内容区域。
13. 重进页面后，布局、标题和操作入口不发生平台分叉。

## 工程门

- `npm run audit:whiteboard-contract`
  - 检查头部编辑入口、卡片外壳、背景新增菜单收口、几何 helper 复用、文档索引是否仍然对齐。
- `npm run audit:whiteboard-open`
  - 检查白板运行时基础读取链路没有坏掉。
- `npm run health:android`
  - Android 收口回归时必须带上白板合同门，防止修 Android 时把 iOS 白板重新带偏。
