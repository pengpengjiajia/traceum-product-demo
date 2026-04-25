# 当前代码健康修复清单

更新日期：2026-04-18

这份清单只保留我已核对确认的问题，不复用旧审计里已经过期的路径和数字。

## P0 稳定性

- [x] `RecycleBinScreen` 的加载 / 恢复 / 永久删除 / 清空操作补失败保护与用户提示
  - 文件：[src/features/Profile/screens/RecycleBinScreen.js](/Users/luopengjia/Downloads/APP/src/features/Profile/screens/RecycleBinScreen.js)
- [x] `ColorLabelPicker` 的标签加载 / 选择 / 新增 / 删除补失败保护与用户提示
  - 文件：[src/shared/components/domain/ColorLabelPicker.js](/Users/luopengjia/Downloads/APP/src/shared/components/domain/ColorLabelPicker.js)
- [x] `FocusTimer` 的保存专注 / 补录专注在失败时不再静默丢失
  - 文件：[src/features/Schedule/components/FocusTimer.js](/Users/luopengjia/Downloads/APP/src/features/Schedule/components/FocusTimer.js)
- [x] 旧目标白板迁移路径补异常兜底，失败时回退到全景规划
  - 文件：[src/features/Thought/screens/WhiteboardScreen.js](/Users/luopengjia/Downloads/APP/src/features/Thought/screens/WhiteboardScreen.js)
- [x] 图谱 HTML 的 `resize` / `touch*` 监听与 RAF 循环补清理
  - 文件：[src/shared/components/charts/graphViewHtml.js](/Users/luopengjia/Downloads/APP/src/shared/components/charts/graphViewHtml.js)

## P1 数据层封装

- [x] 回收一处 SQL 泄漏：`contextPickerData` 不再直接查 `items`
  - 数据入口：[src/shared/database/items/itemQueries.js](/Users/luopengjia/Downloads/APP/src/shared/database/items/itemQueries.js)
  - 使用方：[src/shared/components/domain/context-picker/contextPickerData.js](/Users/luopengjia/Downloads/APP/src/shared/components/domain/context-picker/contextPickerData.js)
- [x] 回收一处 SQL 泄漏：`useBioEditor` 跳实体详情时改为复用 `getItem`
  - 文件：[src/engines/thought-template/useBioEditor.js](/Users/luopengjia/Downloads/APP/src/engines/thought-template/useBioEditor.js)
- [x] 回收一处 SQL 泄漏：`DataCenterScreen` 博物馆预览改为复用数据库函数
  - 数据入口：[src/shared/database/items/itemStats.js](/Users/luopengjia/Downloads/APP/src/shared/database/items/itemStats.js)
  - 使用方：[src/features/Profile/screens/DataCenterScreen.js](/Users/luopengjia/Downloads/APP/src/features/Profile/screens/DataCenterScreen.js)
- [x] 回收一处 SQL 泄漏：`MuseumScreen` 改为复用数据库层专用告别查询
  - 数据入口：[src/shared/database/items/itemQueries.js](/Users/luopengjia/Downloads/APP/src/shared/database/items/itemQueries.js)
  - 使用方：[src/features/Warehouse/screens/MuseumScreen.js](/Users/luopengjia/Downloads/APP/src/features/Warehouse/screens/MuseumScreen.js)
- [x] 回收一处 SQL 泄漏：`ImportCardModal` 的实体搜索与落板写入改为复用数据库函数
  - 数据入口：[src/shared/database/items/itemQueries.js](/Users/luopengjia/Downloads/APP/src/shared/database/items/itemQueries.js)
  - 使用方：[src/features/Thought/components/ImportCardModal.js](/Users/luopengjia/Downloads/APP/src/features/Thought/components/ImportCardModal.js)
- [x] 回收一处 SQL 泄漏：`appleSync` 的计划查询 / 回写 / 导入插入改为复用数据库层
  - 数据入口：[src/shared/database/plans/appleCalendarSync.js](/Users/luopengjia/Downloads/APP/src/shared/database/plans/appleCalendarSync.js)
  - 使用方：[src/shared/services/appleSync.js](/Users/luopengjia/Downloads/APP/src/shared/services/appleSync.js)
- [x] 回收一处 SQL 泄漏：`useOverlayGesture` 的 thought / plan / stage 水合改为复用数据库 getter
  - 使用方：[src/features/Schedule/hooks/useOverlayGesture.js](/Users/luopengjia/Downloads/APP/src/features/Schedule/hooks/useOverlayGesture.js)

## P1 仍待处理

- [x] `useBioEditor` 的初始数据加载链补本地失败保护
- [x] `ThoughtsScreen` 的想法堆关联规划动作补失败提示
- [x] `DataCenterScreen` 的总加载补失败提示
- [x] `TagWeightsScreen` 的加载 / 改色 / 改名 / 调权重补失败保护，并在失败时回滚到持久化状态
- [x] `DayRecordCard` 的关闭保存 / 快速新增想法补失败保护，卸载 flush 不再抛未处理 Promise
- [x] `useActionDetail.lifecycle` 的标签加载 / 详情初始化 / 日志加载补失败保护
- [x] `useProfileSettings` 的设置初始化 / 同步开关 / 回收周期补失败保护与失败回滚
- [x] `ProfileScreen` / `DataCenterScreen` 的主屏编排已拆薄：设置菜单、回望 Tab 内容拆到独立组件；外观设置组件保留但当前不挂载，主 Screen 不再承载整页细节
  - 文件：[src/features/Profile/screens/ProfileScreen.js](/Users/luopengjia/Downloads/APP/src/features/Profile/screens/ProfileScreen.js)
  - 文件：[src/features/Profile/screens/DataCenterScreen.js](/Users/luopengjia/Downloads/APP/src/features/Profile/screens/DataCenterScreen.js)
  - 组件：[src/features/Profile/components/ProfileAppearanceSection.js](/Users/luopengjia/Downloads/APP/src/features/Profile/components/ProfileAppearanceSection.js)
  - 组件：[src/features/Profile/components/ProfileMenuItem.js](/Users/luopengjia/Downloads/APP/src/features/Profile/components/ProfileMenuItem.js)
  - 组件：[src/features/Profile/components/DataCenterTabSections.js](/Users/luopengjia/Downloads/APP/src/features/Profile/components/DataCenterTabSections.js)
- [x] `AddItemScreen` 的状态编排已抽离到控制 hook，主 Screen 只保留布局与拼装职责
  - 文件：[src/features/Warehouse/screens/AddItemScreen.js](/Users/luopengjia/Downloads/APP/src/features/Warehouse/screens/AddItemScreen.js)
  - Hook：[src/features/Warehouse/hooks/useAddItemScreenController.js](/Users/luopengjia/Downloads/APP/src/features/Warehouse/hooks/useAddItemScreenController.js)

## P2 体验与可维护性

- [x] `TagWeightsScreen` 的关键中性色（轨道 / 展开区 / 激活描边）改为主题派生，后续换色不再需要手修这些中性值
- [x] `ProfileScreen` / `DataCenterScreen` 的关键中性色、强调色、警示色改为主题派生，后续换色不再需要逐页手修
- [x] `ItemIdentitySection` / `HabitLogsSection` / `CustomFieldBlock` 的主要中性色、边框色、占位色改为统一 token / 主题派生，后续仓库详情页换色不再需要逐组件找十六进制
- [x] `RecycleBinScreen` 与 `CustomCalendarModal` 的关键危险色、筛选胶囊色、弹层遮罩色回收到主题 / 语义常量
- [x] `ItemCard` 的卡片材质色、描边色、占位渐变、选中态色统一收敛为单一 palette，仓库卡片体系后续换色不再需要拆卡逐修
- [ ] Reanimated 仍未进入实际使用，拖拽/手势类复杂交互仍主要依赖旧 `Animated`

## 说明

- 这次修复遵循“只降风险，不改产品语义”。
- 未在本轮处理的项，不表示不重要，只表示它们已经进入下一轮治理队列。
