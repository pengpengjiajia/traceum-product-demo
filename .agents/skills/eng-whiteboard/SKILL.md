---
name: eng-whiteboard
description: 涉及白板画布、白板卡片组件修改，或询问白板引擎是否可收尾、可发布、可上架时必须参照
depends: [sys-dev-principles, sys-platform-layering, sys-gesture-principles, sys-ui-design]
---

# 白板引擎 (Whiteboard)

> **定位**：自由空间画布 — 引擎层（cards/hooks/preview）+ 产品层（WhiteboardScreen 编排）合一。
> 源码: `src/engines/whiteboard/`（引擎）+ `src/features/Thought/screens/WhiteboardScreen.js`（编排）
> **收尾判断**：凡是询问本引擎是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。
>
> **平台约束**：凡是涉及 Android / iOS 手势差异、`.ios/.android` 分文件、头部双端一致性、背景降级、点阵性能、定位漂移，必须同时加载 `sys-platform-layering`，先判 shared / adapter / platform-file 边界，再动代码。

## 三种白板类型

| boardType | 真相源 | 白板角色 | 卡片组件 | 入口 |
|-----------|--------|---------|---------|------|
| `thought` | 堆=白板（双向同步） | 同一数据的二维展示 | WhiteboardCard | 堆详情页白板按钮 |
| `warehouse` | 实体列表/分类 | 分类投影，删卡只清 board_x | EntityWhiteboardCard | 仓库 HomeScreen |
| `panorama` | Plans 表（跨目标） | 全景战略投影 | PlanWhiteboardCard (compactMode) | PlanPanoramaScreen 🗺️ |

> ⚠️ `legacy_goal` 只作为旧目标白板的兼容重定向：`VisionDetailModal` 入口已移除，旧 `goalId`/历史 `board_id` 只允许在审计白名单内转入 `panorama`；不得新增活跃 `goal` 白板逻辑。后续清理兼容分支必须单独评估历史数据迁移。

## 铁律

### 产品层（WhiteboardScreen 编排）

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **board 绝不出现在想法瀑布流** | `ThoughtsScreen` 必须过滤 `type='board'` | ← 2026-04-07 |
| 🔴 | **白板想法双身份闭环** | 白板内新建的想法是“白板私有卡”：`thoughts.parent_id=<boardId>`，只存活在该白板，不进入想法首页/全局搜索；导入已有想法是“投影映射”：源想法保留原 `parent_id`，白板坐标写 `board_thought_items(board_id, thought_id, x, y)`，白板删除只删映射行不删源 | ← 2026-04-25 |
| 🔴 | **单向映射：源端为真相源** | 导入卡源端删→白板自动消失（软删 `deleted_at`+查询过滤）；普通白板/仓库白板删卡只清映射或坐标，不影响源端；`panorama` 的规划节点是当前规划投影，不提供白板内隐藏/删除活跃规划节点入口 | ← 2026-04-07 / 2026-04-25 / 2026-05-01 / 2026-05-05 |
| 🔴 | **Canvas 手势：PanResponder + Ref** | 平移/Pinch 用 PanResponder(JS线程)；位置用 ref 追踪仅手势结束 setState；禁止 RNGH GestureDetector | ← PanResponder 竞争 |
| 🔴 | **全屏沉浸 + HeaderPill** | root View 禁 paddingTop；StatusBar translucent；中间标题与右侧动作胶囊统一复用 `FloatingGlassPill`，头部高度固定 `40`，左右默认入口复用 `GlassAddButton` | ← 画布截断 / 2026-05-05 顶部材质收口 |
| 🔴 | **白板头部玻璃必须可辨认** | 顶部返回、标题胶囊、右侧编辑入口覆盖在点阵/卡片上，必须复用想法详情顶部同款白色 `overlay` 玻璃材质与软阴影；三处默认视觉都是白底玻璃，右侧入口禁止再套灰色内底或灰色实心圆 | ← 2026-04-25 头部毛玻璃不可见 / 2026-05-05 白板头部白底统一 |
| 🔴 | **白板标题必须是真实对象名** | thought 白板显示 `pile.title`；warehouse 白板显示分类标题/“未分类”；禁止再写死“仓库白板”这类泛标题 | ← 2026-04-20 Android 白板空壳排查 |
| 🔴 | **白板打开入口统一走 helper** | 所有业务页面打开白板必须调用 `src/shared/navigation/openWhiteboard.js` 的 `openWhiteboard(navigation, options)`；禁止在页面内手写 `navigation.navigate("Whiteboard")` 或 `navigate({ name: "Whiteboard" })`。helper 统一生成 `params`，且必须显式写入最终 `boardType`：无 `categoryId/goalId` 的普通堆白板固定传 `thought`，避免进入页后再异步检测导致 `boardTypeReady/canvasReady` 卡住；并优先 `navigation.push(Whiteboard, params)`，确保返回后再次打开同一白板也是新的 route 实例；仅无 `push` 的导航对象才 fallback 到 `navigate({ merge:false, key: 唯一打开 key })`，避免旧 route/state 被复用 | ← 2026-05-06 二次打开空白 / 返回再打开空白 / canvasReady 卡住 |
| 🔴 | **白板头部不长第二个新增图标** | 白板右上角操作区不得额外长出独立 `+` 图标；若需要承载新增能力，应复用既有右侧动作入口承接菜单，不能破坏 iOS 基准头部结构 | ← 2026-04-20 头部对齐修正 |
| 🔴 | **右上角编辑入口不得改成新增入口** | 白板右侧普通态是同想法详情顶部按钮一致的圆形 `GlassAddButton`，只负责进入/退出编辑模式；编辑模式语义是显示连接端口、连线端点、选中/分组/删除工具。禁止把该按钮接到 quick add / action sheet | ← 2026-04-25 旧功能回归固化 / 2026-05-05 入口材质收口 |
| 🔴 | **右上编辑态工具视觉统一** | 白板右侧动作胶囊展开后，确认、分组、删除必须使用同一 `40 × 40` 透明圆形工具命中面、同一 `22` 图标尺寸和黑白灰体系；外层只保留白色 overlay 玻璃胶囊，按钮内部禁止灰色底，删除不常驻红色裸图标，危险语义交给确认弹窗表达 | ← 2026-05-05 头部三按钮统一 |
| 🔴 | **背景长按只能是添加入口** | 空白区长按若保留，双端必须一致，并且只能复用同一 `runAction` 新增链路，允许以径向菜单呈现；禁止把“进入编辑”混入空白长按菜单 | ← 2026-04-21 / 2026-04-25 |
| 🔴 | **新增动作统一走 action hook** | 白板页的“添加想法卡片 / 便签 / 图片 / 相机 / 导入”统一从 `useWhiteboardRadialMenu.js` 暴露的 `runAction` 进入；该文件同时维护径向菜单状态，但不得把业务动作散回页面里各自手写 | ← 2026-04-20 双端白板统一 |
| 🔴 | **导入卡片搜索复用 @ 搜索** | `ImportCardModal` 输入搜索词后必须调用 `searchMentionCandidates(query)`，也就是 @ 提及同源的 `searchNodes + rankMentionSuggestions`；防抖必须沿用 `MENTION_SEARCH_DEBOUNCE_MS=120`，并保留旧请求丢弃。导入弹窗只保留一个全局搜索框，空搜索不展示默认列表、不加载默认想法、不显示 Tab / 类型筛选横条；搜索框不显示 placeholder 文案，禁止写“搜索”或“搜索想法、实体、规划...”这类说明文。键盘避让只交给共享 `BottomSheet` 壳层，`ImportCardModal` 禁止再监听 `Keyboard.addListener` 或维护 `keyboardHeight` 二次改高度。`searchNodes` 需覆盖标题 + 可检索正文/副标题/实体简介等字段，白板侧只过滤可导入的 thought / item / goal / project / habit 和已导入节点，禁止每个 tab 手写一套 title.includes 搜索。Stage / category 仍属于分组或分类语义，不作为普通导入卡片；结果列表必须在键盘弹起时保留稳定可见高度，禁止 FlatList 因弹层自然高度坍缩导致“搜到了但看不见” | ← 2026-05-05 导入搜索打通 / 2026-05-06 纯搜索收口 / 2026-05-07 键盘弹出收口 |
| 🔴 | **导入必须落到当前白板投影** | 导入 thought 走 `board_thought_items`，导入 item 走 `board_item_items`，普通白板导入 plan 走 `plans.board_parent_id`，panorama 导入 plan 走 `planning_board_items`；禁止出现“搜索能选中但 loadAll 后当前白板不显示”的假成功 | ← 2026-05-05 导入健康收口 |
| 🔴 | **多选删除禁止并发事务** | 白板编辑模式批量删除选中卡片时，必须按选中列表逐个 `await` 删除；禁止先 `map` 出删除 Promise 再 `Promise.all`。`deleteThought` 内部自带事务，并发启动会触发 SQLite `cannot start a transaction within a transaction` / `cannot rollback - no transaction is active`，导致只删一张或红屏 | ← 2026-05-08 多选删除事务冲突 |
| 🔴 | **照片是白板一等内容** | “照片/拍照”动作仍走统一 `runAction` 和现有图片持久化，但创建时必须写入 `WHITEBOARD_IMAGE_CARD_STATUS` 内部状态标记；`WhiteboardCard` 必须通过 `isWhiteboardImageOnlyCard` 强制渲染照片本身，禁止靠标题/正文为空的脆弱猜测，也禁止退化成显示“无题/日期”的普通想法模板；禁止把图片卡标记写进用户语义字段 `tag_label` | ← 2026-05-05 照片卡打通 / 图片卡显式化 |
| 🔴 | **空白长按径向菜单必须是同一组六槽入口** | `thought` / `warehouse` / `panorama` 的空白区长按都必须复用同一组“卡片 / 便签 / 照片 / 拍照 / 导入 / 分组”径向菜单；禁止为仓库白板另起“便签 / 导入实体”两项菜单，删的是提示文字，不是入口或动作能力。仓库白板可以承载普通白板本地卡片、便签、照片和手动分组，同时叠加实体分类投影；`panorama` 只是叠加当前规划投影：本地卡片、便签、照片、导入想法/实体仍按普通白板投影显示，导入目标/项目落到 `planning_board_items`，行动仍内嵌在项目卡片，不作为独立白板节点 | ← 2026-04-25 旧功能回归固化 / 2026-05-02 全景菜单统一 / 2026-05-05 全景普通白板收口 / 2026-05-08 仓库菜单统一 |
| 🔴 | **空白长按径向菜单支持滑动松手选择** | 空白长按触发径向菜单后，手指不松开继续滑到某个圆形项必须高亮，选中项变化或直接点选时触发一次轻量 selection haptic，松手或系统中断都必须自动收回；命中项才调用同一 `runAction`；高亮态必须复用 `getFlatPillChrome({ state: "selected" })` 的白色软浮卡与三层阴影，禁止黑色实心、halo 外圈、额外放大或紫色；`boardType='thought'` 的右上空槽必须提供“分组”并直接创建空白分组框 | ← 2026-04-27 长按滑动新增 / 2026-04-30 选中反馈统一 |
| 🔴 | **白板双端合同必须过工程门** | 改白板头部、卡片外壳、几何 helper、背景菜单、定位逻辑后，至少跑 `npm run audit:whiteboard-contract`；改 Android 收口时必须让它进入 `health:android`，否则不算真正完成双端统一 | ← 2026-04-20 合同固化 |
| 🔴 | **圆形工具按钮走共享 GlassAddButton** | 返回按钮、定位按钮等 `36–52` 圆形毛玻璃控件必须复用 `src/shared/components/ui/GlassAddButton.js`；白板页禁止再手写一套 BlurView 小圆按钮 | ← 2026-04-17 |
| 🔴 | **白板头部尺寸收口** | 左右圆形玻璃按钮统一 `40 × 40`、图标 `22`，复用想法详情页顶部按钮尺寸与阴影；中间标题胶囊高度统一 `40`。禁止白板头部再长出 34 / 36 / 38 混搭按钮或灰色内层按钮 | ← 2026-04-17 / 2026-05-05 顶部三控件统一 |
| 🔴 | **panorama 白板只特化规划卡片** | `boardType='panorama'` 时，特殊性只放在 `PlanWhiteboardCard` 和规划自动连线；Stage 只作为项目归属、周期约束和默认布局 lane，不生成、不加载、不渲染 `BoardGroupFrame`，禁止另写 stage-only 分组框组件 | ← 2026-04-18 UI0 / 2026-04-28 / 2026-04-30 / 2026-05-06 |
| 🔴 | **panorama 是普通白板 + 当前规划投影** | 统一规划白板由普通白板交互层和当前规划投影层组成：本地卡片/便签/照片/导入想法/实体按普通白板规则存在；Plans / Stages 派生的目标、项目必须来自当前未完成且仍在 `start_date` / `end_date` 窗口内的规划数据。不得通过白板隐藏/删除活跃目标、项目，也不得手动新建普通分组。删除、归档、重命名、阶段调整必须回到规划列表 | ← 2026-05-01 投影视图语义收口 / 2026-05-05 全景普通白板收口 |
| 🔴 | **panorama 右下定位控件不特殊化** | 全景白板右下定位必须复用普通白板同款圆形 `GlassAddButton`，禁止再显示“回到内容中心 / 项目行动百分比”这类大胶囊或规模摘要；全景特殊性只留在规划卡片和自动连线 | ← 2026-05-05 UI 收口 |
| 🟡 | **panorama 定位 = 回到内容中心** | 统一规划白板的 locate 动作仍应回到内容中心，而不是跳到左上角边界；这是行为差异，不是视觉差异 | ← 2026-04-18 UI0 / 2026-05-05 |
| 🔴 | **panorama 不生成 Stage 分组框** | `boardType='panorama'` 不渲染任何 Stage 分组框；历史重复 `stage_id` 分组、同名空分组和无效 `stage_id` 分组必须在布局准备阶段清理，渲染层也必须拒绝 panorama group 残留 | ← 2026-04-28 / 2026-04-30 / 2026-05-06 |
| 🔴 | **WhiteboardPreview 渲染三铁律** | ①禁内联骨架版 ②`overflow:hidden`必须是 fullSizeCard 直接父级 ③fullSizeCard 写死 `position:absolute,top:0,left:0` | ← 白屏 |
| 🔴 | **白板视口走统一 hook API** | `WhiteboardScreen` 只能依赖 `useCanvasGesture` 暴露的 `jumpTo()`、`getViewportCenter()`、`viewportBounds`、`scale`、`setScrollEnabled()`、`backgroundPanHandlers`、`handleScrollBeginDrag()`；iOS 发布窗口允许 `useCanvasGesture.ios.js` 使用原生 `ScrollView pinchGestureEnabled` 作为母版，但空白长按只能用专门的 canvas 空白触摸层承接被动 touch 监听，禁止 responder 抢占原生平移，也禁止靠 `target === currentTarget` 这类脆弱判断识别空白。iOS 初始 `jumpTo` 的 scroll 重试和 layout 补滚必须在用户开始触摸/拖动时取消，focus 刷新只 reload 数据不能重新居中。Android 继续在 adapter 层用共享 `translate + scale` 贴齐。禁止为了 Android 反向牺牲 iOS 原生缩放和卡片长按拖动手感 | ← 2026-04-24 iOS 母版恢复 / 2026-04-26 大画布 / 2026-04-29 iOS 平移手感 / 2026-04-30 空白长按回归 / 2026-04-30 初始滑动不回弹 |
| 🟡 | **Canvas 居中 + Pinch 公式** | Pinch: `newPanX = startPanX*ratio + (focal-W/2)*(1-ratio)` | ← focal 点公式差 |
| 🟡 | **仓库白板初始化顺序** | `ensureBoardPositions→ensureSubcategoryGroups→ensureItemBoardPositions→loadAll`；二级分类分组依赖 `board_groups.category_id`，该字段和历史 `stage_id` 必须由兼容迁移补齐；实体入框查询必须按 `board_id + category_id` 找当前白板分组，禁止只按 `category_id` 串到其他白板 | ← 实体浮在框外 / 2026-05-08 二级分类空白 |
| 🟡 | **State 快照 + 保存时机** | 分组框拖拽开始 snapshot；手势结束批量写 DB，禁止拖拽中写 | ← 卡顿 |
| 🔴 | **分组框交互四分区** | 标题胶囊点击只负责重命名；标题胶囊或框体空白静止长按到阈值后才拖动整个分组框；右下角手柄只负责缩放；编辑模式短按分组框体触发删除确认。标题胶囊禁止显示“长按拖动”等说明文字，删除入口不得混在重命名 prompt 里；`panorama` 不渲染 Stage 分组框，分组交互只适用于普通白板分组 | ← 2026-05-02 分组框交互收口 |
| 🔴 | **分组拖拽移动中禁止批量改卡片数组** | 分组拖拽时成员卡片只能通过 `groupDragPreview` 做轻量位移预览；禁止在 `handleGroupDragMove` 中 `setCards/setEntityCards/setPlanCards` 批量 map。松手写 DB 成功后，必须先把成员卡片最终坐标提交到本地 state 并清掉 preview，再 `loadAll()`；禁止让新坐标和旧 preview 同屏叠加，否则卡片会闪向拖动方向 | ← 2026-04-26 大画布性能 / 2026-05-04 preview 双叠加 |
| 🔴 | **完全框内卡片随分组移动** | 分组拖拽 snapshot 必须同时包含显式视觉成员和完全落在分组框内部的 thought / entity / plan 卡片；判断必须复用 `getWhiteboardCardFrame`。实体 `category_id` 和规划 `stage_id` 只是数据语义，不能作为分组拖拽成员判定；卡片拖出框后再次拖分组框必须不再跟随 | ← 2026-04-27 分组框拖拽语义 / 2026-05-04 拖出解绑 |
| 🔴 | **二次打开必须重读路由类型** | `useBoardType()` 不得只依赖首次 mount 的初始 state；当 React Navigation 复用 `Whiteboard` 路由实例时，必须按最新 `route.params` 重新同步 `boardType/categoryId/boardTypeReady`。显式参数优先，缺参才异步检测，避免二次打开用旧 thought/warehouse/panorama 类型读新白板导致空画布 | ← 2026-05-06 二次打开空白 |
| 🔴 | **生命周期刷新必须有过期保护** | `useWhiteboardLifecycle` 的初始化和 focus reload 必须能识别当前 board/type/category；`useWhiteboardData` 的异步 loaders 也必须在 setState 前确认当前 data key。旧异步刷新不得清空或覆盖新白板的 `cardPosMap` / state。focus 刷新只 reload 数据，不重新 `jumpTo`，但必须先确认自己仍属于当前白板实例 | ← 2026-05-06 二次打开空白 |

### 引擎层（cards / hooks）

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **引擎层依赖** | `engines/whiteboard/` 只 import `@shared/`，禁 import `@features/` | ← 引擎是基础设施 |
| 🔴 | **缩放修正** | 拖拽距离必须除以 `zoomScaleRef.current` | ← 缩放后位移不准 |
| 🔴 | **卡片移动必须长按确认** | thought / entity / plan 卡片只有在手指静止按住到阈值后才允许进入拖拽；阈值前发生滑动必须取消卡片拖拽并让白板平移接管，禁止滑动页面时误移动卡片 | ← 2026-04-29 卡片拖拽误触 |
| 🔴 | **手势阈值统一来源** | 卡片/便签/分组拖拽长按、空白长按菜单和移动取消阈值必须读取 `whiteboardGestureConfig.js`；禁止在各 hook / component 内散落 `200/260/5/6/8` 等手感常量 | ← 2026-05-01 手感语义收口 |
| 🔴 | **小记不生成独立白板节点** | 实体小记只在 EntityWhiteboardCard 内预览 | ← 2026-03-29 |
| 🔴 | **白板打开 BioDetail 保持源类型** | Thought 卡打开 BioDetail 后走 thought 自保存；Plan 卡打开 BioDetail 必须传真实 `goal/project/habit` type 且 onSave 返回 id，禁止传 legacy `type="bio"` 或继承外层非 thought onSave | ← 2026-04-30 |
| 🔴 | **content 预览去 Markdown** | 内容预览必须 `stripMarkdown()`，只显示纯文字 | ← 语法符号噪音 |
| 🔴 | **连线端口固定** | 创建时确定 `source_port/target_port` 存入 DB，拖拽中禁止切换 | ← 端口跳变 |
| 🔴 | **拖拽期间连线冻结** | `handleDragMove` 仅更新 `cardPosMap.current`，禁止 setState/setLinksVersion | ← iOS 崩溃 |
| 🔴 | **拖拽结束强制刷新** | `handleDragEnd` 末尾必须 `setLinksVersion(v=>v+1)` | ← 连线不吸附 |
| 🔴 | **per-link 独立小 SVG** | 每条连线独立 `<Svg>`(仅覆盖 bounding box) + React.memo，禁全画布 absoluteFill | ← CAShapeLayer 竞争崩溃 |
| 🔴 | **点阵背景性能降级必须视觉等价** | `GridLines` 允许因平台性能做实现级降级，但降级后也必须保留白板点阵视觉身份；禁止直接返回 `null` 让 Android 变成另一套空白背景。当前实现不得再用单个超大 `Svg` 铺满整张白板，否则会在 Android 上触发 `Canvas: trying to draw too large bitmap`；必须走分块平铺的小 `Svg` 网格 | ← 2026-04-21 Android 白板崩溃修复 |
| 🔴 | **大画布只渲染视口附近网格** | 画布尺寸、中心点、缩放上下限、网格 tile 尺寸必须来自 `whiteboardCanvasConfig.js`；`GridLines` 必须按 `viewportBounds + buffer` 生成可见 tile，禁止按完整逻辑画布预生成 `GRID_TILES`，否则 12000 逻辑画布会退化成 400+ 个背景 SVG | ← 2026-04-26 大画布 |
| 🔴 | **画布渲染层必须 memo 分层** | `WhiteboardCanvas` 只保留平台宿主和装配，实际背景/连线/卡片渲染必须收在 `WhiteboardCanvasLayers.js` 的 `WhiteboardGridLayer` / `WhiteboardLinkLayer` / `WhiteboardCardLayer`，三层都必须 `React.memo`，避免 viewport tile 更新带动整棵卡片树 | ← 2026-04-26 性能收口 |
| 🔴 | **二维画布禁止退回单轴 ScrollView** | 白板必须支持空白区单指双轴平移；如果实现里又只剩一层普通 `ScrollView`，Android 会天然退化成只能上下滑，视为直接破坏双端合同。空白区手势宿主必须是整张 canvas 根层，内容覆盖层只能 `pointerEvents="box-none"`，禁止再把背景手势藏到被 3000×3000 内容层完全压住的下层 sibling | ← 2026-04-21 Android 白板只能纵向滑动 |
| 🔴 | **viewport center 必须与 transform 同步** | 所有“在当前视口中心新增卡片/便签”的逻辑都依赖 `getViewportCenter()`；因此 `jumpTo()`、空白区拖动、双指缩放后的 `translate/scale` 必须同步回写内部 ref，不能只更新视觉层，否则用户点击 `+` 或长按新增后卡片会被创建到屏幕外，看起来像“没有功能” | ← 2026-04-21 Android 白板新增错位 |
| 🔴 | **useMemo 禁止副作用 DB 写** | `computedLinks` useMemo 纯计算无 DB 操作 | ← 触发写入风暴 |
| 🔴 | **re-export 同步** | 向 WhiteboardSubComponents 添加新组件时同步更新 re-export 列表 | ← import undefined |
| 🔴 | **setLinksVersion 节流≥60ms** | 连线版本号更新需节流 | ← 高频 SVG 更新崩溃 |
| 🔴 | **WhiteboardCard 基础材质读共享 token** | `WhiteboardCard` 的基础 surface / wash / rim 参数必须读取共享 `GLASS` token；白板独特语气只允许放在覆盖层，不要在卡片里继续手写第二套材质参数 | ← 白板材质分叉 |
| 🔴 | **白板内容卡片双端共用静态表面合同** | 白板卡片属于内容层，不是系统悬浮控件；thought/entity/plan 卡片都必须优先使用静态 `surface + wash + rim` 合同，禁止 iOS 继续用实时 BlurView 而 Android 退化成另一套视觉，从产品上制造双端分叉 | ← 2026-04-20 双端白板统一 |
| 🔴 | **三类卡片共用同一外壳 helper** | `WhiteboardCard` / `EntityWhiteboardCard` / `PlanWhiteboardCard` 的选中边框、基础阴影、surface/wash 统一走 `src/engines/whiteboard/cards/whiteboardCardChrome.js`；业务差异只能写在内容层，不得再各自发明壳子 | ← 2026-04-20 双端白板统一 |
| 🔴 | **卡片描边必须缩放不变** | 三类卡片的 rim / selected border 必须走 `getWhiteboardCardBorderStyle({ zoomScale })`；禁止直接在卡片样式里写 `StyleSheet.hairlineWidth`，否则缩小画布时描边会被 scale 到亚像素并消失 | ← 2026-04-25 缩小后卡片边框消失 |
| 🔴 | **白板几何统一走 geometry helper** | 连线命中、分组框包围、定位回中、初始视口锚点都必须复用 `src/engines/whiteboard/whiteboardGeometry.js`；禁止在 hook / subcomponent 内继续写死 `CARD_W=170` 这类 thought-only 假设 | ← 2026-04-20 双端白板统一 |
| 🔴 | **分组框也是可连接白板节点** | 编辑模式下 `BoardGroupFrame` 必须渲染同一套 `PortDot`，节点 ID 固定为 `group_<board_groups.id>`；其 `x/y/width/height` 必须同步到 `cardPosMap`，读取 links 时必须把分组框纳入当前白板节点集合 | ← 2026-04-27 分组框连线 |
| 🔴 | **白板连线允许同源一对多** | 同一个 thought / entity / plan / group 节点必须能同时连向多个不同目标；已有连线 source 端点被拖到新卡片时应新增分支，不能删除或重连掉原连线；DB 唯一键只限制同一 source-target-origin 重复边，不得退化成 source 唯一 | ← 2026-04-29 同源多连 |
| 🔴 | **白板连线只读写白板语义来源** | 普通白板 `getBoardLinks` 只读 `link_origin='whiteboard'`；仓库白板必须按当前 `categoryId` 收集实际可见实体节点，未分类白板也必须允许 `entity_ → entity_` 连线读回；规划白板 `getPlanningBoardLinks` 只读 `whiteboard` + 系统目标项目线 `auto_goal_project`；两者都必须保证两端属于当前白板节点集合。重连、删除、修改 label 必须把 `whiteboard` 传入 `deleteLink` / `updateLinkLabel` | ← 2026-04-28 关系语义污染收口 / 2026-05-04 实体互连 |
| 🔴 | **点阵背景双端都必须可见** | 白板点阵背景是基线视觉身份，不能因为平台不同直接消失；若 Android 性能受限，也必须提供等价实现，禁止返回 `null` | ← 2026-04-20 双端白板统一 |
| 🔴 | **点阵不能被 canvasReady 阻断** | `canvasReady` 只表示初始化定位是否完成，不能决定 `WhiteboardCanvas` 是否挂载点阵、手势宿主和内容层；`WhiteboardScreen` 禁止再把 `canvasReady` 作为 prop 传给 `WhiteboardCanvas`；数据加载或布局准备异常时也必须先显示点阵白板，禁止退回只有头部和空背景的纯空白页 | ← 2026-05-06 二次打开空白兜底 |
| 🔴 | **panorama 规划卡语义对齐** | `PlanWhiteboardCard` 在 panorama 下必须表达“goal=摘要节点 / project=执行单元”，项目卡要显示行动完成度与预览，不得回退成旧的泛用标签卡 | ← 2026-04-18 UI0 |
| 🟡 | **Stage 不进入分组框视觉层** | 带 `stage_id` 的历史 `board_groups` 只允许作为清理对象；规划白板不得把 Stage 渲染为蓝色底、schedule 配色、灵魂色边界、中性灰虚线框或任何“阶段分组”提示 | ← 2026-04-28 / 2026-04-30 / 2026-05-06 |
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
| `src/features/Thought/screens/WhiteboardScreen.js` | 全屏白板主体 |
| `src/features/Thought/components/BoardGroupFrame.js` | 分组框组件 |
| `src/engines/whiteboard/cards/WhiteboardCard.js` | 想法卡片 |
| `src/engines/whiteboard/cards/EntityWhiteboardCard.js` | 实体卡片 |
| `src/engines/whiteboard/cards/PlanWhiteboardCard.js` | 规划卡片 |
| `src/engines/whiteboard/cards/PortDot.js` | 连接端口点 |
| `src/engines/whiteboard/hooks/useCardDrag.js` | 卡片拖拽 hook |
| `src/engines/whiteboard/hooks/useWhiteboardLinks.js` | 连线计算 hook |
| `src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js` | 径向菜单 hook |
| `src/engines/whiteboard/whiteboardMedia.js` | 白板图片卡内部状态标记、图片 URI 解析与 image-only 判定 |
| `src/engines/whiteboard/hooks/useCanvasGesture.shared.js` | 白板手势共享基座（统一 API / transform 真相源） |
| `src/engines/whiteboard/hooks/useCanvasGesture.ios.js` | iOS 白板手势平台入口 |
| `src/engines/whiteboard/hooks/useCanvasGesture.android.js` | Android 白板手势平台入口 |
| `src/engines/whiteboard/whiteboardGeometry.js` | 白板几何真相源（宽高/命中/视口/包围） |
| `src/engines/whiteboard/cards/whiteboardCardChrome.js` | 白板卡片统一外壳（surface / wash / rim / shadow） |
| `src/engines/whiteboard/WhiteboardPreview.js` | 缩略图预览 |
| `src/engines/whiteboard/WhiteboardSubComponents.js` | 网格线+端口+菜单 |
| `src/shared/database/board/boardThoughts.js` | 想法白板私有卡/导入投影映射数据闭环 |
| `src/shared/database/schema/databaseDdl.js` | `board_thought_items` 投影表结构 |
| `src/features/Schedule/components/LinkedThoughtsSection.js` | 沉淀区（消费 WhiteboardPreview） |
| `scripts/check_whiteboard_contract.js` | 白板双端合同工程门 |
| `docs/contracts/whiteboard_dual_platform_contract.md` | 白板双端合同文档 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 连线数据 createLink/deleteLink | `eng-relationship-graph` |
| 拖拽手势原则 | `sys-gesture-principles` |
| 白板双端分层 / `.ios/.android` / 平台边界 | `sys-platform-layering` |
