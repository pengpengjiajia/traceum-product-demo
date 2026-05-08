# Traceum — iOS 母版页面合同

> 最后更新：2026-04-21
> 用途：把“先把 iOS 做成母版”收成一份可执行的页面与壳层合同，后续 Android 只能向这份合同对齐，不能反向改写它。

关联真相源：

- [ios_release_master_plan.md](./ios_release_master_plan.md)
- [ios_release_gate_checklist.md](./ios_release_gate_checklist.md)
- [platform_layering_plan_2026-04-21.md](../platform/platform_layering_plan_2026-04-21.md)
- [whiteboard_dual_platform_contract.md](../contracts/whiteboard_dual_platform_contract.md)

---

## 1. 当前口径

当前发布窗口内，**iOS 是页面母版，shared 是业务真相**。

这句话具体意味着：

- 先以 iOS 页面结果定义“应该长什么样”
- 但产品规则、数据语义、页面编排仍然继续放在共享层
- Android 后续只能在平台实现层向这份合同贴齐
- 不允许为了 Android 临时需求改坏 iOS 已冻结的母页面结构

---

## 2. 当前母页面

下面这些页面是当前 iOS 1.0 的母页面：

- `src/features/Warehouse/screens/HomeScreen.js`
- `src/features/Schedule/screens/ScheduleScreen.js`
- `src/features/Thought/screens/ThoughtsScreen.js`
- `src/features/Thought/screens/WhiteboardScreen.js`
- `src/features/Schedule/screens/DiaryEditorScreen.js`
- `src/features/Thought/screens/BioDetailScreen.js`

这 6 页负责定义：

- 三大域首页的头部、浮层、卡片、底栏层级
- 白板的头部壳层、定位按钮、缩放与新增语义
- 编辑器的默认渲染、当前块编辑、键盘附件栏语义

---

## 3. 首页母版合同

### 3.1 顶部 Header

以下页面的顶部 Header 不是悬浮层，不使用毛玻璃圆按钮：

- Warehouse 首页
- Thoughts 首页
- Schedule 首页

它们必须保持：

- 标题是页面主体的一部分
- 顶部右侧动作区使用普通 header toolbar shell
- 不把“编辑 / 搜索”伪装成悬浮毛玻璃

共享壳层要求：

- Warehouse / Thoughts 根首页头部使用 `WarehouseHeader`
- Header 动作按钮使用 `ToolbarIconButton`
- 禁止在这些首页 header 里直接塞 `GlassAddButton` / `FloatingGlassPill`

### 3.2 真正需要玻璃的层

只有当控件属于“悬浮在内容层之上”的元素时，才允许使用玻璃材质：

- 右下角添加按钮
- 底部 Tab 栏（完整椭圆胶囊；选中态只点亮图标，不加黄色圈/背景块/光晕）
- 底部编辑聚合栏
- 白板顶部返回按钮 / 标题胶囊 / 右侧动作胶囊
- 白板定位按钮

一句话：

- 首页 header 是页面结构
- 玻璃控件是悬浮层

两者不能混用。

---

## 4. 白板母版合同

### 4.1 头部结构固定

白板头部固定为三段：

1. 左侧：圆形玻璃返回按钮
2. 中间：玻璃标题胶囊
3. 右侧：圆形玻璃编辑入口；选中内容后才展开为玻璃动作胶囊

共享合同入口：

- `src/features/Thought/components/whiteboard/WhiteboardHeader.js`

Header 必须继续使用：

- `GlassAddButton`
- `FloatingGlassPill`

右侧默认入口必须复用想法详情顶部按钮同款 `GlassAddButton` 白色 overlay 玻璃材质，尺寸 `40 × 40`、图标 `22`。它的语义固定为进入/退出白板编辑模式。编辑模式显示连接端口、连线端点、选中、分组和删除工具；禁止把它改成新增菜单或 ActionSheet。选中内容后展开的动作胶囊内部按钮只能是透明命中面，禁止再套灰色内底。

禁止：

- 在 `WhiteboardScreen` 里再额外长出第二个“+”入口
- 为某个平台单独添加一套白板顶部按钮
- 把白板头部直接分裂成页面级 `.ios/.android`

### 4.2 手势与新增语义固定

白板产品语义保持共享：

- 拖动
- 缩放
- 定位
- 空白区长按添加
- 编辑模式连线

允许继续分平台的只有实现层：

- `src/engines/whiteboard/hooks/useCanvasGesture`

禁止：

- 在 `WhiteboardScreen` 共享页面写平台分支修手势
- 为 Android 额外长出新入口来绕过 iOS 语义
- 把空白区长按里的添加菜单混入“进入编辑”动作

---

## 5. 编辑器母版合同

编辑器当前母版行为固定为：

- 默认所有 Markdown 块渲染
- 只在当前块编辑时暴露该块源码
- 编辑前后字号、行高、块间距不应机械跳变
- 键盘上方工具栏通过共享宿主接入

共享壳层要求：

- `DiaryEditorScreen`
- `DayRecordCard`
- `BioDetailBody`

以上场景必须统一通过：

- `src/shared/components/ui/KeyboardMarkdownAccessory`

禁止：

- 页面里直接重新接 `InputAccessoryView`
- 页面里直接 import `MarkdownToolbar` 当作宿主层
- 为单个平台复制一整页编辑器

---

## 6. 详情 Modal 头部合同

Schedule 域的行动、项目、长期目标、此刻记录详情都使用同一个头部壳层：

- `src/shared/components/ui/PageSheetHeader.js`

头部必须保持：

- 显式读取 `useSafeAreaInsets()`，避开 iOS 状态栏
- 内容行按 48px 紧凑合同收口
- 顶部胶囊不得贴着状态栏
- 胶囊底部到分割线不得留下大块空白
- 行动详情首张白卡不得再额外加顶部 margin

禁止：

- 在各个详情页单独手写 safe-area header
- 为行动详情额外加第二层顶部 spacer
- 为了某个详情页高度问题绕开 `PageSheetHeader`

---

## 7. 平台隔离合同

当前母页面必须保持平台中立：

- 不允许 direct `Platform.OS`
- 不允许 direct `Platform.select`
- 不允许 direct import `.ios.js` / `.android.js`

平台差异只能继续下沉到：

- `src/shared/platform/*`
- `src/shared/services/*`
- `src/shared/components/ui/*`
- `src/engines/whiteboard/hooks/useCanvasGesture`
- `src/engines/thought-template/*`

---

## 8. 工程门

这份合同对应的最低证据门：

- `npm run audit:ios-master-surface`
- `npm run health:ios-release`

若本轮改动涉及白板，还必须补：

- `npm run audit:whiteboard-contract`

若本轮改动涉及跨平台，还必须补：

- `npm run audit:platform-capabilities`
- `npm run audit:platform-isolation`
- `npm run audit:platform-branch-budget`

---

## 9. 目标

这份合同真正保护的不是“截图像不像”，而是：

- iOS 母页面不再漂移
- Android 后续只能向母版贴齐
- 平台差异继续收在实现层
- shared 页面不会再次退化成平台补丁场
