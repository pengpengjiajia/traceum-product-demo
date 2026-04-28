# 减熵 App 平台分层方案

> 日期：2026-04-21
> 目的：回答一个具体工程问题
>
> - 我们是否应该拆成两个完整文件夹，分别做 iOS 和 Android？
> - 如果不拆，当前仓库应该怎样收口，才能既保持双端一致，又不再被平台差异反复拖垮？
>
> 说明：
>
> - 本文回答“结构应该怎样搭”
> - 更严格的改动门禁与执行协议，见 [`platform_change_control_standard_2026-04-21.md`](./platform_change_control_standard_2026-04-21.md)

---

## 结论

**不应该拆成两个完整产品代码树。**

目标架构应当是：

- **一个仓库**
- **一个共享产品层**
- **一个明确的平台适配层**
- **少量高风险模块做 `.ios.js` / `.android.js` 分文件**

这不是抽象偏好，而是当前仓库最符合成本、稳定性、一致性三者平衡的方案。

同时必须加上一句更严格的话：

**以后任何平台修复，都不能绕过这个结构去做页面级热补丁。**

---

## 为什么不能拆成两套完整 App

如果把仓库拆成：

- `app-ios/`
- `app-android/`

那么会立刻引入以下长期问题：

1. 同一个功能要写两遍。
2. 同一个 bug 要查两遍。
3. UI 规范会逐步分叉。
4. 想法 / 仓库 / 规划 / 白板的联动逻辑会出现双端不一致。
5. 后续任何产品迭代的真实成本接近翻倍。

减熵 App 不是“几页静态内容”的应用，而是高耦合的数据驱动产品。数据库、图谱、编辑器、白板、仓库、规划都互相引用。对于这类产品，维护两套完整业务树，风险远大于收益。

---

## 我们真正的问题是什么

当前问题不是“共享代码天生不行”，而是：

- 平台差异没有被收口到明确边界
- 平台相关实现长期散落在共享页面和共享组件里
- 某些高风险模块仍然依赖 iOS 的默认行为，Android 只能被动兼容

典型例子：

- 白板画布手势
- 毛玻璃/阴影材质
- 键盘顶部编辑工具栏
- 平台弹窗
- Apple-only 日历/提醒事项同步

因此，要修的是**分层方式**，不是把整个应用复制两份。

---

## 目标结构

### 1. 共享产品层

这一层回答的是：

- 产品是什么
- 数据怎么流转
- 页面之间怎么协作
- 真正的业务规则是什么

这层代码必须只有一份，双端共用。

### 2. 平台适配层

这一层回答的是：

- 同一个产品能力，在 iOS / Android 上怎样被实现

这层必须集中，不允许平台差异散落在业务代码各处。

### 3. 平台分文件层

只有在某个模块满足以下条件时，才允许拆成 `.ios.js` / `.android.js`：

1. 它依赖明显不同的原生行为
2. 继续在一个文件里写 `Platform.OS` 会越来越复杂
3. 它不承载产品真相，只承载实现差异

---

## 当前仓库的真实分层映射

下面是基于当前代码结构得出的分层判断。

### A. 应继续保持共享的层

这些模块不应拆成双份：

- [`src/shared/database`](/Users/luopengjia/Downloads/APP/src/shared/database)
- [`src/shared/theme`](/Users/luopengjia/Downloads/APP/src/shared/theme)
- [`src/engines/whiteboard/whiteboardGeometry.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/whiteboardGeometry.js)
- [`src/engines/whiteboard/cards/WhiteboardCard.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/cards/WhiteboardCard.js)
- [`src/engines/whiteboard/cards/EntityWhiteboardCard.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/cards/EntityWhiteboardCard.js)
- [`src/engines/whiteboard/cards/PlanWhiteboardCard.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/cards/PlanWhiteboardCard.js)
- [`src/engines/whiteboard/hooks/useWhiteboardLinks.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/hooks/useWhiteboardLinks.js)
- [`src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js)
- [`src/features/Thought/screens/WhiteboardScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Thought/screens/WhiteboardScreen.js)
- [`src/features/Thought/screens/ThoughtsScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Thought/screens/ThoughtsScreen.js)
- [`src/features/Warehouse/screens/HomeScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Warehouse/screens/HomeScreen.js)
- [`src/features/Warehouse/screens/AddItemScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Warehouse/screens/AddItemScreen.js)
- [`src/features/Schedule/screens/ScheduleScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Schedule/screens/ScheduleScreen.js)
- [`src/features/Schedule/screens/PlanPanoramaScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Schedule/screens/PlanPanoramaScreen.js)
- [`src/features/Schedule/screens/DiaryEditorScreen.js`](/Users/luopengjia/Downloads/APP/src/features/Schedule/screens/DiaryEditorScreen.js)

原则：

- 页面结构共享
- 数据读写共享
- 产品动作语义共享
- 真相源不能因为平台分开

### B. 已经存在、应继续强化的平台适配层

这类文件方向是对的，后续应该继续收口：

- [`src/shared/platform/platformCapabilities.js`](/Users/luopengjia/Downloads/APP/src/shared/platform/platformCapabilities.js)
- [`src/shared/platform/modalContracts.js`](/Users/luopengjia/Downloads/APP/src/shared/platform/modalContracts.js)
- [`src/shared/services/platformDialogs.js`](/Users/luopengjia/Downloads/APP/src/shared/services/platformDialogs.js)
- [`src/shared/services/appleSync.js`](/Users/luopengjia/Downloads/APP/src/shared/services/appleSync.js)
- [`src/shared/components/ui/PlatformDialogHost.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/PlatformDialogHost.js)
- [`src/shared/components/ui/KeyboardMarkdownAccessory.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/KeyboardMarkdownAccessory.js)

原则：

- 上层页面只调用统一接口
- 下层适配不同系统行为
- 不要让业务页面反复自己写 `Platform.OS`

### C. 应优先拆成平台分文件的候选

这些模块是当前最适合做 `.ios.js` / `.android.js` 的对象。

#### P0 候选：白板画布内核

- [`src/engines/whiteboard/hooks/useCanvasGesture.js`](/Users/luopengjia/Downloads/APP/src/engines/whiteboard/hooks/useCanvasGesture.js)

原因：

- 手势、缩放、空白区触摸、画布拖动是平台差异最大的区域
- 但白板业务规则必须共享
- 这是最标准的“共享产品层 + 分平台实现层”目标模块

建议目标：

- `useCanvasGesture.ios.js`
- `useCanvasGesture.android.js`
- `useCanvasGesture.js` 作为稳定统一出口，或直接由 Metro 按平台解析

#### P1 候选：玻璃 / 毛玻璃组件壳层

- [`src/shared/components/ui/GlassAddButton.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/GlassAddButton.js)
- [`src/shared/components/ui/FloatingGlassPill.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/FloatingGlassPill.js)
- [`src/shared/components/ui/GlassEditBar.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/GlassEditBar.js)
- [`src/shared/components/ui/GlassCard.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/GlassCard.js)
- [`src/features/Schedule/components/DaseinGlassCard.js`](/Users/luopengjia/Downloads/APP/src/features/Schedule/components/DaseinGlassCard.js)

原因：

- iOS 的 Blur 能力和 Android 的 fallback 根本不是一回事
- 这类组件如果继续把平台逻辑塞在一个文件里，会越来越像两套 UI 混合体

建议目标：

- 共享 token 和尺寸规范
- 分平台实现材质壳层
- 上层仍然 import 同一组件名

#### P1 候选：键盘附件栏 / Markdown 工具栏

- [`src/shared/components/ui/KeyboardMarkdownAccessory.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/KeyboardMarkdownAccessory.js)
- [`src/engines/thought-template/MarkdownToolbar.js`](/Users/luopengjia/Downloads/APP/src/engines/thought-template/MarkdownToolbar.js)
- [`src/engines/thought-template/LiveMarkdownEditor.js`](/Users/luopengjia/Downloads/APP/src/engines/thought-template/LiveMarkdownEditor.js)

原因：

- iOS 有真实的 InputAccessoryView 语义
- Android 只能模拟“键盘上方工具栏”
- 这里应该是同产品，不同实现

#### P2 候选：系统弹窗与输入桥

- [`src/shared/services/platformDialogs.js`](/Users/luopengjia/Downloads/APP/src/shared/services/platformDialogs.js)
- [`src/shared/components/ui/PlatformDialogHost.js`](/Users/luopengjia/Downloads/APP/src/shared/components/ui/PlatformDialogHost.js)

原因：

- `Alert.prompt` / `ActionSheetIOS` 都是 iOS 偏语义
- Android 目前靠 fallback
- 这块适合继续收口，但通常不需要整文件拆双份，优先统一桥接即可

---

## 禁止事项

以下做法禁止采用：

### 禁止 1：按平台复制整个 features 目录

不允许出现：

- `src-ios/features/...`
- `src-android/features/...`

原因：

- 产品真相会立刻分叉

### 禁止 2：页面级双份复制

除非到了原生重写级别，否则不允许直接拆：

- `WhiteboardScreen.ios.js`
- `WhiteboardScreen.android.js`

当前阶段，`WhiteboardScreen` 仍应是共享产品编排层。

### 禁止 3：继续在共享大文件里堆越来越多 `Platform.OS`

如果某个文件平台分支已经开始主导结构，而不是局部样式差异，就应考虑拆分文件，而不是继续加 `if (Platform.OS === ...)`。

---

## 我们应该怎样拆

### 白板的正确拆法

**共享：**

- 白板页面编排
- 白板标题/动作语义
- 卡片/连线/分组/定位的数据逻辑
- `runAction`
- geometry 真相源

**分平台：**

- 画布手势底座
- 可能的画布渲染底座

换句话说：

- 共享：白板是什么
- 分开：白板怎样被手指操作

### 毛玻璃的正确拆法

**共享：**

- 圆角
- 高度
- 阴影等级
- 边框语义
- 交互状态

**分平台：**

- 模糊壳层
- fallback 材质实现
- 性能降级实现

### 编辑器的正确拆法

**共享：**

- Markdown 语法能力
- 块编辑规则
- 保存链路
- `@` 提及逻辑

**分平台：**

- 键盘附件挂载方式
- 输入合成态规避
- 预览覆盖策略

---

## Phase 方案

### Phase 0：冻结边界

目标：

- 明确哪些层共享，哪些层允许分平台

动作：

- 以本文为平台架构准则
- 后续新代码不允许再按平台复制整页

退出条件：

- 文档进入索引
- 白板 skill / 平台能力文档与本文不冲突

### Phase 1：把平台差异收回 `shared/platform` 与 `shared/services`

目标：

- 平台能力声明和平台桥统一收口

动作：

- 继续把零散 `Platform.OS` 收回 `platformCapabilities`
- 把系统弹窗统一走 `platformDialogs`
- 盘点 Apple-only 能力，不再让页面自己判断

退出条件：

- 业务页面里的平台判断显著减少
- 平台开关有统一真相源

### Phase 2：白板引擎分平台底座

目标：

- 白板不再靠单文件硬兼容双端

动作：

- 拆 `useCanvasGesture`
- 必要时拆白板画布 surface 层
- 继续保持 `WhiteboardScreen` 共享

退出条件：

- iOS / Android 白板都通过统一合同
- 不再因为修 Android 反复破坏 iOS

### Phase 3：玻璃组件壳层分平台

目标：

- 玻璃控件视觉统一，但底层实现不再混乱

动作：

- 拆 `GlassAddButton` / `FloatingGlassPill` / `GlassEditBar` / `GlassCard`
- 保留统一 props 接口

退出条件：

- 组件 API 共享
- 材质壳层可按平台独立演化

### Phase 4：编辑器与键盘层分平台

目标：

- iOS 键盘附件与 Android 工具栏不再互相拖累

动作：

- 收口 `KeyboardMarkdownAccessory`
- 必要时拆 `MarkdownToolbar`
- 保持编辑器业务内核共享

退出条件：

- 日记 / 想法 / 详情页编辑器双端体验稳定

### Phase 5：平台健康门固化

目标：

- 平台差异不再靠人工记忆维护

动作：

- 补平台分层审计脚本
- 在 `health:android` / `health:all` 里增加平台边界检查

退出条件：

- 新增平台分叉如果越界，会被工程门直接拦下

---

## 验收标准

只有同时满足下面这些条件，才算平台分层做对了：

1. 页面级业务规则仍然只有一份。
2. 数据模型、数据库、关系图谱、删除语义没有双端分叉。
3. 高风险平台模块已经被收口到少数边界文件。
4. 平台差异不再大量散落在共享页面里。
5. 修 Android 不再高概率破坏 iOS。
6. 新功能默认先写共享产品层，只有遇到明确原生差异才允许下钻到平台实现层。

---

## 对当前仓库的最终判断

当前最佳路线不是：

- “继续所有东西都写在一个文件里”
- 也不是“拆成两个完整 app”

而是：

**保持一个仓库、一个共享产品主干，然后把白板、毛玻璃、键盘附件栏、平台弹窗这些高风险实现，逐步收口成真正的平台适配层与局部分平台文件。**

这是当前减熵 App 成本最低、长期最稳、最不容易把产品做裂开的方案。
