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
| [screen_naming_contract.md](./screen_naming_contract.md) | **SCREEN NAMES** — 全量界面命名合同：用户短名、团队正式名、route 名与禁用旧叫法 |
| [legacy_whitelist.md](./legacy_whitelist.md) | **LEGACY** — 允许保留的兼容链，以及它们的删除条件 |
| [product_philosophy.md](./product_philosophy.md) | **WHY** — 产品哲学、心理学理论、设计信念 |
| [health_checklist.md](./health_checklist.md) | **HEALTH** — 项目专用代码健康定义、门槛与验收流程 |
| [runtime_convergence_plan_2026-04-20.md](./runtime_convergence_plan_2026-04-20.md) | **NOW PLAN** — 当前这轮运行时收口的 phase、范围与退出条件 |
| [core_experience_closure_plan_2026-04-20.md](./core_experience_closure_plan_2026-04-20.md) | **NEXT PLAN** — 下一轮核心体验闭环方案：DayRecord、Live Preview、未分类生命周期、smoke 固定化 |
| [final_closure_plan_2026-04-20.md](./final_closure_plan_2026-04-20.md) | **FINAL PLAN** — 最后收尾计划：核心体验 smoke、Android 安装、双端真机验收、交付面收束 |
| [release_scope_freeze_2026-04-20.md](./release_scope_freeze_2026-04-20.md) | **SCOPE FREEZE** — 当前收尾交付边界：哪些主线必须继续推进，哪些事项默认后置 |
| [ios_release_master_plan.md](./ios_release_master_plan.md) | **IOS MASTER** — 当前唯一主目标：iOS 先完整开发、先封版、先上架；Android 降级为不阻塞主线的平台对齐工程 |
| [ios_release_gate_checklist.md](./ios_release_gate_checklist.md) | **IOS GATE** — iOS 上架验收门：范围、母版、功能、稳定性、发布材料与构建证据清单 |
| [ios_master_surface_contract.md](./ios_master_surface_contract.md) | **IOS SURFACE** — iOS 母版页面合同：三大域首页、白板、编辑器的壳层与平台隔离规则，后续 Android 只能向其对齐 |
| [ios_release_status_2026-04-21.md](./ios_release_status_2026-04-21.md) | **IOS STATUS** — 最新 iOS 发布状态快照：已通过的仓库级门、当前唯一外部阻断与下一步最短路径 |
| [android_health_standard.md](./android_health_standard.md) | **ANDROID HEALTH** — Android 端健康标准、分级口径与反模式 |
| [android_feature_matrix.md](./android_feature_matrix.md) | **ANDROID MATRIX** — Android 端功能矩阵：可用 / 隐藏 / 后续扩展 |
| [android_verification_snapshot_2026-04-20.md](./android_verification_snapshot_2026-04-20.md) | **ANDROID EVIDENCE** — Android 端仓库级验证快照：门禁、脚本证据与剩余补证项 |
| [dual_platform_readiness_2026-04-20.md](./dual_platform_readiness_2026-04-20.md) | **DUAL PLATFORM** — 双端完备度评估：仓库级门禁、分发闭环、设备级验收的剩余距离 |
| [platform_layering_plan_2026-04-21.md](./platform_layering_plan_2026-04-21.md) | **PLATFORM LAYERING** — 平台分层总方案：为什么不拆成两个完整 App、哪些层继续共享、哪些模块应拆成 `.ios/.android` |
| [platform_change_control_standard_2026-04-21.md](./platform_change_control_standard_2026-04-21.md) | **PLATFORM CONTROL** — 更严格的平台改动控制标准：哪些地方绝不能分叉、什么情况下才允许分平台、每次跨平台改动必须补哪些证据 |
| [platform_branch_whitelist_2026-04-21.md](./platform_branch_whitelist_2026-04-21.md) | **PLATFORM WHITELIST** — 平台分叉白名单：哪些 direct `Platform.OS` 目前被临时允许、未来哪些根路径才允许新增 `.ios/.android` |
| [whiteboard_dual_platform_contract.md](./whiteboard_dual_platform_contract.md) | **WHITEBOARD CONTRACT** — 白板双端统一合同：头部、卡片材质、几何规则、真机验收与工程门 |
| [device_smoke_checklist_2026-04-21.md](./device_smoke_checklist_2026-04-21.md) | **DEVICE CHECKLIST** — 最新双端真机验收单：按主导航和五大域逐页记录设备、构建来源、结果与问题 |
| [device_smoke_run_2026-04-21.md](./device_smoke_run_2026-04-21.md) | **DEVICE RUN** — 最新设备级执行记录：iOS 已跑到的事实、Android 当前阻塞点、下一步最小闭环 |
| [release_candidate_summary_2026-04-20.md](./release_candidate_summary_2026-04-20.md) | **RC SUMMARY** — 当前收尾主线的改动范围、已验证证据、真实阻塞与下一步最短路径 |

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
- `npm run audit:whiteboard-contract`
  - 覆盖白板双端统一合同：头部动作入口、共享卡片材质、几何 helper 真相源、背景菜单收口与文档索引
- `npm run doctor:android-local`
  - 覆盖本地 Android 构建环境的 JDK / SDK / NDK / CMake / adb 基础完备性
- `npm run build:android:local-debug`
  - 产出本地 debug APK：`android/app/build/outputs/apk/debug/app-debug.apk`

## 历史快照 / 审计档案

> 下面这些文档仍然有价值，但属于历史快照，**不能直接覆盖当前运行时真相**。

| 文档 | 内容 |
|------|------|
| [philosophy_quickref.md](./philosophy_quickref.md) | **CHEATSHEET** — 关键规则 + 决策树 + 反模式清单 |
| [health_execution_plan.md](./health_execution_plan.md) | **PLAN SNAPSHOT** — 2026-04-18 的健康执行快照 |
| [current-code-health-checklist-2026-04-18.md](./current-code-health-checklist-2026-04-18.md) | **CHECK SNAPSHOT** — 某次健康收口的阶段性清单 |
| [legacy_feature_audit_2026-04-19.md](./legacy_feature_audit_2026-04-19.md) | **AUDIT SNAPSHOT** — 全仓旧功能 / 旧模型 / 兼容层残留审计 |
| [legacy_feature_status_2026-04-19.md](./legacy_feature_status_2026-04-19.md) | **STATUS SNAPSHOT** — 某轮清理后的旧功能现状复核 |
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
