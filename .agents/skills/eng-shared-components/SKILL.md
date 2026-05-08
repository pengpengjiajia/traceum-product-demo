---
name: eng-shared-components
description: 涉及 DraggablePillRow、GlassEditBar、ItemCard 等跨模块共享组件修改，或询问共享组件层是否可收尾、可发布、可上架时必须参照
depends: [sys-dev-principles, sys-ui-design, sys-platform-layering]
---

# 共享 UI 组件 (Shared Components)

> **核心约定**：本 skill 中的每个组件同时被 **多个模块** 使用。
> 修改前必须 `grep -r "组件名" src/ --include="*.js" -l` 确认全部使用方。
> **禁止只改一处就声称完成。**
> **收尾判断**：凡是询问共享组件层是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。
>
> **平台约束**：凡是改 `GlassAddButton` / `FloatingGlassPill` / `GlassEditBar` / `GlassCard` 的 Android fallback、dense blur、双圈、脏边、材质差异，必须同时加载 `sys-platform-layering`。平台降级只能收在共享组件里，不能各页面自己补丁。

## 影响范围速查表

| 组件 | 文件 | 使用模块 |
|------|------|---------|
| `Bounceable` | `src/shared/components/ui/Bounceable.js` | **全局** |
| `GlassAddButton` | `src/shared/components/ui/GlassAddButton.js` | mod-warehouse, mod-thought-editor, eng-whiteboard |
| `FloatingGlassPill` | `src/shared/components/ui/FloatingGlassPill.js` | eng-whiteboard |
| `ToolbarIconButton` | `src/shared/components/ui/ToolbarIconButton.js` | mod-warehouse, mod-thought-editor |
| `InlineIconButton` | `src/shared/components/ui/InlineIconButton.js` | mod-warehouse, mod-thought-editor, mod-tidal-flow |
| `SearchOverlay` | `src/shared/components/ui/SearchOverlay.js` | mod-warehouse, mod-thought-editor, mod-schedule-homepage |
| `BottomSheet` | `src/shared/components/ui/BottomSheet.shared.js` | mod-goal-system, mod-thought-editor, shared option/context pickers |
| `MetaBadge` | `src/shared/components/ui/MetaBadge.js` | mod-goal-system, mod-schedule-homepage |
| `SectionHeaderRow` | `src/shared/components/ui/SectionHeaderRow.js` | mod-warehouse, mod-goal-system, mod-thought-editor |
| `DisclosureRow` | `src/shared/components/ui/DisclosureRow.js` | mod-warehouse, mod-goal-system |
| `EmptyStateBlock` | `src/shared/components/ui/EmptyStateBlock.js` | mod-warehouse, mod-goal-system, mod-tidal-flow, profile |
| `InlineCreateAction` | `src/shared/components/ui/InlineCreateAction.js` | mod-warehouse, mod-goal-system |
| `WheelPickerSheet` | `src/shared/components/ui/WheelPickerSheet.js` | mod-schedule-homepage, CustomCalendarModal |
| `CustomCalendarModal` | `src/shared/components/ui/CustomCalendarModal.js` | mod-warehouse, mod-thought-editor, mod-goal-system, mod-schedule-homepage |
| `WheelPicker` / `wheelPickerTokens` | `src/shared/components/ui/WheelPicker.js`, `src/shared/components/ui/wheelPickerTokens.js` | mod-schedule-homepage, CustomCalendarModal |
| `DraggablePillRow` | `src/features/Warehouse/components/DraggablePillRow.js` | mod-warehouse, mod-thought-editor |
| `SelectionPill` | `src/shared/components/ui/SelectionPill.js` | non-draggable 分类/标签/色板切换胶囊 |
| `GlassEditBar` | `src/shared/components/ui/GlassEditBar.js` | mod-warehouse, mod-thought-editor |
| `GlassCard` | `src/shared/components/ui/GlassCard.js` | mod-warehouse, mod-tidal-flow, schedule detail |
| `ItemCard` | `src/features/Warehouse/components/ItemCard.js` | mod-warehouse |

### 共享材质壳层的平台入口合同

- `GlassAddButton`、`FloatingGlassPill`、`GlassEditBar`、`GlassCard` 统一保持根路径 import 不变
- 结构与 token 真相只允许放在 `*.shared.js`
- iOS / Android 差异只允许下沉到同名 `*.ios.js` / `*.android.js`
- `*.shared.js` 禁止 direct `Platform.OS`
- 页面和 feature 层禁止再补第二套 `BlurView + wash + border`

## Bounceable 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **外层定界，内层涂色** | 视觉边界（颜色、圆角）写在 `contentStyle`；`style` 仅传 margin/width 等布局占位。否则缩放时"灵肉分离" |
| 🔴 | **阴影与背景分离** | 阴影属性留在外层 `style`，绝不放 `contentStyle`。否则 iOS 强制截取低清位图 → 文字锯齿模糊 |
| 🟡 | **矢量嵌套缩放防护** | 内容本身有 `transform:[{scale}]`（如白板缩略图）时，必须 `shouldRasterizeIOS={true}` + `rasterizationScale={PixelRatio.get()}` |

## DraggablePillRow 铁律

### Visual Contract

| 状态 | 高度 | 背景 / 边框 | 阴影 | 文字 |
|------|------|-------------|------|------|
| `inactive` | `32` | 浅色主题用比旧版更淡的极淡灰体块 + 柔和 `1px` 结构边界；禁止裸字悬空，也禁止重灰实体块或硬线框 | L0 | `13px` / `500` / `textSecondary` |
| `selected` | `32` | 接近实体状态选中态的白色软浮卡；干净白面 + 连续极轻灰色 rim，底部轻压边可略重；禁止顶部边界消失成断圈 | `PILL.shadowSelectedLayers` 三层黑色弥散，弱于 spotlight | `13px` / `600` / `textPrimary` |
| `spotlight` | `32` | 首页迁移目标不再使用实色/黑色高光，必须复用普通 `selected` 白色软浮卡视觉 | `PILL.shadowSelectedLayers` 三层黑色弥散，弱于系统级 L2 | `13px` / `600` / `textPrimary` |
| 尺寸铁律 | `32` | 圆角必须等于高度 / 2 | 不允许自造第二套胶囊比例 | 不允许使用 `14px` |

选中切换动效：普通 `selected` 允许 `120-180ms` 的软点亮过渡，必须同时包含“新选中项点亮”和“旧选中项灰下去”。实现方式为目标静态 token surface 常驻底层，旧状态 token surface 作为绝对覆盖层做 `opacity` 淡出，同时驱动 `PILL.shadowSelectedLayers` 的 `shadowOpacity`；状态变化后的第一帧必须直接进入过渡层，禁止先渲染静态目标态再切回过渡态造成二次闪烁；动画结束后不得替换成另一套 surface 树，必须自然露出底层静态 selected / inactive 结果，禁止留下额外边框、位移、缩放或更重阴影。系统级 `spotlight` 仍是离散高光态；首页迁移目标虽然传入 `spotlightId`，视觉必须按普通 `selected` 白色软浮卡渲染，不接入 L2、黑色实底或灵魂色实底。

首页根视图里的 `DraggablePillRow` 左右 padding、行间距与子行间距必须读取 `src/shared/theme/homeLayout.js`，保持想法 / 仓库 / 当下首页骨架一致；组件自身继续只负责胶囊行，不在调用页面手写临时 padding/gap。

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **moveMode 不拦截点击** | `moveMode=true` 禁止 `pointerEvents='none'`，触摸事件必须穿透到 Pressable |
| 🔴 | **moveMode 无灰显** | `moveMode=true` 禁止修改 opacity |
| 🔴 | **编辑与移动互斥** | PanResponder 拖拽排序仅在 `isEditing && !moveMode` 时挂载 |
| 🔴 | **胶囊固定 32** | 高度必须固定 `32`，圆角 = `16` |
| 🔴 | **inactive 不是裸字** | 未选中胶囊必须有比旧版更淡的极淡灰体块和可见但克制的 `1px` 结构边界，禁止只留文字漂在页面上，也禁止恢复重灰实体块 |
| 🔴 | **平面胶囊禁用玻璃 bevel** | 分类/过滤/模板切换胶囊禁止使用 `BlurView` 或顶部白亮边；否则浅色主题会像“没填满” |
| 🔴 | **平面胶囊不用颜色插值** | 视觉状态必须读取 `inactive / selected / spotlight` token；普通选中动效只能用 inactive / selected 两层 token surface 的 `opacity` 交叉淡入淡出，不要用 `Animated.interpolate()` 直接算背景或边框颜色 |
| 🔴 | **点亮必须有灰下去** | 普通选中切换要同步做新项点亮、旧项灰下去、阴影淡入淡出；禁止改变胶囊最终尺寸、位置、边框、背景、阴影结果，禁止把 selected 升级成 spotlight |
| 🔴 | **动画驱动隔离** | `pressScale / dragScale / selected scale / translateY / opacity` 必须保持同一 native-driver 链路；`shadowOpacity` 若需要 JS-driver，必须使用独立 `Animated.Value`，禁止和 native-driven 值相乘或共用 |
| 🔴 | **普通选中态不再染灰** | 仓库 / 想法 / 模板切换等普通 selected 胶囊必须读取 `PILL.selectedFill*` 白色软浮卡 token；禁止回到黑色/灵魂色 alpha 灰底 |
| 🔴 | **普通选中态必须有实体状态级阴影感** | 普通 selected 胶囊必须读取 `PILL.shadowSelectedLayers`，形成接近实体状态按钮的三层黑色弥散；禁止退回 `SHADOW.light` 导致选中态发平 |
| 🔴 | **迁移目标也用白色选中态** | 仓库/想法首页移动模式里的 `spotlightId` 只表示候选目标语义，视觉必须降级为普通 `selected` 白色软浮卡；禁止黑色、灵魂色实底或 L2 彩色高光 |
| 🔴 | **编辑角标走 InlineIconButton 合同** | 分类胶囊右上角的重命名/删除角标属于内容内小图标动作，默认复用 `InlineIconButton`；不要在 feature 层手写一颗 20px 的 `BlurView` 小玻璃 |
| 🟡 | **activeId 控制高亮** | 组件内部不做选中逻辑，只做渲染 |
| 🔴 | **selected 与 spotlight 分离** | 普通选中态不得默认升级成高亮悬浮态；只有系统高光胶囊才能使用 L2 |
| 🔴 | **胶囊文字 13** | 文字统一 `13px / 500`，禁止回到 `14px` 孤岛字号 |

## SelectionPill 铁律

`SelectionPill` 是 `DraggablePillRow` 视觉状态机的非拖拽版本，服务底部 sheet、详情页标签、色板分组、模板切换等“点击选择”场景。它与 `DraggablePill` 共用 `SelectionPillSurface`，业务层只传 `selected/state`，不在页面里手写 `Pressable + View + Text` 的胶囊。

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **非拖拽选择胶囊必须复用** | 色标、标签、筛选、色板分组这类点击选择项默认使用 `SelectionPill`；只有可拖拽排序分类才使用 `DraggablePillRow` |
| 🔴 | **点亮逻辑同源** | selected / inactive 必须走 `SelectionPillSurface` 的两层 token surface 交叉淡入淡出：选中 `150ms`，退出 `130ms`，并驱动 `PILL.shadowSelectedLayers` 阴影淡入淡出 |
| 🔴 | **选中不靠符号补救** | 普通选中态由白色软浮卡和三层弥散阴影表达；不要再用 `✓`、蓝色实心、灰色染色块弥补状态不清 |
| 🔴 | **inactive 不像 disabled** | 未选中只读 `getFlatPillChrome(inactive)`，禁止把普通可点击项做成低透明、浅灰不可点或虚弱裸字 |
| 🔴 | **动作胶囊与业务选项互斥** | `+ 添加`、`新增模板`、`添加标签` 这类展开/创建动作如果作为同一行的当前模式入口，展开态可以 selected，但必须让同组业务选项全部 inactive；禁止动作和业务项双选。展开后不要继续叠虚线动作边界，未展开态才保留动作语义 |
| 🔴 | **首行阴影不被裁切** | `SelectionPill` selected 默认有三层弥散阴影；普通 BottomSheet / ScrollView 顶部首行必须预留 shadow guard，禁止让阴影在 sheet 顶部被裁成一条直线。`ColorLabelPicker` 也不例外，必须保留 selected shadow，并通过内容 padding / edge guard 解决裁切。 |
| 🔴 | **首尾阴影不被裁切** | `SelectionPill` 放在可滚动或 wrap 容器中时，普通 selected 阴影场景左右两侧也必须预留 shadow guard；列表型整行胶囊还必须让 selected 项高于相邻行，避免阴影被下一行压住。禁止首个/末个 selected 胶囊的阴影被 ScrollView 内容边界切断，也禁止为了避免裁切而关闭 `selectedShadowEnabled`。 |
| 🟡 | **选择不自动关闭 Sheet** | 胶囊选择器里的业务选项点击后只保存并更新 selected，保持 sheet 打开；退出交给顶部遮罩/空白区域或显式关闭动作，避免用户连续选择时被打断 |
| 🟡 | **状态真相在调用方** | 组件不推断业务选中项；`currentColorType`、`activePalette`、`activeId` 等由调用方持有并传入 |

## GlassEditBar 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **isVisible 仅绑定页面模式** | 严格绑定页面自己的编辑/选择模式 state：仓库用 `isEditing`，想法用 `isSelectionMode`；禁叠加 `selectedIds.size > 0` |
| 🔴 | **材质参数只读 FLOATING_PILL** | 底部编辑胶囊的 blur / surface / wash / border / bevel 统一来自 `src/shared/theme/designTokens.js` 的 `FLOATING_PILL`，与主 TabBar 同源；禁止页面内另写第二套 `25/40`、局部强度调节或复制一份编辑栏材质 |
| 🔴 | **编辑条是导航壳层的模式切换** | GlassEditBar 可以保留文字标签，但外壳高度、圆角、材质、阴影必须贴近底部 TabBar；禁止竖分割线、分段工具栏感或铺满全宽 |
| 🔴 | **操作后不退出编辑** | 置顶/移动/删除后清空 selectedIds 但不退出编辑模式 |
| 🔴 | **移动确认文案跟 moveMode** | 仓库/想法的移动按钮文案和图标只能由 `isMoveMode` 决定；`isMoveReady` 只控制禁用态，禁止无效目标时退回显示「移动」 |
| 🟡 | **移动模式重置** | 退出编辑/选择模式时同时重置 isMoveMode + moveTargetId（仓库为 moveTargetCatId，想法为 moveTargetCategoryId） |

## GlassCard 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **GlassCard 参数只读 GLASS** | `BlurView`、surface、wash、rim light 必须统一来自 `src/shared/theme/designTokens.js` 的 `GLASS` token；禁止继续读旧 `WallpaperContext.glassIntensity` 或页面里硬写 `25/40` |
| 🔴 | **亮暗档位只跟壁纸** | `GlassCard` 和它的 feature 变体只允许按 `useWallpaper().isWallpaperDark` 或等价的页面明暗态选择 light/dark 档 |
| 🔴 | **feature 变体不复制第二套材质** | 局部玻璃变体可以保留结构差异，但必须继续读取同一套 `GLASS` token，不能复制独立的 wash / border / blur 常量 |

## GlassAddButton 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **圆形玻璃控件必须复用** | 页面级加号、白板定位、白板返回等 `36–52` 的圆形毛玻璃工具按钮必须复用 `GlassAddButton`，禁止页面内重复手写 `BlurView + wash + border` |
| 🔴 | **只服务悬浮覆盖场景** | 只有覆盖内容的圆形按钮才允许接入 `GlassAddButton`；首页/列表页顶部裸工具图标不要误用成毛玻璃 |
| 🔴 | **单一圆面** | 结构只允许 `BlurView + Glass Wash + Rim Light + icon`，禁止叠 `Inner Bevel` 或顶部白亮边 |
| 🔴 | **L2 三层阴影收在 shared** | `GlassAddButton.shared.js` 必须使用 L2 三层弥散阴影（氛围光 / 弥散光 / 本影）；禁止 feature 页面给单个玻璃按钮补局部阴影 |
| 🔴 | **玻璃参数唯一来源** | `GlassAddButton` 的 blur / surface / wash / border / bevel 必须通过 `getFloatingGlassMaterial()` 读取 `FLOATING_PILL`，与底部 TabBar、`FloatingGlassPill` 同源；`GLASS_CONTROL` 只保留默认尺寸 / icon 尺寸兼容。亮暗档位只由 `useWallpaper().isWallpaperDark` 选择，当前不存在 `WallpaperContext.glassIntensity` 用户入口 |
| 🔴 | **shared/ios/android 三段分层** | 圆形玻璃按钮的结构真相放 `GlassAddButton.shared.js`；dense blur 只在 `GlassAddButton.ios.js` 注入；Android 只允许单面 fallback 壳层 |
| 🔴 | **Android 不准硬上 dense blur** | 安卓端若出现双圈、内缩边或糊边，必须在共享组件内退化为 `single-surface fallback`（同源 token 的单层材质面），禁止在页面局部再叠第二个圆或单独修一页 |
| 🟡 | **尺寸通过 size prop 收口** | 默认圆形工具为 `36`；BioDetail 阅读详情顶部返回/更多为 `40`；FAB 可到 `52`。尺寸变化只通过 `size/iconSize`，不要页面手写圆面样式 |
| 🟡 | **行为参数透传** | 命中区、触感、禁用态、图标偏移通过 props 透传，不要为细节差异复制一份组件 |

## FloatingGlassPill 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **浮动玻璃胶囊必须复用** | 白板顶部标题胶囊、白板工具胶囊等浮动玻璃胶囊必须复用 `FloatingGlassPill`，禁止页面内再手写一套 BlurView 胶囊 |
| 🔴 | **白板标题胶囊是真值源** | 浮动胶囊高度固定 `38`、圆角固定 `19`、描边使用更清楚的结构边界；它不同于 `DraggablePillRow` 的 32 高平面切换胶囊 |
| 🔴 | **浮动胶囊参数同源** | `FloatingGlassPill` 统一通过 `getFloatingGlassMaterial()` 读取 `FLOATING_PILL` token；亮暗档位只由 `useWallpaper().isWallpaperDark` 选择，禁止页内再造独立强度开关 |
| 🔴 | **overlay 用于覆盖画布的可辨认玻璃** | `FloatingGlassPill materialVariant="overlay"` 只用于白板头部等覆盖点阵/内容的场景；它必须降低浅色 surface、提高 blur 强度并保留结构 rim，避免白底上退化成普通白色实底 |
| 🔴 | **shared/ios/android 三段分层** | 浮动玻璃胶囊的结构真相放 `FloatingGlassPill.shared.js`；iOS dense blur 与 Android fallback 分别停留在各自平台入口 |
| 🔴 | **Android 胶囊同样单面退化** | 安卓端浮动胶囊若材质层叠产生双轮廓，只能在 `FloatingGlassPill` 内退化为单层材质面；禁止白板、详情页各写一套平台特判 |

## ToolbarIconButton 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **首页头部工具图标走裸图标合同** | 仓库首页、想法首页及类似列表页顶部动作按钮必须使用 `ToolbarIconButton` 或同等 `36 hit area + 22 icon` 的裸图标按钮，不包毛玻璃 |
| 🔴 | **不能冒充悬浮玻璃按钮** | 这类按钮只负责点击范围与对齐，不负责材质感；禁止给它临时加边框、淡底或 blur |
| 🔴 | **详情 modal 头部也走这套** | `PageSheetHeader`（历史命名保留）及其右上角更多按钮同样属于裸图标合同，不属于悬浮毛玻璃合同 |
| 🔴 | **modal / bottom sheet 头部也优先走这套** | 局部弹层、bottom sheet、全屏 modal 的返回 / 关闭 / 更多按钮，只要不是覆盖内容的玻璃悬浮按钮，默认都先使用 `ToolbarIconButton` |
| 🔴 | **全景页头部动作也走这套** | `PlanPanoramaScreen`、仓库详情等页面顶部的地图 / 视图切换 / 保存 / 返回，只要不覆盖内容，都按裸图标合同处理 |

## InlineIconButton 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **内容内小图标动作必须复用** | 搜索清空、字段删除、图片移除、折叠箭头、时间步进箭头等内容内部的 icon-only 动作默认使用 `InlineIconButton` |
| 🔴 | **默认尺寸固定** | 常规态容器 `28`、图标 `18`；紧凑销毁态允许缩到 `20 / 12`，但仍通过同一组件传参实现 |
| 🔴 | **允许轻底色，不许变成第五类按钮** | 需要极淡底色或红色销毁圆点时，通过 `backgroundColor / border` 轻调；禁止页面手写新的 icon-only 结构 |
| 🔴 | **不能冒充头部或玻璃按钮** | 顶部 header / modal 头部动作用 `ToolbarIconButton`；覆盖内容的浮动圆按钮用 `GlassAddButton`；不要混用 |

## SearchOverlay 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **搜索只做搜索** | 搜索覆盖层只保留搜索框、取消和结果列表；禁止恢复状态筛选、分类筛选、结果统计或历史筛选胶囊 |
| 🔴 | **空 query 不展示全量数据** | `query.trim()===""` 时结果列表为空，避免打开搜索页就把当前首页内容搬进搜索页 |
| 🔴 | **过滤逻辑由调用方提供** | `SearchOverlay` 只负责 query 生命周期和列表壳层，不内置仓库状态、想法类型或规划类型等业务筛选 |
| 🔴 | **全局搜索走 `searchFn`** | 想法首页、仓库首页这类需要跨分类/跨想法堆检索的入口必须传异步 `searchFn`，禁止把当前屏幕 `displayItems/getFlatItems` 传给 `data` 后只做局部 `title.includes`；`SearchOverlay` 负责 120ms 防抖与旧请求丢弃，业务层负责 DB 查询和结果水合 |
| 🔴 | **首页搜索框不写业务占位词** | 仓库首页、想法首页的全屏搜索框只保留搜索 icon + 输入光标，禁止显示“搜索实体 / 搜索想法”等背景占位字；结果布局固定为仓库 3 列、想法 2 列 |
| 🔴 | **结果点击先关闭搜索层** | `SearchOverlay.renderItem` 必须接收并向业务卡片传递 `closeSearch`；搜索结果进入详情 / 想法堆 / 白板前先调用 `closeSearch`，搜索层不是导航栈一层。详情页返回只能回到对应首页或来源页，禁止回到残留搜索页 |

## BottomSheet 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **壳层只管高度/遮罩/关闭** | `BottomSheet` 不承载业务颜色语义；业务选择器若必须锁定浅色面，只能通过 `surfaceColor` 显式传入，不要在业务层复制全屏 Modal 壳层 |
| 🔴 | **禁止深色全屏选择器残留** | 目标/项目/实体等公共选择器必须是受控高度 sheet；不要退回 `flex:1` 黑色页面背景或大块深色列表卡 |
| 🔴 | **下拉关闭只挂 grabber** | `BottomSheet` 的 PanResponder 只能挂在顶部 grabber 命中区；禁止挂在整张 sheet/card 上，否则标题区、搜索框和列表下滑会误触关闭 |

## MetaBadge 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **头部中心小徽章必须复用** | 通用详情 modal 中心语义徽章底层统一走 `MetaBadge`，禁止页内再手写一套 `icon + 11px 文字 + 细描边`；Schedule 的行动/项目/长期目标详情必须使用下方包装层规则 |
| 🔴 | **Schedule 详情必须走包装层** | 行动 / 项目 / 长期目标详情顶部上下文胶囊必须复用 `src/features/Schedule/components/ScheduleDetailContextBadge.js`；该包装层底层使用 `MetaBadge`，但固定为无 leading 图标、约 28px 高、「灵魂色 · 类型」+ 下拉箭头 |
| 🔴 | **只承载元信息，不承载主操作** | 它只用于颜色标签、类型标签、轻量状态 badge；不要拿来冒充主 CTA 或切换胶囊 |
| 🔴 | **字级默认固定** | 普通 `MetaBadge` 默认 `11px / 600 / letterSpacing 1.2`，前后图标分别用 `10 / 12` 附近的系统值；Schedule 详情上下文胶囊以 `ScheduleDetailContextBadge` 的紧凑正文级 `13 / 500 / letterSpacing 0` 合同为准 |

## SectionHeaderRow 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **内容分区标题必须复用** | 卡片内标题行、区块标题行、列表上方小节标题默认使用 `SectionHeaderRow`，不要每页重写一套 `View row + Text + 右侧按钮` |
| 🔴 | **右侧只放轻操作** | `right` 只能放 `InlineIconButton`、`ToolbarIconButton`、计数或“全部 →”等轻量补充，不承载大按钮 |
| 🔴 | **可点击标题行也走同一骨架** | 需要整行点击时使用 `SectionHeaderRow.onPress`，不要再额外包一层自造标题结构 |

## DisclosureRow 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **关联/折叠/跳转行必须复用** | 目标归属、展开折叠、详情跳转等“标题 + chevron”行统一用 `DisclosureRow` |
| 🔴 | **箭头语义唯一** | 普通跳转用 `chevron-forward`；折叠态只允许 `expanded → up/down`，禁止页面内混出另一套箭头规则 |
| 🔴 | **别退回手写面包屑行** | 需要加图标、subtitle、右侧 slot 都在这个骨架内做，不要回到裸 `Bounceable + Ionicons + Text` |

## EmptyStateBlock 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **空状态统一结构** | icon / title / hint 的层级与间距统一走 `EmptyStateBlock`，禁止每页重新手调 `marginTop`、`opacity`、`paddingHorizontal` |
| 🔴 | **允许无图标小空态** | 卡片内的小空态可以不传 icon，但仍使用同一组件；不要退回单独一行灰字 |
| 🔴 | **文字层级固定** | title = 15px 主文，hint = 13px 次文；局部弱化只改颜色和字重，不改结构 |

## InlineCreateAction 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **加号 + 文案创建入口必须复用** | “添加数据项 / 添加区块 / 添加阶段 / 添加项目 / 添加状态”这类入口统一走 `InlineCreateAction` |
| 🔴 | **只允许 bare / dashed 两态** | 常规行内新增用 `bare`；大块占位式新增用 `dashed`；禁止页内再造第三套加号入口 |
| 🔴 | **不要冒充头部按钮** | 它服务内容区新增，不服务 header icon-only 按钮，也不服务悬浮玻璃按钮 |

## CustomCalendarModal 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **日期选择只用三列滚轮** | 年 / 月 / 日 三个垂直滚轮是唯一日期选择 UI；禁止恢复月历网格、星期标题、左右滑月或年月二级选择器 |
| 🔴 | **日期 / 时间滚轮同轴** | `CustomCalendarModal` 和行动时间 `WheelPicker` 必须读取 `wheelPickerTokens` 的同一套行高、可见行数、选中高亮、文字状态和吸附间距；禁止在日期或时间选择器里各自定义 `ITEM_HEIGHT`、蓝色选中态或另一套高亮轴 |
| 🔴 | **日期 / 时间同底部壳层** | 日期选择和行动时间选择都必须复用 `WheelPickerSheet` 的底部 sheet 边界；禁止日期选择恢复居中浮卡或时间选择在业务层手写第二套 Modal 壳 |
| 🔴 | **接口不变** | 继续接收 `visible / onClose / onDateSelect / selectedDate / title`，并通过 `onDateSelect("YYYY-MM-DD")` 提交；调用方不感知内部 UI |
| 🔴 | **合法日期自动收敛** | 年/月变化后 day 必须 clamp 到该月最大天数，避免 2 月 31 日这类无效日期 |

## ItemCard 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **expo-image source 格式** | 用 `source={path}` 字符串，禁 `source={{ uri: path }}` |
| 🔴 | **置顶图标样式** | 裸图标（无色块背景），textShadow 紫色散光 |
| 🔴 | **长按进编辑模式** | 长按优先级最高，禁止附加 PanResponder |

## 修改协议（🔴 强制）

1. Grep 影响范围
2. 逐个加载关联 Skill
3. 逐条核对铁律
4. 在所有使用模块中验证
5. 回写 SKILL

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 仓库首页使用 DraggablePillRow | `../mod-warehouse/resources/home-screen.md` |
| 想法页使用 DraggablePillRow | `../mod-thought-editor/resources/thoughts-screen.md` |
| UI 样式规范 | `sys-ui-design` |
| 共享材质壳层的 Android / iOS 分层与 fallback | `sys-platform-layering` |
