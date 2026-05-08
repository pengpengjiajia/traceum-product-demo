# 白板交互映射

## 全局与顶部视图

| 交互 | 行为 |
|------|------|
| 空白区单指拖动 | 平移整个白板画布（双轴） |
| 双指缩放 | iOS 使用原生 `ScrollView` 缩放，Android 使用共享 transform 手势基座；缩放范围 `0.35x~4x`，当前值由统一 `useCanvasGesture` API 暴露 |
| 长按空白处 | 弹出圆形径向添加菜单；只承载新建/导入/便签/图片等添加动作 |
| 长按空白处后不松手滑动 | 手指滑到径向菜单某个圆形项时，必须复用 `getFlatPillChrome({ state: "selected" })` 的白色软浮卡 + 三层阴影淡入高亮；选中项变化时触发一次轻量 selection haptic；松手自动收回，命中项才立即执行该新增动作；系统中断只收回不执行 |
| 长按空白处 → 六槽径向菜单 | `boardType='thought'` / `boardType='warehouse'` / `boardType='panorama'` 必须都弹出同一组六槽径向菜单，菜单外观、滑动高亮、松手选择一致；禁止仓库白板另写两项菜单；业务动作按白板真相源落地 |
| 长按空白处 → 添加卡片 | `boardType='thought'` / `boardType='warehouse'` / `boardType='panorama'` 都在当前视口/长按坐标附近创建白板私有想法卡片；都必须走 `useWhiteboardRadialMenu.runAction`，不得另写业务分支 |
| 长按空白处 → 分组框 | `boardType='thought'` 与 `boardType='warehouse'` 的径向菜单右上槽位必须提供“分组”，在长按画布坐标附近直接创建空白分组框；`boardType='panorama'` 显示同一槽位但不创建普通分组 |
| 白板内新建想法卡片 | 创建 `thoughts.parent_id=<boardId>` 的白板私有卡；只在当前白板显示，不进入想法首页/全局搜索 |
| 白板内新建照片 | “照片/拍照”保存图片 URI 后创建带 `WHITEBOARD_IMAGE_CARD_STATUS` 内部状态标记的 image-only 白板私有卡；画布上必须直接显示照片本身，不显示“无题/日期”的普通想法模板；禁止把图片卡标记写进用户语义字段 `tag_label` |
| 导入已有想法卡片 | 不改源想法 `parent_id`；只写 `board_thought_items` 投影坐标 |
| 删除导入想法卡片 | 只删除 `board_thought_items(board_id, thought_id)` 映射；源想法仍留在原分类/原位置 |
| 规划全景投影 | `boardType='panorama'` 是普通白板交互层 + Plans / Stages 当前投影；当前目标、项目不提供隐藏/删除入口，Stage 只作为项目归属、周期约束和布局 lane，不形成分组框；已完成/告别/过期/未来节点不进入当前投影 |
| 白板标题/分类 ▾ | (Warehouse模式) 切换当前子分类，跳转视口 |

## 单卡片交互 (WhiteboardCard)

| 交互 | 行为 |
|------|------|
| 短按卡片（普通模式） | `handleCardPress` → BioDetail 或实体详情 |
| 短按卡片（编辑模式） | 选中该卡片 |
| 长按卡片 | 手指静止按住到阈值后才触发拖拽，`setScrollEnabled(false)` 锁定画布 |
| 在卡片上直接滑动 | 阈值前发生滑动必须取消卡片拖拽，并允许白板平移接管 |
| 拖拽落点判定 | 离开分组框 → 解除视觉跟随；thought 显式分组解除时触觉震动；实体 `category_id` 与规划 `stage_id` 不得继续让已拖出框外的卡片随分组移动 |

## 分组框交互 (BoardGroupFrame)

| 交互 | 行为 |
|------|------|
| 点击标题胶囊 | 普通分组直接弹出重命名输入；删除入口不得混在重命名 prompt 里；`panorama` 不渲染 Stage 分组框 |
| 静止长按标题胶囊或框体空白到阈值后拖拽 | 移动整个分组框 + 同步显式视觉成员和完全落在框内的卡片（`snapshot` 记录原始位置）；实体 `category_id` 与规划 `stage_id` 不能作为跟随依据；标题胶囊不显示“长按拖动”等说明文字 |
| 拖拽右下角缩放手柄 | `handleGroupResize()` 改变分组框尺寸 |
| 编辑模式短按分组框体 | 普通分组触发一次 selection haptic 和删除确认；确认后只删除分组框，不删除框内卡片；`panorama` 不渲染 Stage 分组框 |
| 编辑模式拖拽端口 | 分组框作为 `group_<id>` 白板节点，可与 thought / entity / plan / group 互相连接 |

## 连线与编辑模式

| 交互 | 行为 |
|------|------|
| 点击右上角编辑按钮 | 进入编辑模式，显示连接端口 + 连线端点 + 选中/分组/删除工具 |
| 拖拽连接端口 | 从卡片或分组框边缘拉出连线，落在另一张卡片/分组框上 → `createWhiteboardLink()`；thought / entity / plan / group 之间都允许连接，仓库白板的实体与实体也必须能连接 |
| 从已有连线 source 端点继续拖拽 | 视为从同一个源节点新增一条分支，原连线保留；同一节点可以连向多个不同卡片 |
| 点击连线中点 | 编辑关联描述或删除连线 |
| 编辑工具 - 创建分组 | ≥2张卡片选中 → 弹出标题输入 → 生成 GroupFrame |
| 编辑工具 - 删除 | 批量删除选中的卡片，但在 `panorama` 中只作用于普通白板本地卡片；导入 thought / item 只删映射，仓库实体只清白板位置，普通 plan 白板只移出白板；连线通过连线中点删除，普通分组通过标题菜单删除，`panorama` 不提供规划卡片删除 |
| panorama 编辑工具 | 允许移动、缩放、连接当前规划节点和普通白板本地卡片；不显示创建普通分组或删除规划卡片入口 |

## 白板缩略图 (WhiteboardPreview — 沉淀区)

| 属性 | 值 |
|------|---|
| 渲染组件 | `engines/whiteboard/WhiteboardPreview.js` |
| 数据来源 | `getPinnedPilesWithChildren()` → `pile.recentChildren`（含 `board_x/board_y`） |
| 整体点击 | 进入全屏 WhiteboardScreen |
| `onCardPress` | ⛔ 已删除（2026-04-05）— 缩略图无单张卡片深链接 |
| `groups` | `[]`（pinnedPile 无分组框数据） |
