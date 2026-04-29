# 白板交互映射

## 全局与顶部视图

| 交互 | 行为 |
|------|------|
| 空白区单指拖动 | 平移整个白板画布（双轴） |
| 双指缩放 | PanResponder 控制，`0.35x~4x`，`zoomScaleRef` 追踪 |
| 长按空白处 | 弹出圆形径向添加菜单；只承载新建/导入/便签/图片等添加动作 |
| 长按空白处后不松手滑动 | 手指滑到径向菜单某个圆形项时以黑白灰高亮；松手自动收回，命中项才立即执行该新增动作；系统中断只收回不执行；不触发震动 |
| 长按空白处 → 添加想法卡片 | `boardType='thought'` 必须可用；在当前视口/长按坐标附近创建想法卡片，走 `useWhiteboardRadialMenu.runAction`，不得另写业务分支 |
| 长按空白处 → 分组框 | `boardType='thought'` 的径向菜单右上槽位必须提供“分组”，在长按画布坐标附近直接创建空白分组框 |
| 白板内新建想法卡片 | 创建 `thoughts.parent_id=<boardId>` 的白板私有卡；只在当前白板显示，不进入想法首页/全局搜索 |
| 导入已有想法卡片 | 不改源想法 `parent_id`；只写 `board_thought_items` 投影坐标 |
| 删除导入想法卡片 | 只删除 `board_thought_items(board_id, thought_id)` 映射；源想法仍留在原分类/原位置 |
| 白板标题/分类 ▾ | (Warehouse模式) 切换当前子分类，跳转视口 |

## 单卡片交互 (WhiteboardCard)

| 交互 | 行为 |
|------|------|
| 短按卡片（普通模式） | `handleCardPress` → BioDetail 或实体详情 |
| 短按卡片（编辑模式） | 选中该卡片 |
| 长按卡片 | 手指静止按住到阈值后才触发拖拽，`setScrollEnabled(false)` 锁定画布 |
| 在卡片上直接滑动 | 阈值前发生滑动必须取消卡片拖拽，并允许白板平移接管 |
| 拖拽落点判定 | 离开分组框 → 解除分组 + 触觉震动；跨分类分组框 → 更改 `category_id` + 触觉震动 |

## 分组框交互 (BoardGroupFrame)

| 交互 | 行为 |
|------|------|
| 拖拽标题栏 | 移动整个分组框 + 同步显式成员和完全落在框内的卡片（`snapshot` 记录原始位置） |
| 拖拽右下角 | `handleGroupResize()` 改变分组框尺寸 |
| 长按标题栏 | 弹出动作菜单，删除分组框（默认保留内部卡片） |
| 编辑模式拖拽端口 | 分组框作为 `group_<id>` 白板节点，可与 thought / entity / plan / group 互相连接 |

## 连线与编辑模式

| 交互 | 行为 |
|------|------|
| 点击右上角编辑按钮 | 进入编辑模式，显示连接端口 + 连线端点 + 选中/分组/删除工具 |
| 拖拽连接端口 | 从卡片或分组框边缘拉出连线，落在另一张卡片/分组框上 → `createWhiteboardLink()` |
| 从已有连线 source 端点继续拖拽 | 视为从同一个源节点新增一条分支，原连线保留；同一节点可以连向多个不同卡片 |
| 点击连线中点 | 编辑关联描述或删除连线 |
| 底部工具 - 创建分组 | ≥2张卡片选中 → 弹出标题输入 → 生成 GroupFrame |
| 底部工具 - 删除 | 批量删除选中的连线/卡片/分组 |

## 白板缩略图 (WhiteboardPreview — 沉淀区)

| 属性 | 值 |
|------|---|
| 渲染组件 | `engines/whiteboard/WhiteboardPreview.js` |
| 数据来源 | `getPinnedPilesWithChildren()` → `pile.recentChildren`（含 `board_x/board_y`） |
| 整体点击 | 进入全屏 WhiteboardScreen |
| `onCardPress` | ⛔ 已删除（2026-04-05）— 缩略图无单张卡片深链接 |
| `groups` | `[]`（pinnedPile 无分组框数据） |
