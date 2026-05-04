# 减熵 App — 全页面操作闭环七阶段执行计划

> 目标状态：可发布、可维护、用户数据不会被意外伤害。
> 执行原则：每完成一阶段，先重跑机器审计，再根据新的交互覆盖基线调整下一阶段范围；不靠记忆判断按钮是否闭环。

## 当前基线

| 指标 | 当前值 | 目标 |
|---|---:|---:|
| 全仓交互入口 | 673 | 持续冻结 |
| 已绑定 Operation ID | 557 | 新增交互优先绑定 |
| 低风险本地 UI | 66 | 只允许真实低风险 |
| 共享基础设施 | 50 | 保持由上层页面承接 |
| 业务域冻结基线 | 0 | 必须保持为 0 |

每阶段执行顺序固定：

1. 读取本阶段涉及的页面、hook、共享数据库函数和对应 skill。
2. 将每个高风险按钮、ActionSheet 选项、Alert 选项、系统弹窗、强手势登记为 `Operation ID`。
3. 为每个 `Operation ID` 写清成功态、取消态、失败态、数据后果、源码锚点、自动门和真机证据。
4. 运行 `npm run audit:page-contracts` 与 `npm run audit:page-interactions`。
5. 如果扫描基线变化，优先补 `Operation ID`；只有真实低风险或基础设施变化才更新 `docs/release/page_interaction_coverage.json`，并在本文件记录判断。

## 阶段 1：数据伤害链路

范围：

- 删除、恢复、永久删除、软删除、级联删除。
- 保存前返回、自动保存、告别、迭代、批量删除。
- 会让用户数据离开原位置的堆叠、文件夹、分类删除。

本阶段优先页面：

- Warehouse：`AddItem`、`StackDetail`、仓库首页批量操作、分类删除、MuseumDetail、RecycleBin。
- Thoughts：想法首页批量删除、移动、创建文件夹、删除子栏。
- Schedule：行动删除、规划树删除、阶段/项目/目标删除、专注保存/放弃。
- Profile：备份、恢复、回收站已在首批登记里覆盖，阶段 1 复核不重复登记。

退出条件：

- 所有 P0/P1 数据伤害入口都有 `Operation ID`。
- 每个删除类操作必须写清是软删除、硬删除、分类物理删除还是只移除投影。
- 每个二次确认必须有取消态，取消态必须不写库、不返回、不刷新成成功态。
- `audit:page-contracts` 和 `audit:page-interactions` 通过。

阶段 1 后重评：

- 查看 `domainTriagedEntrypoints` 是否继续保持 0，以及 Warehouse / Thought / Schedule 是否有新增未登记入口。
- 若剩余主要是写库保存，则阶段 2 聚焦保存/创建。
- 若剩余主要是导航/系统弹窗，则阶段 2 顺序前移到导航和系统能力。

## 阶段 2：创建、保存、编辑写库

范围：

- 新增实体、想法、日记、目标、项目、行动、便签、白板卡片。
- 标题、正文、日期、颜色、标签、属性、图片、模板、关联实体等写库。
- 自动保存、防抖保存、卸载保存、返回保存。

退出条件：

- 写库入口都有 `Operation ID` 或明确属于已登记的父级保存合同。
- 失败态必须能提示或保留原数据，不能只更新本地 UI。
- 空标题、空内容、取消 prompt 不应生成空壳数据。

## 阶段 3：跨页导航和返回语义

范围：

- 主 Tab、Stack push/navigate、Modal 关闭回调、详情页间跳转。
- `BioDetail`、`AddItem`、`SchedulePlanDetail`、`ActionDetailModal`、`Whiteboard`、`DataCenter` 的入栈/出栈。
- 返回前保存、返回后刷新、参数携带、旧兼容 modal 与新原生详情的边界。

退出条件：

- 所有会跨页的按钮都有成功态和返回态。
- `navigate` 与 `push` 的使用场景明确，不允许详情页复用导致串页。
- 真机 checklist 覆盖 iOS 右滑返回和 Android 返回键。

## 阶段 4：强手势、长按和系统能力

范围：

- 当下页上下拉阈值、白板长按新增、白板拖拽/缩放、图片裁剪、列表长按编辑。
- 相机、相册、文档选择、分享、Apple Calendar/Reminder 同步。
- Haptic 阈值反馈、权限拒绝、系统弹窗取消。

退出条件：

- 强手势必须按最终位移或明确状态机触发，不能只靠瞬时速度。
- 穿过阈值和退回阈值的震动规则必须闭环。
- 权限拒绝、系统选择取消不写库。

## 阶段 5：归属迁移、投影和批量操作

范围：

- 想法移动、实体移动、分类迁移、堆叠、想法文件夹、白板导入投影。
- 图谱节点点击、@ 提及跳转、链接创建/删除、取消关联。
- 批量置顶、批量移动、批量删除、批量创建聚合容器。

退出条件：

- 源数据归属改变和白板投影必须分开登记。
- 批量操作必须有部分成功/部分失败策略。
- 不允许投影操作修改源数据归属。

## 阶段 6：真机证据和发布补证

范围：

- iOS 真机、iOS 模拟器、Android 真机/模拟器。
- 不能靠静态脚本验证的内容：系统弹窗、权限、键盘、手势、Haptic、分享面板、安全区。
- 每条真机证据使用 `device-smoke:<operation-or-flow>` 命名并回填结果。

退出条件：

- 所有 `releaseBlocker: true` 的 `Operation ID` 都至少有一条真机证据占位。
- P0 手势和系统弹窗必须有实际跑过的设备记录。
- 失败记录必须进入 P0/P1 缺口队列，不能只写“待观察”。
- `npm run audit:page-device-smoke:release` 必须通过；`planned`、`failed`、`blocked` 都不能进入 App Store 提交门。

## 阶段 7：发布门和维护制度

范围：

- `health:ios-release`、`health:all`、页面合同审计、交互覆盖审计、skill 校验。
- 新增页面、新按钮、新强手势、新写库入口的变更门禁。
- 文档、登记表、源码锚点、真机证据之间的一致性。

退出条件：

- `npm run health:ios-release` 至少通过当前发布窗口要求的所有仓库级门。
- `audit:page-contracts` 和 `audit:page-interactions` 纳入发布前必跑。
- `health:app-store-submission` 必须串入 `audit:page-device-smoke:release`，避免真机结果未回填时误判为可提交。
- 新增交互若没有 Operation ID、低风险归类或明确豁免，审计必须失败。

## 阶段状态

| 阶段 | 当前状态 | 下一步判定依据 |
|---|---|---|
| 1. 数据伤害链路 | 已完成首轮登记 | 61 个入口已从业务域冻结提升为 Operation ID |
| 2. 创建保存写库 | 已完成首轮登记 | 60 个入口已从业务域冻结/低风险规则提升为 Operation ID |
| 3. 跨页导航返回 | 已完成首轮登记 | 79 个入口已从业务域冻结/低风险规则提升为 Operation ID |
| 4. 强手势系统能力 | 已完成首轮登记 | 61 个入口已从业务域冻结/低风险规则提升为 Operation ID |
| 5. 归属迁移投影批量 | 已完成首轮登记 | 当前源码事实下业务域冻结入口已清零，交互入口总数同步冻结为 673 |
| 6. 真机证据补证 | 已完成索引门，发布门已建立 | `page_operation_smoke_matrix.md` 已索引 114 个 evidence token；当前仍需把 release-blocking token 从 `planned` 回填为 `passed` |
| 7. 发布门维护制度 | 已完成业务冻结清零，App Store 门已串入真机发布证据 | `audit:page-operations` 必须通过；`health:app-store-submission` 会在真机证据未回填时阻断 |
