# Traceum — 上架页面操作合同矩阵

> 目标：把上架前的页面操作逻辑从“靠记忆”收口成可审计合同，降低 AI 修改时的不确定性。
> 本文不是替代真机 smoke，而是定义每个页面的 P0 操作、自动门禁和必须手测的交互边界。

## 使用规则

- 页面合同只记录 P0/P1 行为：会写库、删除、恢复、导入导出、跨页跳转、强手势、长按、保存回读。
- 普通排版细节不写在本文，回到 `sys-ui-design` / 对应 `mod-*` skill。
- 每新增一个 route、Screen 或高风险 Modal，必须补本文，并让 `npm run audit:page-contracts` 通过。
- 每个页面的操作结论分三类：
  - `自动门已覆盖`：已有 `audit:*` 能阻断关键回归。
  - `需真机手测`：只能在 iOS/Android 设备确认手势、键盘、系统弹窗或安全区。
  - `需补门`：当前只有文档/经验，缺自动 audit。
- 每个可影响状态的按钮、ActionSheet 选项、系统弹窗、强手势，都必须有 `Operation ID`；后续追溯时先查 `docs/release/page_operation_registry.json`，再看源码锚点和证据。

## 追溯模型

> 目标：用户后续问“这个按钮是否闭环了”时，不能靠记忆回答，必须能追到机器可读登记表、源码锚点、自动门和真机证据。

每个 `Operation ID` 必须回答 11 个问题：

| 字段 | 必填原因 |
|---|---|
| `id` | 稳定追溯编号，后续对话、脚本、真机证据都引用它 |
| `page` / `surface` / `control` | 定位具体页面、区域和按钮/手势 |
| `trigger` | 定义用户如何触发，避免把点击、长按、滑动混在一起 |
| `dataImpact` | 标记是否写库、软删、硬删、恢复、备份、投影或仅导航 |
| `successState` | 成功后应该看到什么、数据应该在哪里 |
| `cancelState` | 取消、退回阈值、关闭系统弹窗时必须不发生什么 |
| `failureState` | 失败时必须提示或回滚，不能静默伤数据 |
| `sourceAnchors` | 能从登记表追到具体源码文件和关键片段 |
| `autoGates` | 有哪些 `audit:*` 能自动阻断回归 |
| `manualEvidence` | 哪些真机 smoke 证据负责覆盖脚本做不到的交互 |
| `releaseBlocker` | 是否阻塞上架 |

机器可读登记表：

- `docs/release/page_operation_registry.json`
- `docs/release/page_interaction_coverage.json`
- `docs/release/page_operation_closure_7_stage_plan.md`
- `docs/device-smoke/page_operation_smoke_matrix.md`
- `docs/device-smoke/page_operation_smoke_queue.md`

自动约束：

- `npm run audit:page-contracts` 会校验登记表 schema、Operation ID 唯一性、文档引用、源码锚点、自动门 / 真机证据是否齐全。
- `npm run audit:page-interactions` 会扫描全仓按钮、长按、Switch、ActionSheet、Alert、系统选择器和导航入口；新增交互如果没有落入 Operation ID、低风险本地 UI、共享基础设施或已冻结业务域基线，会直接失败。
- `npm run audit:page-device-smoke` 会校验每个 `manualEvidence` 真机 smoke token 都进入 `docs/device-smoke/page_operation_smoke_matrix.md`，避免 releaseBlocker 只有登记没有补证入口；它是索引门，允许 `planned`。
- `npm run audit:page-device-smoke:release` 是上架硬门，所有 release-blocking token 必须回填为 `passed`，否则 `health:app-store-submission` 继续阻断。
- `npm run audit:page-operations` 是页面操作闭环总门，顺序运行页面合同、交互覆盖和真机证据索引。
- `npm run inspect:page-operation -- <Operation ID 或关键词>` 用于追溯具体按钮/手势的操作闭环，例如 `npm run inspect:page-operation -- MUSEUM_DETAIL_DELETE_TO_RECYCLE_BIN`。
- `npm run inspect:page-interactions -- <中文/文件名/函数名/Operation ID>` 用于查询源码交互入口当前落在哪类覆盖里，例如 `npm run inspect:page-interactions -- 删除档案`。
- `npm run inspect:page-smoke-queue -- --category "P0 data-safety" --status planned` 用于查看发布前下一批最高风险真机补证项。

当前全仓交互覆盖基线：

| 类型 | 数量 | 说明 |
|---|---:|---|
| 交互入口总数 | 666 | 扫描 `src/**/*.{js,jsx,ts,tsx}` 的按钮、长按、Switch、ActionSheet、Alert、系统选择器和导航入口 |
| 已绑定 Operation ID | 562 | 已能直接追到 `page_operation_registry.json` |
| 低风险本地 UI | 53 | 只做本地 state、关闭、选择、Undo/Redo 等，不直接写库或导航 |
| 共享基础设施 | 51 | UI primitive、platform dialog runtime、图表等被上层页面承载 |
| 业务域冻结基线 | 0 | 业务域未登记入口已清零；后续新增必须绑定 Operation ID 或显式低风险规则 |

## Operation ID 首批登记

> 首批先覆盖上架 P0/P1 操作。后续每新增按钮、ActionSheet 选项、强手势或系统弹窗，都要追加到登记表；不能只写在页面代码里。

### Navigation / Profile / Release

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `NAV_TAB_SWITCH` | Main | 底部三 Tab 图标 | none |
| `PROFILE_EXPORT_BACKUP` | ProfileScreen | 导出备份 (Export) | backup |
| `PROFILE_SET_LANGUAGE` | ProfileScreen | 语言 | systemPreference |
| `PROFILE_IMPORT_BACKUP` | ProfileScreen | 恢复数据 (Import) | restore |
| `PROFILE_OPEN_RECYCLE_BIN` | ProfileScreen | 回收站 | none |
| `PROFILE_OPEN_DATA_CENTER` | ProfileScreen | 回望 | none |
| `REVIEW_OPEN_MUSEUM_ENTRY` | DataCenter | 相册馆 / 想法馆 / 规划馆 / 实体价值馆 / 旧物博物馆入口 | none |
| `REVIEW_ALBUM_MUSEUM_OPEN_THOUGHT` | ReviewAlbumMuseum | 照片条目 | writes |
| `REVIEW_THOUGHT_MUSEUM_OPEN_DETAIL` | ReviewThoughtMuseum | 迭代想法条目 | writes |
| `PROFILE_SET_UNCATEGORIZED_SEDIMENT` | ProfileScreen | 保留期限 | systemPreference |
| `PROFILE_OPEN_ITEM_RECYCLE_BIN` | ProfileScreen | 自动移出的实体 | none |

### Warehouse / Museum / Recycle Bin

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `MUSEUM_DETAIL_OPEN_ACTIONS` | MuseumDetail | 右上角 ellipsis | none |
| `MUSEUM_DETAIL_RESTORE_ACTIVE` | MuseumDetail | 恢复为使用中 | writes |
| `MUSEUM_DETAIL_RESTORE_COOLING` | MuseumDetail | 恢复为冷落期 | writes |
| `MUSEUM_DETAIL_DELETE_TO_RECYCLE_BIN` | MuseumDetail | 删除 | softDelete |
| `MUSEUM_DETAIL_LOAD_ARCHIVE_MEMORY` | MuseumDetail | 页面 focus 加载 | read |
| `RECYCLE_BIN_LOAD_AND_AUTO_EXPIRE` | RecycleBin | 页面 focus 加载 | softDelete |
| `RECYCLE_BIN_RESTORE_ENTRY` | RecycleBin | 恢复 | restore |
| `RECYCLE_BIN_PERMANENT_DELETE_ENTRY` | RecycleBin | 永久删除 | hardDelete |
| `RECYCLE_BIN_EMPTY_FILTERED` | RecycleBin | 清空 | hardDelete |
| `RECYCLE_BIN_CHANGE_SORT` | RecycleBin | 最新 / 最早 | none |
| `RECYCLE_BIN_FILTER_TYPE` | RecycleBin | 类型 filter | none |

### Thought / Schedule / Gesture / Whiteboard

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `THOUGHT_BIO_SAVE_ON_BACK` | BioDetail | 返回 / 右滑返回 / 关闭 | writes |
| `THOUGHT_BIO_OPEN_MORE_MENU` | BioDetail | 右上角更多 | none |
| `THOUGHT_BIO_DELETE_THOUGHT` | BioDetail | 删除当前想法 | softDelete |
| `THOUGHT_BIO_DELETE_INLINE_IMAGE` | BioDetail | 删除图片 | writes |
| `THOUGHT_BIO_OPEN_MINI_GRAPH` | BioDetail | 查看关系图谱 | read |
| `DAY_RECORD_COMMIT_AND_CLOSE` | Schedule | DayRecord 提交 / 关闭 | writes |
| `DAY_RECORD_AUTOSAVE_AND_UNMOUNT_FLUSH` | Schedule | 文本输入 / 页面卸载 | writes |
| `SCHEDULE_PULL_DOWN_GRAPH` | Schedule | 顶部下拉手势 | none |
| `SCHEDULE_PULL_UP_SETTINGS` | Schedule | 底部上滑手势 | none |
| `SCHEDULE_PULL_THRESHOLD_HAPTIC` | Schedule | 上下拉阈值边界 | none |
| `WHITEBOARD_LONG_PRESS_OPEN_RADIAL` | Whiteboard | 长按新增菜单 | none |
| `WHITEBOARD_RADIAL_ADD_CARD` | Whiteboard | 卡片 | writes |
| `WHITEBOARD_RADIAL_ADD_NOTE` | Whiteboard | 便签 | writes |
| `WHITEBOARD_RADIAL_IMPORT_EXISTING` | Whiteboard | 导入 | projection |
| `WHITEBOARD_RADIAL_CREATE_GROUP` | Whiteboard | 分组 | writes |
| `WHITEBOARD_RADIAL_ADD_PHOTO` | Whiteboard | 照片 / 拍照 | writes |
| `ACTION_DETAIL_OPEN_BIO_NOTE` | ActionDetailModal | 备注 / 添加备注 | writes |
| `ACTION_THOUGHT_CREATE_OR_OPEN` | ActionThoughtDetail | 行动想法卡片 / 新建 | writes |
| `SCHEDULE_PLAN_DETAIL_SAVE` | SchedulePlanDetail | 标题 / 内容 / 日期 / 颜色保存 | writes |
| `SCHEDULE_PLAN_DETAIL_PUSH_CHILD` | SchedulePlanDetail | 打开子节点 / 新建行动 | none |
| `PLAN_PANORAMA_OPEN_DETAIL` | PlanPanorama | 规划卡片 | none |

### 阶段 1：数据伤害链路补充

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `ADD_ITEM_SAVE_ON_BACK` | AddItem | 返回 / beforeRemove / 基本信息完成 | writes |
| `ADD_ITEM_PICK_IMAGE` | AddItem | 上传照片 / 拍摄 / 相册 | writes |
| `ADD_ITEM_DELETE_TO_RECYCLE_BIN` | AddItem | 删除实体 | softDelete |
| `ADD_ITEM_FAREWELL_CONFIRM` | AddItem | 确认告别 | writes |
| `ADD_ITEM_FAREWELL_AND_ITERATE` | AddItem | 告别并更新 | writes |
| `WAREHOUSE_CATEGORY_DELETE_TREE` | Warehouse | 删除该栏 / 删除子栏 | softDelete |
| `WAREHOUSE_BULK_DELETE_SELECTED` | Warehouse | 批量删除 | softDelete |
| `WAREHOUSE_CREATE_STACK_FROM_SELECTION` | Warehouse | 组合为堆叠 | writes |
| `STACK_DETAIL_REMOVE_CHILD` | StackDetail | 长按移除子实体 | softDelete |
| `THOUGHT_HOME_BATCH_DELETE` | Thoughts | 批量删除 | softDelete |
| `THOUGHT_HOME_CREATE_PILE_FROM_SELECTION` | Thoughts | 新建想法堆并归档 | writes |
| `THOUGHT_HOME_MOVE_SELECTED` | Thoughts | 批量移动 | writes |
| `THOUGHT_HOME_DELETE_SUBCATEGORY` | Thoughts | 删除子栏 | writes |
| `FOCUS_TIMER_EXIT_WITHOUT_SAVE` | Schedule | 专注退出 / 放弃 / 不保存 | none |
| `FOCUS_TIMER_SAVE_SESSION` | Schedule | 保存专注记录 | writes |
| `ACTION_DETAIL_DELETE_ACTION` | ActionDetailModal | 删除行动 | softDelete |
| `PLAN_TREE_DELETE` | SchedulePlanDetail | 删除目标 / 项目 / 行动树 | softDelete |
| `VISION_PROJECT_DELETE` | VisionDetailModal | 删除项目 | softDelete |
| `VISION_GOAL_UPDATE_DETAILS` | VisionDetailModal | 标题 / 备注入口 | writes |
| `VISION_GOAL_DELETE` | VisionDetailModal | 删除目标 | softDelete |

### 阶段 2：创建保存编辑写库补充

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `THOUGHT_BIO_AUTOSAVE_EDITOR` | BioDetail | 编辑器自动保存 / 返回保存 | writes |
| `THOUGHT_BIO_PICK_IMAGES` | BioDetail | 图片选择 / 内联图片 | writes |
| `THOUGHT_CATEGORY_CREATE_RENAME` | Thoughts | 新增分类 / 子栏 / 重命名 | writes |
| `WAREHOUSE_CATEGORY_CREATE_RENAME` | Warehouse | 新增分类 / 子栏 / 重命名 | writes |
| `ADD_ITEM_PROPERTY_GRID_EDIT` | AddItem | 重命名信息 / 删除信息项 / 标签 / 区块 | writes |
| `ADD_ITEM_DETAIL_TEMPLATE_SAVE_DELETE` | AddItem | 新增模板 / 删除模板 / 切换模板 | writes |
| `ACTION_DETAIL_CREATE_OR_SAVE` | ActionDetailModal | 创建行动 | writes |
| `ACTION_DETAIL_UPDATE_TITLE` | ActionDetailModal | 保存行动标题 | writes |
| `ACTION_DETAIL_UPDATE_SCHEDULE_LOCATION` | ActionDetailModal | 保存时间 / 地点 | writes |
| `ACTION_DETAIL_UPDATE_UNIT_AND_LINKED_ITEM` | ActionDetailModal | 打卡单位 / 关联实体单位 | writes |
| `PLAN_PANORAMA_CREATE_PLAN` | PlanPanorama | 新增长期目标 / 项目 / 行动 | writes |
| `WHITEBOARD_LINK_LABEL_SAVE` | Whiteboard | 连线标注 | writes |
| `WHITEBOARD_GROUP_CREATE_RENAME` | Whiteboard | 创建分组 / 编辑分组标题 | writes |
| `WHITEBOARD_NOTE_EDIT_SAVE_DELETE` | Whiteboard | 编辑 / 保存 / 删除便签 | writes |
| `MOMENT_BUBBLE_SUBMIT_WITH_IMAGE` | Schedule | 此刻提交 / 添加图片 | writes |

### 阶段 3：跨页导航和返回语义补充

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `MENTION_NAVIGATE_TO_NODE` | BioDetail / DayRecord / DiaryEditor | @ 提及 / 迷你图谱节点 | none |
| `SCHEDULE_OPEN_PLANNING_SURFACES` | Schedule | 规划入口 / 创建行动 / 打开行动详情 | none |
| `SCHEDULE_OPEN_DIARY_DETAIL` | Schedule | 打开日记详情 | writes |
| `SCHEDULE_LEGACY_PLAN_BIO_EDITOR` | PlanDetailModal / ProjectDetailModal | 旧兼容编辑详情 | writes |
| `THOUGHT_CARD_OPEN_DETAIL_OR_BOARD` | Thoughts | 想法卡片 / 空间卡片 | none |
| `THOUGHT_PILE_OPEN` | Thoughts | 打开想法堆 | none |
| `THOUGHT_PILE_RENAME_TITLE` | ThoughtPile | 点击顶部标题重命名 | writes |
| `WHITEBOARD_CARD_OPEN_DETAIL` | Whiteboard | 想法 / 实体 / 规划卡片 | writes |
| `WAREHOUSE_OPEN_ADD_ITEM_DETAIL` | Warehouse / EntityValueMuseum | 实体卡片 / 价值记录 / 新增 FAB | writes |
| `WAREHOUSE_OPEN_ITEM_NOTE_EDITOR` | AddItem | 新增小记 / 编辑小记 / 被提及 | writes |
| `MUSEUM_OPEN_DETAIL` | Museum | 档案卡片 | none |
| `WAREHOUSE_ITERATION_OPEN_RELATED_ITEM` | AddItem / StackDetail | 旧物 / 接替 / 子实体 | writes |
| `SHARED_PLAN_NAVIGATION_OPEN_DETAIL` | Shared plan surfaces | 打开目标 / 项目 / 行动 / 阶段 | writes |
| `PILE_MENU_OPEN_WHITEBOARD` | ThoughtPile | 打开白板视图 | none |
| `REVIEW_OPEN_MUSEUM_ENTRY` | DataCenter | 实体价值馆 / 旧物博物馆入口 | none |
| `THOUGHT_INPUT_OPEN_BIO_DETAIL` | Shared thought input | 编辑想法 | writes |

### 阶段 4：强手势和系统能力补充

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `MARKDOWN_IMAGE_AND_TOOLBAR_SYSTEM_ACTIONS` | BioDetail | 内联图片长按删除 / 工具栏插入图片 / 标题长按 | writes |
| `SPEECH_TO_TEXT_PERMISSION` | BioDetail | 开始听写 | writes |
| `PROFILE_APPLE_SYNC_PERMISSIONS` | ProfileScreen | 日历同步 / 提醒事项同步 Switch | systemPreference |
| `PROFILE_APPLE_CALENDAR_IMPORT_EXPORT` | ProfileScreen | 导入 Apple 日历 / 导出到 Apple 日历 | writes |
| `LEGACY_PLAN_DETAIL_ACTION_SHEET` | PlanDetailModal / ProjectDetailModal | 删除项目 | writes |
| `PROJECT_DETAIL_STATUS_AND_DATES` | ProjectDetailModal | 展示状态 / 开始日期 / 结束日期 | writes |
| `ACTION_DETAIL_AUX_DATE_PICKERS` | ActionDetailModal | 开始日期 / 截止日期 | writes |
| `ITEM_MODAL_PICKER_SYSTEM_DIALOG` | AddItem | 输入框 / ActionSheet 选择器 / 日期选择器 | writes |
| `COLOR_LABEL_PICKER_MANAGE_LABELS` | ColorLabelPicker | 选择 / 新建 / 删除颜色标签 | writes |
| `DRAGGABLE_PILL_EDIT_MENU` | Warehouse / Thoughts | 重命名 / 删除 / 取消 | writes |

### 阶段 5：归属迁移投影批量补充

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `THOUGHT_BIO_ITERATE_AND_PLANT` | BioDetail | 迭代 / 删除历史版本 / 种植为行动项目长期目标 | writes |
| `PILE_PLAN_LINK_UNLINK` | ThoughtPile | 关联规划 / 取消关联 | writes |
| `LINKED_THOUGHTS_SECTION_OPEN_PIN` | Schedule | 打开关联想法 / 打开想法堆预览 / 固定想法堆 | writes |
| `PROJECT_DETAIL_LINK_ACTIONS` | ProjectDetailModal | 关联已有行动 / 新建行动 / 打卡行动 | writes |
| `ACTION_DETAIL_LINKED_ENTITY_PICKER` | ActionDetailModal | 添加关联实体 / 打开单位选择器 | writes |
| `THOUGHT_SELECTION_BULK_BAR_ACTIONS` | Thoughts | 置顶 / 移动 / 组合 / 删除 | writes |
| `WAREHOUSE_SELECTION_BULK_BAR_ACTIONS` | Warehouse | 置顶 / 移动 / 组合 / 删除 | writes |

### 阶段 6：业务域冻结入口清零补充

| Operation ID | 页面 | 控件 / 手势 | 数据后果 |
|---|---|---|---|
| `VISION_DETAIL_STRUCTURE_EDIT` | VisionDetailModal | 添加项目 / 展开当前阶段周期 / 下一阶段 | writes |
| `ACTION_DETAIL_LOAD_STATE` | ActionDetailModal | 加载颜色标签 / 详情 / 记录 | read |
| `SCHEDULE_CHECK_IN_AND_OVERDUE_ACTIONS` | Schedule | 打卡 / 完成量 / 顺延 / 放弃 / 实际投入 | writes |
| `SCHEDULE_EVENT_TIME_UPDATE` | Schedule | 时间轴拖拽改时间确认 | writes |
| `SCHEDULE_ACTION_IMAGE_PREVIEW` | Schedule | 当下行动图片缩略图预览 | none |
| `WHITEBOARD_SELECTION_REMOVE_FROM_BOARD` | Whiteboard | 删除选中卡片 | projection |
| `WAREHOUSE_MOVE_ITEM_TO_CATEGORY` | Warehouse | 移动实体到分类 / 子分类 | writes |
| `WAREHOUSE_CATEGORY_OPEN_WHITEBOARD` | Warehouse | 当前分类再次点击打开白板 | projection |

## 发布前总门

| 层级 | 命令 / 文档 | 目的 |
|---|---|---|
| 页面合同 | `npm run audit:page-contracts` | 确认当前路由与本文矩阵、README 索引、关键门禁一致 |
| 真机证据索引 | `npm run audit:page-device-smoke` | 确认 Operation ID 的 manualEvidence 都能追到真机 smoke token |
| 真机发布证据 | `npm run audit:page-device-smoke:release` | 确认 release-blocking token 已全部实测并回填为 `passed` |
| 页面操作总门 | `npm run audit:page-operations` | 一次跑完页面合同、交互覆盖和真机证据索引 |
| Skill 合同 | `npm run validate:skills` | 确认 AI 规则层没有断链或漂移 |
| 核心体验 | `npm run audit:core-experience` | DayRecord、BioDetail、移动、未分类生命周期固定 smoke |
| 数据安全 | `npm run audit:db-survival && npm run audit:db-integrity && npm run audit:db-orphans` | 启动、删除、恢复、硬孤儿 |
| 备份恢复 | `npm run audit:backup && npm run audit:backup-roundtrip && npm run audit:restore-open` | 导出、恢复、打开回归 |
| 双端设备 | `docs/device-smoke/device_smoke_checklist_2026-04-21.md` | 真机/模拟器逐域验收 |
| iOS 上架 | `npm run health:ios-release && npm run audit:page-device-smoke:release && npm run audit:app-store-submission` | iOS 发布窗口总门，真机证据未回填时不得提交 |
| 全量收口 | `npm run health:all` | 双端 export + 全量静态/运行时门 |

## 页面操作矩阵

### Main / Navigation Shell

| 页面 / Route | P0 操作 | 自动门已覆盖 | 需真机手测 | 需补门 |
|---|---|---|---|---|
| Main | 进入三大 Tab、返回 Stack 页后 TabBar 状态恢复、底部胶囊不出现脏边 | `audit:navigation-shell`, `audit:device-checklist`, `audit:platform-capabilities` | iOS 侧滑返回、Android 返回键、底部安全区 | 暂无 |
| Warehouse | 进入仓库、切换分类、搜索、新增实体、进入 Profile / Museum / RecycleBin | `audit:warehouse-move`, `audit:uncategorized-item-lifecycle`, `audit:core-experience` | 长列表滚动、编辑模式、搜索焦点、FAB 与 TabBar 遮挡 | 仓库首页完整操作矩阵可继续细化 |
| Schedule | 当下页、周日期条、行动详情、DayRecord、上下滑图谱/设置 | `audit:tidal-pointer-layout`, `audit:day-record-submit`, `audit:day-record-empty-close`, `audit:relationship-graph-*` | 上下滑阈值震动、短内容页误触、键盘、番茄钟后台/退出 | 当下页强手势建议补专门 smoke |
| Thoughts | 想法列表、分类胶囊、卡片打开、移动、删除、白板入口、日记本入口 | `audit:thought-tags`, `audit:thought-home-move`, `audit:live-preview-edit`, `audit:core-experience` | 批量编辑、中文输入、卡片堆打开/返回 | 想法首页删除/回收站链路可补专门 smoke |
| Profile | 进入设置、回望、回收站、备份恢复、平台差异入口 | `audit:android-surface`, `audit:ios-master-surface`, `audit:backup*`, `audit:restore-open` | iOS Apple-only 入口、Android 隐藏入口、系统文件选择器 | Profile 操作矩阵仍偏设备 checklist |

### Warehouse Domain

| 页面 / Route | P0 操作 | 自动门已覆盖 | 需真机手测 | 需补门 |
|---|---|---|---|---|
| AddItem | 新增/编辑实体、保存返回、图片、分类、状态、实体小记、告别、删除 | `audit:warehouse-detail`, `audit:uncategorized-item-lifecycle`, `audit:db-orphans` | 图片裁剪、日期选择、键盘、关闭保存、告别弹窗 | 当前 `audit:warehouse-detail` 必须保持全绿 |
| StackDetail | 组合实体详情、子实体打开/移除/删除、告别子实体过滤 | `audit:warehouse-detail`, `audit:db-orphans` | 子实体滑动/跳转、返回后列表刷新 | 建议补 Stack 专项 smoke |
| Museum | 旧物博物馆列表、馆藏打开、空态、返回 | `mod-warehouse/resources/museum.md`, `audit:device-checklist` | 多列列表、图片缺失、返回后刷新 | 建议补 Museum 查询/删除后消失 smoke |
| EntityValueMuseum | 实体价值馆列表、价值记录打开、空态、返回 | `audit:warehouse-detail`, `audit:page-contracts` | 有价格实体筛选、编辑后刷新、返回栈 | 需真机覆盖回望入口打开 |
| MuseumDetail | 取出为使用中、取出为冷落期、删除到回收站、原始档案/记忆碎片展示 | `audit:uncategorized-restore`, `audit:db-orphans`, `mod-warehouse/resources/museum.md` | ActionSheet、二次删除确认、回收站恢复后字段完整 | 建议补 MuseumDetail 删除/恢复专项 audit |
| CategoryPickerModal | 选择叶子分类、取消、层级滚动 | `audit:warehouse-move`, `mod-warehouse/resources/category-hierarchy.md` | 长层级滚动、键盘/安全区 | 可后置 |
| ImageCropModal | 拖动、缩放、确认裁剪、取消 | `sys-gesture-principles`, `mod-warehouse/resources/entity-detail.md` | 双指缩放、裁剪后图片显示 | 需补真机手测记录 |
| FarewellModal | 告别反思、图片、只告别、告别并迭代、取消 | `mod-warehouse/resources/entity-detail.md`, `audit:warehouse-detail` | 图片选择、长文本、迭代链跳转 | 可补迭代链 smoke |

### Thoughts / Editor Domain

| 页面 / Route | P0 操作 | 自动门已覆盖 | 需真机手测 | 需补门 |
|---|---|---|---|---|
| BioDetail | Save-on-Back、实时预览、工具栏、@ 提及、新建想法/实体、图片删除 | `audit:live-preview-edit`, `audit:thought-tags`, `audit:core-experience`, `eng-thought-template` | 中文输入法、键盘附件、选区动作、modal 返回 | 自动保存压力测试可补 |
| ActionThoughtDetail | 行动备注从行动详情进入，保存回写当前行动 | `mod-schedule-homepage/resources/action-detail.md`, `audit:platform-capabilities` | 详情内入栈/返回、键盘 | 需补行动备注回写 smoke |
| DiaryDetail | 日记编辑、空内容关闭、按日期 upsert、回读 | `audit:day-record-submit`, `audit:day-record-empty-close`, `audit:core-experience` | 键盘、返回、当天重复编辑 | 暂无 |
| ThoughtPile | 卡片堆打开、子内容移动/返回、堆内编辑 | `audit:thought-home-move`, `mod-thought-editor/resources/thoughts-screen.md` | 入栈动画、返回语义、长列表 | 可补 Pile 专项 smoke |
| Whiteboard | 打开、平移、缩放、长按新增、导入、分组、返回 | `audit:whiteboard-contract`, `audit:whiteboard-data`, `audit:whiteboard-open` | 双端手势、长按菜单、卡片拖拽、缩放边界 | 长按菜单具体动作可补 audit |
| ImportCardModal | 导入想法/实体/照片/便签/分组 | `eng-whiteboard`, `audit:whiteboard-contract` | 弹窗选择、取消、导入后投影 | 可后置 |

### Schedule / Planning Domain

| 页面 / Route | P0 操作 | 自动门已覆盖 | 需真机手测 | 需补门 |
|---|---|---|---|---|
| SchedulePlanDetail | 目标/项目/行动详情原生入栈、保存、删除/完成、关联实体、备注 | `audit:planning-open`, `audit:planning-surface`, `audit:planning-lifecycle`, `mod-goal-system` | iOS 右滑返回、详情间 push、键盘 | 行动备注回写 smoke |
| PlanPanorama | 当前/全部切换、新增目标/项目/行动、打开详情、统一规划白板入口 | `audit:planning-open`, `audit:planning-surface`, `audit:legacy-planning` | FAB 菜单、详情入栈、白板入口 | 暂无 |
| ActionDetailModal | 行动时间、地点、关联实体、打卡、备注入口 | `mod-schedule-homepage/resources/action-detail.md`, `audit:planning-lifecycle` | 时间选择器、实体选择器、打卡反馈 | 可补行动 CRUD smoke |
| PlanDetailModal / ProjectDetailModal / VisionDetailModal | 旧兼容详情打开/关闭、内容展示、跳转新详情 | `audit:legacy-planning`, `audit:planning-surface` | 旧兼容路径仍不崩 | 逐步收口到原生详情后可降级 |
| DurationPickerModal | 行动时长选择、确认/取消 | `mod-tidal-flow`, `audit:tidal-pointer-layout` | 滚轮/滑动体验 | 可后置 |
| DayRecord / Diary 联动 | 日记/想法输入、提交、空内容关闭、回读 | `audit:day-record-submit`, `audit:day-record-empty-close` | 键盘、提交后焦点、页面回弹 | 暂无 |

### Profile / Release Domain

| 页面 / Route | P0 操作 | 自动门已覆盖 | 需真机手测 | 需补门 |
|---|---|---|---|---|
| DataCenter | 回望数据、相册馆/想法馆/规划馆/实体价值馆/旧物博物馆入口 | `mod-profile-review`, `audit:review-findings`, `audit:device-checklist` | 大数据量滚动、入口跳转 | 建议补 DataCenter smoke |
| RecycleBin | 恢复、永久删除、筛选、自动清理剩余天数 | `audit:uncategorized-restore`, `audit:db-integrity`, `audit:db-orphans` | iOS ActionSheet、Android Alert fallback、永久删除确认 | 建议补 RecycleBin UI smoke |
| ProfileScreen | 备份、恢复、回收站、回望、Apple-only 设置入口 | `audit:backup`, `audit:backup-roundtrip`, `audit:restore-open`, `audit:android-surface`, `audit:ios-release` | 文件选择器、分享面板、权限弹窗 | 备份恢复仍需真机实跑 |

## P0 缺口队列

| 优先级 | 缺口 | 原因 | 建议 |
|---|---|---|---|
| P0 | `audit:warehouse-detail` 当前必须全绿 | 实体详情是仓库核心保存/告别/删除链路 | 上架前修复现有字段合同失败项 |
| P0 | MuseumDetail 删除/恢复专项 smoke | 旧物博物馆已新增删除入口，属于数据生命周期 | 增加脚本覆盖 `deleteItem -> RecycleBin restore -> Museum 不再显示` |
| P0 | 当下页上下滑真机手势记录 | 图谱/设置覆盖层是误触高风险 | 在 device checklist 里补具体阈值退回案例，必要时加脚本门阻断速度触发 |
| P1 | RecycleBin UI smoke | 恢复/永久删除对用户数据敏感 | 增加 source_table 分支和二次确认合同 |
| P1 | StackDetail / ImageCropModal 真机记录 | 组合与裁剪靠手势/媒体 | 纳入设备 smoke artifacts |
| P1 | ActionDetail 备注回写 smoke | 详情到 BioDetail 的跨模块保存链路较长 | 增加 `ActionThoughtDetail` 回写合同 |
| P1 | 真机 smoke 队列全量回填 | 目前 114 条 token 仍是 `planned` | 先执行 `npm run inspect:page-smoke-queue -- --category "P0 data-safety" --status planned --all` |

## 上架前验收口径

只有同时满足以下条件，才能说“页面操作逻辑已达到上架级闭环”：

- `npm run audit:page-contracts` 通过。
- `npm run audit:page-device-smoke:release` 通过；所有 release-blocking token 必须是 `passed`。
- `npm run health:ios-release` 通过，且 `audit:warehouse-detail` 不再有已知失败。
- `docs/device-smoke/device_smoke_checklist_2026-04-21.md` 至少完成 iOS 真机/模拟器一轮回填。
- P0 缺口队列没有未处理阻塞项。
- 新增页面或新高风险操作已经同步对应 `mod-*`/`eng-*`/`sys-*` skill。
