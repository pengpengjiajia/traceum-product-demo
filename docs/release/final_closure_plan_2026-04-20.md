# Traceum — 最后收尾计划（2026-04-20）

> 目标：在“仓库级健康已成立”的基础上，把当前项目推进到“核心体验闭环 + 双端设备级可证 + 可交付收束”。
> 适用范围：只处理当前真正剩下的缺口，不重新打开无边界大重构。

当前执行快照（2026-04-20）：

- `K0` 已完成：范围冻结文档已建立
- `K1` 已完成：5 个固定 smoke 已接入 `audit:core-experience`，并经 `health:all` 验证通过
- `L1` 当前阻塞已明确：`npm run build:android:preview -- --non-interactive` 在当前环境要求 Expo 登录或 `EXPO_TOKEN`
- 本地 Android 路径已确认：`npm run prebuild:android`、`npm run doctor:android-local`、`./android/gradlew assembleDebug` 已通过，debug APK 已产出
- 当前收尾主线摘要见 [release_candidate_summary_2026-04-20.md](./release_candidate_summary_2026-04-20.md)

关联真相源：

- [health_checklist.md](../health/health_checklist.md)
- [dual_platform_readiness_2026-04-20.md](../platform/dual_platform_readiness_2026-04-20.md)
- [core_experience_closure_plan_2026-04-20.md](../health/core_experience_closure_plan_2026-04-20.md)
- [release_scope_freeze_2026-04-20.md](./release_scope_freeze_2026-04-20.md)
- [active_feature_map.md](../active_feature_map.md)
- [legacy_whitelist.md](../legacy/legacy_whitelist.md)

---

## 1. 当前剩余缺口，只剩两类

### A. 双端设备级证据还没补齐

当前双端导出通过，但还没有：

- Android preview 安装包产物证据
- Android 真机安装与完整交互验收
- iOS 真机回归，验证 modal 合同收口后无退化

### B. 交付面还没收束

当前仓库仍然是一个大规模脏工作树。即使主干逻辑已经健康，也还没有进入“可冻结 / 可交付 / 可发版”的收口状态。

---

## 2. 最终完成态

本计划完成后，正式目标应同时满足：

1. 仓库级健康继续保持全绿
2. 核心体验三条高频主链路有固定 smoke
3. Android / iOS 真机验收有书面结果和日期
4. Android 至少产出一版可安装包，并完成一次真机安装证据
5. 工作树已经进入可收束区间，不再是“长期巨量脏改动”

---

## 3. Phase K0 — 范围冻结

### 目标

先冻结这轮真正的交付边界，防止后续验证建立在漂移目标上。

### 具体工作

1. 明确本轮四条主线：
   - DayRecord / Diary / Thought 输入闭环
   - Live Preview 块级编辑闭环
   - `@新建实体 -> 未分类 -> 沉淀 -> 回收站 -> restore`
   - 双端可证链
2. 划定允许继续改动的文件边界
3. 明确排除出当前收尾范围的事项
4. 写成正式文档，后续所有阶段都以此为准

### 退出条件

- 已形成正式范围冻结文档
- 后续每一处改动都能回答“为什么属于当前主线”

### 完成度权重

- **10%**

---

## 4. Phase K1 — 核心体验 smoke 固定化

### 目标

把“现在主要靠文档和开发记忆回归”的三条主链路，固定为仓库门禁。

### 范围

- DayRecord 提交闭环
- Live Preview 编辑一致性
- 未分类实体生命周期

### 具体工作

1. 新增或补齐以下 smoke：
   - `check_day_record_submit`
   - `check_day_record_empty_close`
   - `check_live_preview_edit`
   - `check_uncategorized_item_lifecycle`
   - `check_uncategorized_restore`
2. 接入 `package.json`
3. 接入 `health:all`
4. 更新 `docs/health/health_checklist.md`
5. 回写对应 `mod-*` / `eng-*` skill

### 退出条件

- 三条主链路不再靠肉眼回归
- `health:all` 能直接拦住主链路退化

### 完成度权重

- **20%**

---

## 5. Phase L1 — Android 真实安装闭环

### 目标

把 Android 从“能导出”推进到“有真实可安装证据”。

### 具体工作

1. 跑 `preview` Android build，产出真实安装包
   或先以本地 debug APK 完成安装证据
2. 记录构建日期、profile、包类型
3. 在文档中固定 Android 安装结果
4. 如果安装失败，明确失败点：
   - 构建配置
   - 原生权限
   - 运行时 crash
   - 资源 / 包体问题

### 退出条件

- 至少有一版 Android preview 包成功构建
- 安装包不是“理论可用”，而是有产物证据与真机安装证据

### 风险说明

- 这一阶段可能需要网络 / EAS 权限
- 若环境不允许联网构建，必须把阻塞点记录成正式缺口，而不是模糊处理

### 完成度权重

- **20%**

---

## 6. Phase M1 — 双端最小真机烟测

### 目标

先验证双端主链路“能跑通”，而不是一上来做整包 QA。

### Android 最小烟测

- 三大 Tab 可进入
- DayRecord / Diary / BioDetail 键盘工具栏可用
- 图片选择 / 权限弹窗不死

### iOS 最小烟测

- modal 收口后详情页打开 / 关闭正常
- 编辑器块级编辑与工具栏语义不退化

### 退出条件

- 双端都有一轮最小设备级可用证据

### 完成度权重

- **10%**

---

## 7. Phase M2 — 双端完整真机验收

### 目标

把双端“仓库级健康”推进到“设备级可证”。

### Android 必验项

- 首页 / 想法 / 规划三大 Tab 可进入
- DayRecord / Diary / BioDetail 键盘工具栏完整
- 图片选择、语音识别、权限弹窗无死路
- 详情页 modal 关闭 / 返回 / 状态栏 / 安全区无错位

### iOS 必验项

- modal 合同收口后，详情页打开语义不退化
- 搜索、分类选择、规划详情、专注运行页关闭行为正常
- 编辑器焦点、块级编辑、工具栏无额外跳变
- Apple-only 入口仍然只在 iOS 出现且行为正常

### 共同验收项

- 同一条核心链路在双端都能保存、回读、再次编辑
- 不存在“入口可见但平台上不可用”的伪功能

### 文档输出

- 新建双端验收结果文档
- 记录日期、设备型号、发现的问题和最终结论
- 执行入口统一使用 [device_smoke_checklist_2026-04-21.md](../device-smoke/device_smoke_checklist_2026-04-21.md)

### 退出条件

- 双端设备级 checklist 全部勾完
- 结果不再是“应该可以”，而是有明确实测记录

### 完成度权重

- **20%**

---

## 8. Phase N — 交付面收束

### 目标

把当前“长期脏工作树”推进到一个可冻结、可交付的状态。

### 具体工作

1. 区分：
   - 活跃代码改动
   - 文档 / skill 回写
   - legacy 清理
   - 暂不进入当前 release 的实验性改动
2. 清理与当前主目标无关的残余噪音
3. 保证本轮真正交付面可以被单独审查
4. 产出一份 release-candidate 级别的变更总结

### 退出条件

- 当前主线改动范围可描述、可审查、可冻结
- 不再依赖“整个仓库都在变”这种模糊状态继续推进

### 完成度权重

- **20%**

---

## 7. 推荐执行顺序

严格按这个顺序，不倒置：

1. **Phase K0 — 范围冻结**
2. **Phase K1 — 核心体验 smoke 固定化**
3. **Phase L1 — Android 真实安装闭环**
4. **Phase M1 — 双端最小真机烟测**
5. **Phase M2 — 双端完整真机验收**
6. **Phase N — 交付面收束**

原因很直接：

- 没有 K0，后续验证会建立在漂移目标上
- 没有 K1，真机测完也会反复退化
- 没有 L1，Android 仍停留在“导出通过”的仓库级状态
- 没有 M1 / M2，就不能声称双端完美可用
- 没有 N，最终仍然不是一个可交付状态

---

## 9. 完成度计算口径

从现在开始，剩余总完成度按下面口径计算：

- Phase K0：10%
- Phase K1：20%
- Phase L1：20%
- Phase M1：10%
- Phase M2：20%
- Phase N：20%

也就是说，当前项目如果只看“仓库级健康”，已经完成；
但如果看“整体收尾目标”，则还差这 100% 的最后收尾工作。

---

## 10. 当前最重要的纪律

接下来禁止再犯这三种错误：

1. 继续无边界重构
2. 继续拿局部 UI 微调代替主链路闭环
3. 没有真实设备证据就宣称双端完成

下一阶段只做一句话：

> **把剩余目标从“已经大体没问题”推进到“有证据、可冻结、可交付”。**
