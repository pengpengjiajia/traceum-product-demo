# 减熵 App — 代码健康检查清单

> 用途：把“代码是否健康”从主观感觉，变成可重复执行的验收标准。
> 适用范围：当前 `main` 主干，以及后续所有结构健康化迭代。
> 最后更新：2026-05-02

---

## 0. 当前快照（2026-05-02 00:57 CST）

- [x] `npm run lint -- --quiet`
- [x] `npx tsc --noEmit --pretty false`
- [x] `npx expo export --platform android`
- [x] `npx expo export --platform ios`
- [x] `npm run audit:platform-capabilities`
- [x] `npm run audit:android-surface`
- [x] `npm run audit:navigation-shell`
- [x] `npm run audit:relationship-graph-layout`
- [x] `npm run audit:relationship-graph-navigation`
- [x] `npm run audit:tidal-pointer-layout`
- [x] `npm run audit:ios-master-surface`
- [x] `npm run audit:ios-release`
- [x] `npm run audit:release-workspace`
- [ ] `npm run health:app-store-submission`：等待 App Store Connect 外部证据确认
- [x] `npm run audit:structure`
- [x] `npm run health:all`
- [x] 关键业务烟测证据完整
- [x] 大文件热点已压到结构可控区间
- [x] 运行时代码已清除 UTC ISO 截断取日模式，不再用于业务取日
- [x] Apple 日历同步构造本地日期时不再使用 `new Date('YYYY-MM-DD')`，避免负时区错到前一天
- [x] 启动不再等待 14 MB 本地字体加载，仓库内已无 `assets/` 下超过 5 MB 的运行资产
- [x] `TidalTimelinePane` 继续拆分，时间轴主文件与 `tidal-flow/` 责任文件都低于结构热点阈值
- [x] `DaseinView.styles.js` 已拆出行动行 / 时长 Scrubber 视觉合同到 `DaseinView.actionStyles.js`，从结构热点区间退出
- [x] `DayRecordCard.js` 已拆出日记生命周期到 `day-record/useDayRecordDiaryState.js`，组件只负责面板组合、快速想法和摘录动作
- [x] `useOverlayGesture.js` 已拆出图谱节点水合跳转到 `useGraphNodeNavigation.js`，覆盖层手势与图谱导航职责分离
- [x] 规划投影遗留链完成模型收口
- [x] `backup.ts` 仍在结构硬上限内
- [x] ESLint 已迁移到 `eslint.config.js`，`lint` 不再走 legacy config
- [x] 数据库新增 `audit:db-survival`，阻断运行时删库、非白名单 `DROP TABLE`、重复启动清理和不安全恢复清空
- [x] 数据库新增 `audit:db-integrity`，覆盖规划树递归软删、恢复、硬删与依赖清理
- [x] 备份恢复孤儿校验已拆入 `src/shared/database/backupIntegrity.ts`，`backup.ts` 保持主流程文件并回到结构硬上限内
- [x] Review findings 新增 `audit:review-findings`，覆盖本地日期、release lint、设备清单合同和结构热点预算
- [x] 规划树删除已递归处理 `goal -> project -> habit` 及更深历史层级，避免孤儿行动、死链和阶段分组残留
- [x] 关系图谱节点导航已纳入门禁，所有 `GraphView` 实例必须提供 `onNodePress`
- [x] 图谱关系聚合 helper 已 TS 化为 `src/shared/database/graphData.helpers.ts`，显式约束 `GraphNode` / `GraphLink` / DB link / 层级关系 hydration 边界
- [x] 旧时间图表详情与旧能量配置已从运行时入口、路由、表结构、备份合同和模块文档移除
- [x] 回望页已从「拥有/行动/创作」三 Tab 统计中心收口为范围回望；支持近 7 日 / 近 30 日 / 近 90 日、专注变化、实体回望、旧物博物馆预览和当日连接
- [x] 回望页 skill owner 已收口到 `mod-profile-review`，skill 总数为 19 个且 `validate:skills` 全绿
- [x] 残留扫描仅剩废弃配置表的清理迁移
- [x] `health:all` 已纳入 `audit:ios-master-surface` 与 `audit:ios-release`，不再允许仓库健康假绿但 iOS 发布门失败
- [x] `audit:ios-release` 已覆盖隐私政策、发布材料清单、审核说明、截图尺寸和候选截图声明
- [x] `health:app-store-submission` 已作为最终提审门，阻断未确认的 App Store Connect 截图、TestFlight、审核备注和隐私问卷
- [x] `.gitignore` 已屏蔽 `device-backups/`、真实 SQLite 辅助文件与本地导出备份 JSON，防止真实设备数据误入仓库
- [x] 新增 `audit:release-workspace`，阻断设备备份、原始 SQLite 与本地导出 JSON 被提交进仓库

当前判断：

- 当前仓库自动化门禁已达到 **仓库级健康完成态**。
- 当前发布后长期安全已进入 **Release Candidate 可追踪基线**：代码门禁全绿，前一轮大规模 worktree 已按领域拆成独立提交，当前工作区干净。
- 当前“健康完成态”仅指**仓库级自动门禁**，不等于双端设备级已经完美一致，也不等于 App Store Connect 外部材料已可提交。
- 当前正式证据：
  - `npm run health:all` 于 2026-05-02 00:57 CST 全绿
  - `npm run health:android` 于 2026-04-25 23:52 CST 全绿
  - `npm run health:ios-release` 由 `health:all` 于 2026-05-02 00:57 CST 覆盖并通过
  - `npm run audit:app-store-submission` 于 2026-05-02 00:57 CST 按预期失败，原因是 App Store Connect 外部证据尚未人工确认
  - `npm run lint -- --quiet` 不再出现 legacy ESLint config 提示
  - `audit:platform-capabilities` / `audit:android-surface` 已纳入总门禁
  - `audit:navigation-shell` / `audit:relationship-graph-layout` / `audit:relationship-graph-navigation` / `audit:tidal-pointer-layout` 已纳入 `health:all` / `health:android` / `health:ios-release`
  - `audit:ios-master-surface` 已纳入 `health:all` / `health:ios-release`
  - `audit:db-survival` 已纳入 `health:all` / `health:android` / `health:ios-release`
  - `audit:db-integrity` 已纳入 `health:all` / `health:android` / `health:ios-release`
  - `audit:review-findings` 已纳入 `health:all` / `health:android` / `health:ios-release`
  - `audit:release-workspace` 已纳入 `health:all` / `health:android` / `health:ios-release`
  - `audit:core-experience` 已纳入总门禁，并拆成 5 个固定 smoke：
    `audit:day-record-submit` / `audit:day-record-empty-close` / `audit:live-preview-edit` / `audit:uncategorized-item-lifecycle` / `audit:uncategorized-restore`
  - `planning-open` / `whiteboard-open` / `warehouse-detail` / `restore-open` 四类 smoke 全通过
  - `lint --quiet`、`tsc --noEmit`、`expo export --platform android`、`expo export --platform ios` 全通过
  - 数据库类型边界审计、结构热点审计、skill 校验全部通过
  - 结构热点仍在硬上限内：`thoughtDocumentEditorHtml.js` 为 900 行，`backup.ts` 为 884 行，`MuseumDetailScreen.js` 为 790 行，`useWhiteboardDragHandlers.ts` 为 742 行，`LiveMarkdownEditor.js` 为 706 行
  - `src/features/Schedule/components/TidalTimelinePane.js` 继续保持路由层职责，旧时间图表详情页与图表文件已删除
- 当前发布前必须完成的非代码收口：
  - App Store Connect 截图上传、TestFlight 构建上传、审核备注填写、App Privacy 问卷确认完成后，再运行 `npm run health:app-store-submission`。
- 当前仍有 backlog，但已不再阻塞“健康完成态”判断：
  - 低风险样式热点继续瘦身
  - 更大范围的定向 TS 化
  - UI / 交互层优化与资产体积优化
  - 设备级 Android 安装 / 触控 QA 继续补证
  - 双端分发安装与真机体验补证，见 [dual_platform_readiness_2026-04-20.md](../platform/dual_platform_readiness_2026-04-20.md)

说明：

- 第 3-9 节是后续每轮改动都要重新核查的通用模板，不代表当前快照未通过。
- 当前仓库实际状态以本节和 `npm run health:all` 结果为准。
- Android 端的独立健康口径与功能矩阵，见 [android_health_standard.md](../platform/android_health_standard.md) 与 [android_feature_matrix.md](../platform/android_feature_matrix.md)。
- Android 端的仓库级验证快照，见 [android_verification_snapshot_2026-04-20.md](../platform/android_verification_snapshot_2026-04-20.md)。

---

## 1. 健康的定义

这个项目的“健康”不是指：

- 代码看起来整齐
- 能启动一次
- 没有红屏截图
- 新写了 TS 文件

这个项目的“健康”指的是：

1. 核心链路稳定运行，不会随机白屏、空页、卡死。
2. 数据读写一致，不会静默写错字段，不会导出恢复后断裂。
3. 模块边界清晰，后续改动范围可预测，不靠猜状态值和猜父子关系。
4. 有证据验证，而不是“应该没问题”。

---

## 2. 四级健康状态

### A. 危险态

满足任一条即视为危险态：

- `npm run lint -- --quiet` 失败
- `npx expo export --platform ios` 失败
- 存在已知 P0 / P1 运行错误
- 规划全景、白板、导出恢复任一核心链路出现白屏/空页/红屏
- 数据出现静默错写

**结论**：禁止声称健康，优先修硬错误。

### B. 可运行态

满足以下条件：

- `lint --quiet` 通过
- iOS 导出通过
- 没有当前已知硬错误

但仍存在：

- 大量 warning
- 热点文件职责不清
- 关键链路烟测不完整

**结论**：可以继续开发，但不能视为健康完成。

### C. 收口态

满足以下条件：

- `lint --quiet` 通过
- 全量 `lint` warning 明显下降并进入可控范围
- 规划域、白板域、导出恢复域都有明确烟测结果
- 数据边界不再出现双轨逻辑和重复出口

**结论**：进入 UI 优化前的推荐状态。

### D. 健康完成态

必须同时满足：

1. 工程门槛通过
2. 数据门槛通过
3. 关键业务门槛通过
4. warning 总量压到预算以内

**结论**：可以进入以 UI / 体验为主的迭代阶段。

对当前仓库，正式判定信号为：

- `npm run health:all` 通过
- 第 0 节快照已同步到最新证据

---

## 2.1 每轮修复的收敛标准

每一轮发布前修复都必须先定义“本轮完成后什么算真的收敛”，否则容易出现修一个问题、制造两个新问题。

本项目采用以下固定标准：

- 产品真相先行：先确认当前产品允许什么、禁止什么，再改代码；禁止为了通过审计恢复旧入口或旧概念。
- 数据闭环先行：创建入口允许的数据形态，列表、详情、白板投影、导出恢复都不能丢失、错写或误判为空。
- 门禁同步先行：真实 bug 修复必须同步 Skill / 审计脚本 / 文档合同，避免同类问题下一轮回归。
- 发布快照可复现：影响构建或主链路的新增文件不能停留在 untracked；交付前必须提交或明确列为风险。
- 外部证据不伪造：App Store Connect 截图、TestFlight、审核备注、App Privacy 问卷只能真实完成后再更新标记。

---

## 3. 工程门槛

以下为每轮结构改动后的最低必跑项。

### 3.1 硬门槛

- [ ] `npm run lint -- --quiet`
- [ ] `npx expo export --platform android`
- [ ] `npx expo export --platform ios`
- [ ] `npm run audit:core-experience`
- [ ] `npm run audit:platform-capabilities`
- [ ] `npm run audit:android-surface`

核心体验固定 smoke：

- [ ] `npm run audit:day-record-submit`
- [ ] `npm run audit:day-record-empty-close`
- [ ] `npm run audit:live-preview-edit`
- [ ] `npm run audit:uncategorized-item-lifecycle`
- [ ] `npm run audit:uncategorized-restore`

### 3.2 软门槛

- [ ] `npm run lint` 输出中不再出现新增 error
- [ ] 本轮 warning 总量不高于上一轮，或有明确解释
- [ ] 新增文件不引入新的重复导出、未定义变量、重复 style key

### 3.3 结构门槛

- [ ] 不新增 God File；单文件超过 800 行要说明原因
- [ ] 不新增新的“兼容层套兼容层”
- [ ] 不允许 feature 层直接复制 shared/database 逻辑
- [ ] Barrel export 不允许重复暴露同一符号

---

## 4. 数据门槛

### 4.1 写入正确性

- [ ] 编辑项目不会把 `images`、`date` 等字段写错列
- [ ] `onSave` 回调包含真实 DB 写入，不只是刷新 UI
- [ ] 目标 / 阶段 / 项目 / 行动的父子关系更新后，可重新读取并保持一致

### 4.2 导出恢复正确性

- [ ] 能成功导出完整 JSON
- [ ] 恢复后核心表数据量与导出前大体一致
- [ ] 恢复后图片字段、`deleted_at`、父子关系不丢失
- [ ] 恢复后规划域、仓库域、想法域都能重新打开详情页

### 4.3 生命周期正确性

- [ ] 软删后数据进入回收逻辑，而不是直接悬挂
- [ ] restore 后父子链路恢复
- [ ] 真正删除或清理时，级联表被同步清理

---

## 5. 规划域门槛

这是当前项目的最高风险域之一。

### 5.1 规划全景

- [ ] 进入“规划全景”后不出现空白页
- [ ] Goal / Stage / Project / Action 层级显示正确
- [ ] 切换列表视图 / 甘特视图后不丢内容
- [ ] 点击目标、项目、行动能进入对应详情

### 5.2 项目详情

- [ ] 项目编辑会先关闭旧弹窗，再进入编辑器
- [ ] 保存后标题、内容、开始日期、图片都能回写
- [ ] 项目关联阶段或目标后，重新打开仍一致
- [ ] 新建行动 / 关联行动 / 打卡后，统计值同步刷新

### 5.3 ContextPicker

- [ ] 打开时不崩溃
- [ ] `context` / `item` 两种模式都能正常加载
- [ ] 目标、阶段、项目、行动选择范围符合 `targetType`
- [ ] `onAddNew` 流程不会把 modal 状态留脏

---

## 6. 白板域门槛

### 6.1 入口一致性

- [ ] 项目进入白板、规划空间进入白板的导航一致
- [ ] 不存在同一概念对应多套入口逻辑

### 6.2 投影一致性

- [ ] 白板是投影层，不改坏列表真相源
- [ ] 位置、分组、便签变更不影响核心计划数据
- [ ] 目标 / 项目卡片进入白板后仍能回读详情

### 6.3 数据出口一致性

- [ ] `boardOperations` 作为白板主出口时，不再出现重复转发
- [ ] 数据库总 barrel 无重复导出

---

## 7. 仓库域门槛

### 7.1 AddItem / Detail 链路

- [ ] `AddItemScreen` 中所有 picker / calendar / crop modal 状态闭环
- [ ] 模板切换不依赖不存在的 setter
- [ ] 详情页打开、保存、删除不会留下未定义状态

### 7.2 实体日志 / 关联

- [ ] item biography → thought 的迁移不重复插入
- [ ] item 与 thought / habit 的链接保持一致

---

## 8. Warning 预算

这个项目不适合一开始就要求“warning = 0”，但必须设置收口预算。

### 当前建议预算

- 危险：`warning > 400`
- 可运行：`warning <= 400`
- 收口：`warning <= 200`
- 健康完成：`warning <= 80`

说明：

- `warning` 主要包含 `no-unused-vars`、`react-hooks/exhaustive-deps`、`react/display-name`
- 优先级应为：
  1. `no-undef` / `no-dupe-keys` / `import/export` / `import/named`
  2. 会误导逻辑的 hooks 依赖问题
  3. 大量未使用状态与遗留变量
- 当前状态：`0 warning / 0 error`

---

## 9. 验收流程

每一轮健康化完成后，按以下顺序验收：

1. 跑硬门槛
   - `npm run lint -- --quiet`
   - `npx expo export --platform ios`
2. 跑全量 lint
   - 记录 error / warning 数量
3. 做关键烟测
   - 规划全景
   - 项目详情编辑
   - 白板入口
   - 导出 / 恢复
4. 记录结论
   - 当前属于危险态 / 可运行态 / 收口态 / 健康完成态
   - 下一轮优先清哪一块

---

## 10. 当前推荐判断方式

以后讨论“代码是否健康”，统一按下面格式回答：

### 10.1 先给状态

- 当前状态：危险态 / 可运行态 / 收口态 / 健康完成态

### 10.2 再给证据

- `lint --quiet` 是否通过
- 导出是否通过
- 是否有已知 P0 / P1
- warning 大概处于哪个区间
- 哪个域仍然最危险

### 10.3 最后给结论

- 是否可以继续做 UI
- 是否必须先继续清结构债
- 下一轮最值得处理的模块

---

## 11. 当前项目的判断原则

对这个项目，优先级永远是：

1. 数据正确
2. 结构清晰
3. 验证闭环
4. UI 精修

如果前 3 项没过，就不应过早把主要精力转到 UI 美化。
