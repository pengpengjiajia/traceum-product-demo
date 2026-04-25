# 减熵 App 平台分叉白名单

> 日期：2026-04-21
> 目标：把“修 Android 不伤 iOS”收紧成更细的执行规则。
>
> 这份文档回答两个问题：
>
> 1. 现在仓库里，哪些 `Platform.OS` 还被临时允许存在？
> 2. 以后如果真的要新增 `.ios/.android` 分文件，只能落在哪些根路径？

---

## 总原则

平台分叉不是不能有，而是必须满足：

- **产品真相共享**
- **实现差异隔离**
- **共享主干页面中立**

因此，平台分叉只能出现在：

- platform/service bridge
- 输入桥 / 手势 hook
- 材质壳层
- 少数原生构建层

不能出现在：

- 页面业务主干
- 数据真相
- 入口语义

---

## A. 共享产品主干禁区

下面这些页面必须保持平台中立，禁止直接新增 `Platform.OS`、`Platform.select`、`Platform.Version`：

- `src/features/Thought/screens/WhiteboardScreen.js`
- `src/features/Thought/screens/ThoughtsScreen.js`
- `src/features/Warehouse/screens/HomeScreen.js`
- `src/features/Schedule/screens/ScheduleScreen.js`
- `src/features/Schedule/screens/DiaryEditorScreen.js`

这些页面代表：

- 白板产品编排
- 想法主首页
- 仓库主首页
- 规划主首页
- 日记编辑主链路

一旦这些文件开始长平台分叉，后续修 Android 几乎一定会把 iOS 带偏。

---

## B. 当前允许的 direct Platform 分支白名单

下面这些文件当前允许直接使用 `Platform.OS` / `Platform.select` / `Platform.Version`，但必须被视为**受控白名单**，不能随意扩散。

### 1. platform / service bridge

- `src/shared/platform/platformCapabilities.js`
- `src/shared/services/platformDialogs.js`

说明：

- 这是平台差异的第一层收口点
- 新的平台能力判断，优先落这里

### 2. 共享材质壳层（已收口到平台入口）

以下材质壳层不再允许继续保留 direct `Platform.OS`：

- `src/shared/components/ui/GlassAddButton`
- `src/shared/components/ui/FloatingGlassPill`
- `src/shared/components/ui/GlassEditBar`
- `src/shared/components/ui/GlassCard`

说明：

- 这些组件的实现差异现在必须下沉到 `*.shared.js + *.ios.js + *.android.js`
- 页面继续只 import 根路径，不得回退为页面内平台补丁
- 禁止把业务语义带进材质壳层

### 3. 共享宿主 / 容器

- 无

说明：

- `BottomSheet` 已收口到 `*.shared.js + *.ios.js + *.android.js`
- `SearchOverlay` 的宿主差异已收回 `src/shared/platform/platformCapabilities.js`
- 容器层若仍需要平台 padding / keyboard behavior，只能读取共享 helper，不能自己写 `Platform.OS`

### 4. 输入与阅读体验的轻平台差异

- 无

说明：

- `BioDetailScreen`、`DayRecordCard`、`MomentBubble` 的 `KeyboardAvoidingView` 行为已统一收回 `platformCapabilities`
- `BioDetailScreen.markdownStyles`、`PlanDetailModal.styles` 的 code font 已统一读取 `platformMonospaceFontFamily`
- `DaseinViewContent` 的 bounce 与 `useOverlayGesture` 的 pull 模式已统一读取 `platformCapabilities`
- 轻平台差异仍允许存在，但只能收在共享 capability/helper，不能继续留在页面或样式文件里
- 后续若分叉扩大，应优先收口到共享输入桥或样式 helper

### 5. Android LayoutAnimation / 手势兼容临时白名单

- 无

说明：

- `TagWeightsScreen`、`PlanPanoramaScreen`、`DraggablePillRow`、`AddItemScreen` 的 LayoutAnimation 开启已收回共享 helper
- 这一组历史兼容留存已完成第一轮收口，不再允许在业务文件继续写 `Platform.OS`
- 若后续再遇到同类 Android 兼容，只能复用共享 helper，不能重新长业务侧白名单

---

## C. 以后允许新增 `.ios/.android` 分文件的根路径

后续如果必须新增平台分文件，只允许先从下面这些根路径里选：

- `src/engines/whiteboard/hooks/useCanvasGesture`
- `src/shared/components/ui/GlassAddButton`
- `src/shared/components/ui/FloatingGlassPill`
- `src/shared/components/ui/GlassEditBar`
- `src/shared/components/ui/GlassCard`
- `src/shared/components/ui/KeyboardMarkdownAccessory`
- `src/shared/components/ui/BottomSheet`
- `src/engines/thought-template/MarkdownToolbar`
- `src/engines/thought-template/LiveMarkdownEditor`
- `src/shared/services/appleSync`
- `src/shared/services/platformDialogs`

允许的意思是：

- 可以新增 `xxx.ios.js`
- 可以新增 `xxx.android.js`

但仍然必须满足：

1. 接口保持一致
2. 业务真相不分叉
3. 有对应合同和验收门

当前已经完成 shared + platform entry 收口的根路径：

- `src/shared/components/ui/GlassAddButton`
- `src/shared/components/ui/FloatingGlassPill`
- `src/shared/components/ui/GlassEditBar`
- `src/shared/components/ui/GlassCard`
- `src/shared/components/ui/KeyboardMarkdownAccessory`
- `src/shared/components/ui/BottomSheet`

---

## D. 明确禁止新增平台分文件的区域

下面这些区域默认禁止直接长出 `.ios/.android`：

- `src/features/Thought/screens/`
- `src/features/Warehouse/screens/`
- `src/features/Schedule/screens/`
- `src/features/Thought/components/whiteboard/`
- `src/shared/database/`
- `src/shared/theme/`
- `src/engines/whiteboard/whiteboardGeometry.js`

原因很简单：

- 这些地方是共享产品真相，不是平台实现壳层

---

## E. 执行协议

以后每次修 Android 或 iOS，先按下面顺序判断：

1. 这个问题是不是落在白名单根路径？
2. 如果不是，是否能先收回 `platformCapabilities` / `platformDialogs` / 共享 shell？
3. 如果还不行，是否要升级共享合同，而不是分叉页面？
4. 如果真的需要平台分文件，是否已经同步文档、skill、audit？

如果 1-4 说不清楚，就不要直接写代码。

---

## F. 工程门

这份白名单对应的审计命令：

- `npm run audit:platform-isolation`
  - 保护共享主干页面中立
- `npm run audit:platform-branch-budget`
  - 保护 `Platform.OS` 扩散范围和 `.ios/.android` 新增位置

`health:android` 和 `health:all` 都必须带上这两条门。

---

## G. 真正的目标

我们不是追求“仓库里完全没有平台分叉”，而是追求：

- 平台差异收在小范围、可审计、可迁移的实现层
- 共享产品层长期稳定
- 修 Android 不再顺手带偏 iOS
- 修 iOS 不再顺手长出 Android 看不懂的第二条逻辑

这才是真正可持续的双端开发。
