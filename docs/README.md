# 减熵 App — 文档索引

> 哲学先写（指导开发），规范后写（等功能稳定）。
> 最后更新：2026-04-21

---

## 当前真相

> 如果多份文档冲突，先看这组。

| 文档 | 内容 |
|------|------|
| [repo_truth_map.md](./repo_truth_map.md) | **TRUTH** — 当前单一真相源排序，告诉你冲突时该信谁 |
| [active_feature_map.md](./active_feature_map.md) | **ACTIVE** — 当前活跃功能、入口与承载代码 |
| [screen_naming_contract.md](./contracts/screen_naming_contract.md) | **SCREEN NAMES** — 全量界面命名合同：用户短名、团队正式名、route 名与禁用旧叫法 |
| [legacy_whitelist.md](./legacy/legacy_whitelist.md) | **LEGACY** — 允许保留的兼容链，以及它们的删除条件 |
| [product_philosophy.md](./product/product_philosophy.md) | **WHY** — 产品哲学、心理学理论、设计信念 |
| [product_story.md](./product/product_story.md) | **STORY** — 对外产品叙事：为什么是一本记录一切的小记录本 |
| [health_checklist.md](./health/health_checklist.md) | **HEALTH** — 项目专用代码健康定义、门槛与验收流程 |
| [runtime_convergence_plan_2026-04-20.md](./health/runtime_convergence_plan_2026-04-20.md) | **NOW PLAN** — 当前这轮运行时收口的 phase、范围与退出条件 |
| [core_experience_closure_plan_2026-04-20.md](./health/core_experience_closure_plan_2026-04-20.md) | **NEXT PLAN** — 下一轮核心体验闭环方案：DayRecord、Live Preview、未分类生命周期、smoke 固定化 |
| [final_closure_plan_2026-04-20.md](./release/final_closure_plan_2026-04-20.md) | **FINAL PLAN** — 最后收尾计划：核心体验 smoke、Android 安装、双端真机验收、交付面收束 |
| [release_scope_freeze_2026-04-20.md](./release/release_scope_freeze_2026-04-20.md) | **SCOPE FREEZE** — 当前收尾交付边界：哪些主线必须继续推进，哪些事项默认后置 |
| [ios_release_master_plan.md](./release/ios_release_master_plan.md) | **IOS MASTER** — 当前唯一主目标：iOS 先完整开发、先封版、先上架；Android 降级为不阻塞主线的平台对齐工程 |
| [ios_release_gate_checklist.md](./release/ios_release_gate_checklist.md) | **IOS GATE** — iOS 上架验收门：范围、母版、功能、稳定性、发布材料与构建证据清单 |
| [ios_master_surface_contract.md](./release/ios_master_surface_contract.md) | **IOS SURFACE** — iOS 母版页面合同：三大域首页、白板、编辑器的壳层与平台隔离规则，后续 Android 只能向其对齐 |
| [ios_release_status_2026-04-21.md](./release/ios_release_status_2026-04-21.md) | **IOS STATUS** — 最新 iOS 发布状态快照：已通过的仓库级门、当前唯一外部阻断与下一步最短路径 |
| [page_operation_contracts.md](./release/page_operation_contracts.md) / [page_operation_registry.json](./release/page_operation_registry.json) / [page_operation_closure_7_stage_plan.md](./release/page_operation_closure_7_stage_plan.md) / [page_operation_smoke_matrix.md](./device-smoke/page_operation_smoke_matrix.md) / [page_operation_smoke_queue.md](./device-smoke/page_operation_smoke_queue.md) | **PAGE CONTRACTS** — 上架页面操作合同矩阵 + Operation ID 追溯登记表 + 七阶段执行计划 + 真机证据矩阵/优先队列：按按钮/手势列 P0 操作、源码锚点、数据后果、自动门、真机手测点和缺口队列 |
| [android_health_standard.md](./platform/android_health_standard.md) | **ANDROID HEALTH** — Android 端健康标准、分级口径与反模式 |
| [android_feature_matrix.md](./platform/android_feature_matrix.md) | **ANDROID MATRIX** — Android 端功能矩阵：可用 / 隐藏 / 后续扩展 |
| [android_verification_snapshot_2026-04-20.md](./platform/android_verification_snapshot_2026-04-20.md) | **ANDROID EVIDENCE** — Android 端仓库级验证快照：门禁、脚本证据与剩余补证项 |
| [dual_platform_readiness_2026-04-20.md](./platform/dual_platform_readiness_2026-04-20.md) | **DUAL PLATFORM** — 双端完备度评估：仓库级门禁、分发闭环、设备级验收的剩余距离 |
| [platform_layering_plan_2026-04-21.md](./platform/platform_layering_plan_2026-04-21.md) | **PLATFORM LAYERING** — 平台分层总方案：为什么不拆成两个完整 App、哪些层继续共享、哪些模块应拆成 `.ios/.android` |
| [platform_change_control_standard_2026-04-21.md](./platform/platform_change_control_standard_2026-04-21.md) | **PLATFORM CONTROL** — 更严格的平台改动控制标准：哪些地方绝不能分叉、什么情况下才允许分平台、每次跨平台改动必须补哪些证据 |
| [platform_branch_whitelist_2026-04-21.md](./platform/platform_branch_whitelist_2026-04-21.md) | **PLATFORM WHITELIST** — 平台分叉白名单：哪些 direct `Platform.OS` 目前被临时允许、未来哪些根路径才允许新增 `.ios/.android` |
| [whiteboard_dual_platform_contract.md](./contracts/whiteboard_dual_platform_contract.md) | **WHITEBOARD CONTRACT** — 白板双端统一合同：头部、卡片材质、几何规则、真机验收与工程门 |
| [device_smoke_checklist_2026-04-21.md](./device-smoke/device_smoke_checklist_2026-04-21.md) | **DEVICE CHECKLIST** — 最新双端真机验收单：按主导航和五大域逐页记录设备、构建来源、结果与问题 |
| [device_smoke_run_2026-04-21.md](./device-smoke/device_smoke_run_2026-04-21.md) | **DEVICE RUN** — 最新设备级执行记录：iOS 已跑到的事实、Android 当前阻塞点、下一步最小闭环 |
| [release_candidate_summary_2026-04-20.md](./release/release_candidate_summary_2026-04-20.md) | **RC SUMMARY** — 当前收尾主线的改动范围、已验证证据、真实阻塞与下一步最短路径 |

当前健康门禁补充：

- `npm run audit:core-experience`
  - 聚合 5 个固定 smoke：`day-record-submit` / `day-record-empty-close` / `live-preview-edit` / `uncategorized-item-lifecycle` / `uncategorized-restore`
  - 覆盖 DayRecord 提交语义与空内容关闭
  - 覆盖 Live Preview 当前编辑块弱显合同
  - 覆盖 `@新建实体 -> 仓库未分类 -> 沉淀回收 -> restore` 的真相源约束
- `npm run audit:platform-capabilities`
  - 覆盖高风险平台分叉是否回到共享 capability 真相源
- `npm run audit:platform-isolation`
  - 覆盖共享产品主干页面是否仍保持平台中立，平台分层规则/skill/文档是否在位，并确保 `health:android` / `health:all` 都带上这条门
- `npm run audit:platform-branch-budget`
  - 覆盖 direct `Platform.OS` 是否仍收在白名单里，未来新增 `.ios/.android` 是否只落在允许的实现根路径
- `npm run audit:android-surface`
  - 覆盖 Android 端 Apple-only 入口隐藏与编辑器双端工具栏合同
- `npm run audit:ios-release`
  - 覆盖 iOS 上架前的 App 配置、权限文案、EAS iOS profile、提交用 `ascAppId` 与基础资源是否齐备
- `npm run audit:ios-master-surface`
  - 覆盖 iOS 母版页面合同：首页头部、白板头部、编辑器键盘附件与共享页面的中立边界
- `npm run health:ios-release`
  - 把 iOS 当前发布窗口压成一条门：平台边界、核心体验、白板合同、设备 checklist、iOS 母版合同、iOS release 配置与 `expo export --platform ios`
- `npm run audit:device-checklist`
  - 覆盖最新设备级回归 checklist 是否与 README、双端 readiness 文档、当前路由清单一致
- `npm run audit:page-contracts`
  - 覆盖上架页面操作合同矩阵、`page_operation_registry.json` Operation ID、源码锚点、README 索引和关键发布门禁是否一致
- `npm run audit:page-interactions`
  - 覆盖全仓按钮/长按/Switch/ActionSheet/Alert/系统选择器/导航入口是否仍落在 Operation ID、低风险本地 UI、共享基础设施或已冻结业务域基线内；新增未登记交互会阻断发布门
- `npm run audit:page-device-smoke`
  - 索引门：覆盖 `page_operation_registry.json` 中所有 `manualEvidence` 真机 smoke token 是否已进入 `page_operation_smoke_matrix.md`；允许 `planned`
- `npm run audit:page-device-smoke:release`
  - 上架门：所有 release-blocking token 必须已按设备、构建和日期回填为 `passed`；`health:app-store-submission` 已串入这条门
- `npm run audit:page-operations`
  - 页面操作闭环总门：顺序运行页面合同、交互覆盖和真机证据索引三条审计
- `npm run inspect:page-operation -- <Operation ID 或关键词>`
  - 追溯某个按钮/手势的页面、触发、数据后果、成功/取消/失败态、自动门、真机证据和源码锚点
- `npm run inspect:page-interactions -- <中文/文件名/函数名/Operation ID>`
  - 在全仓交互入口中查询具体按钮/长按/Switch/弹窗/导航行，并显示它当前属于 Operation ID、低风险、本域基线还是未分类
- `npm run inspect:page-smoke-queue -- --category "P0 data-safety" --status planned`
  - 按风险层级查看真机 smoke 补证队列，优先跑数据安全、强手势和 release-blocking 流程
- `npm run audit:whiteboard-contract`
  - 覆盖白板双端统一合同：头部动作入口、共享卡片材质、几何 helper 真相源、背景菜单收口与文档索引
- `npm run doctor:android-local`
  - 覆盖本地 Android 构建环境的 JDK / SDK / NDK / CMake / adb 基础完备性
- `npm run build:android:local-debug`
  - 产出本地 debug APK：`android/app/build/outputs/apk/debug/app-debug.apk`

## 目录分层

> 新文档必须先判断归属，不再直接堆到 `docs/` 根目录。

| 目录 | 放什么 |
|------|--------|
| `docs/` | 只放当前入口索引与真相地图：`README.md`、`repo_truth_map.md`、`active_feature_map.md` |
| `docs/contracts/` | 数据库、规划、白板、页面命名、Review findings 等长期合同 |
| `docs/release/` | iOS/App Store 上架计划、发布材料、审核备注、截图证据清单 |
| `docs/platform/` | Android/iOS 双端能力矩阵、平台分层、平台改动控制 |
| `docs/device-smoke/` | 真机/模拟器 smoke checklist、执行记录与 `artifacts/` 截图证据 |
| `docs/health/` | 代码健康定义、阶段性健康计划、运行时收口计划 |
| `docs/product/` | 产品哲学、哲学速查、历史产品叙事归档 |
| `docs/legacy/` | 旧功能、旧模型、兼容层白名单与历史审计 |

## 历史快照 / 审计档案

> 下面这些文档仍然有价值，但属于历史快照，**不能直接覆盖当前运行时真相**。

| 文档 | 内容 |
|------|------|
| [philosophy_quickref.md](./product/philosophy_quickref.md) | **CHEATSHEET** — 关键规则 + 决策树 + 反模式清单 |
| [health_execution_plan.md](./health/health_execution_plan.md) | **PLAN SNAPSHOT** — 2026-04-18 的健康执行快照 |
| [current-code-health-checklist-2026-04-18.md](./health/current-code-health-checklist-2026-04-18.md) | **CHECK SNAPSHOT** — 某次健康收口的阶段性清单 |
| [legacy_feature_audit_2026-04-19.md](./legacy/legacy_feature_audit_2026-04-19.md) | **AUDIT SNAPSHOT** — 全仓旧功能 / 旧模型 / 兼容层残留审计 |
| [legacy_feature_status_2026-04-19.md](./legacy/legacy_feature_status_2026-04-19.md) | **STATUS SNAPSHOT** — 某轮清理后的旧功能现状复核 |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | **WHERE** — 代码目录、路径别名、模块依赖 |

## AI 开发规范

| 场景 | 规范位置 |
|------|---------|
| 写 UI / 改样式 | `.agents/skills/sys-ui-design/` |
| 涉及 iOS / Android 分层、`Platform.OS`、`.ios/.android`、双端一致性 | `.agents/skills/sys-platform-layering/` |
| 涉及手势/拖拽 | `.agents/skills/sys-gesture-principles/` |
| 修改代码前 | `.agents/skills/sys-dev-principles/` |
| 数据库/命名 | `.agents/skills/sys-naming-and-data/` |
| 各模块规范 | `.agents/skills/mod-*/` |

## 已归档（开发稳定后再生成）

以下文档在快速迭代期容易过时，等功能稳定后从代码自动生成：

- ~~feature_spec.md~~ → 分散到各 `mod-*` skill 中
- ~~data_model.md~~ → 上线前从 `core.js` 自动生成
- ~~roadmap.md~~ → 核心约束已提取到 `sys-product-context` skill
