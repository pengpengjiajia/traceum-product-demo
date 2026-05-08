# Traceum — iOS First Release Master Plan

> 最后更新：2026-04-21
> 用途：把当前主目标正式切换为 **iOS 先完整开发、先封版、先上架**，并把 Android 降级为“不阻塞 iOS 的平台对齐工程”。

关联真相源：

- [repo_truth_map.md](../repo_truth_map.md)
- [active_feature_map.md](../active_feature_map.md)
- [platform_layering_plan_2026-04-21.md](../platform/platform_layering_plan_2026-04-21.md)
- [platform_change_control_standard_2026-04-21.md](../platform/platform_change_control_standard_2026-04-21.md)
- [ios_master_surface_contract.md](./ios_master_surface_contract.md)
- [whiteboard_dual_platform_contract.md](../contracts/whiteboard_dual_platform_contract.md)

---

## 1. 当前唯一主目标

从本文件生效起，当前唯一主目标改为：

> **把 iOS 端做成可稳定使用、可提交 TestFlight、可进入 App Store 审核的首个正式版本。**

这意味着：

- 不再以“双端同时完整”为当前目标
- 不再让 Android 问题主导产品决策
- 不再为了追求双端同步而拖延 iOS 封版

---

## 2. 当前正式口径

后续所有开发任务都必须先按下面口径判断优先级：

### 2.1 可以说

- iOS 是当前唯一产品母版
- shared 层是唯一业务真相
- Android 当前是平台对齐工程，不是产品定义工程
- 只要不阻塞 iOS 上架，Android 事项默认降级

### 2.2 不可以说

- “先把所有 iOS 代码都冻结”
- “Android 以后照着抄 iOS 代码”
- “为了 Android 一起可用，先改共享页面结构”
- “先把双端都做完，再谈上架”

真正冻结的是：

- iOS 的产品结果
- shared 的业务真相
- 发布窗口内的范围边界

不冻结的是：

- 平台适配层内部实现
- 为 Android 对齐而必须继续演化的 `.android.js` / adapter / bridge

---

## 3. 四条发布铁律

### 铁律 1：iOS 是母版，shared 是真相

后续任何视觉、交互、入口、层级、文案判断，先以 iOS 母版为准。

但产品真相不能放在 iOS 专属实现里，必须继续放在：

- `src/shared/database/*`
- `src/shared/theme/*`
- `src/features/*` 的共享产品编排
- `src/engines/*` 的共享业务规则与几何真相

### 铁律 2：Android 不得反向影响 iOS 封版

Android 问题只有在满足下面任一条件时，才允许阻塞 iOS 主线：

1. 它暴露的是 shared 真相层错误
2. 它说明 iOS 当前母版本身定义不清
3. 它涉及 App Store 合规、隐私或数据安全风险

否则一律视为 Android 平台实现问题，只允许收在平台层。

### 铁律 3：发布窗口禁止无边界扩张

只要某项工作不能直接服务于下列目标之一，就默认后置：

- iOS 可用性
- iOS 稳定性
- iOS UI 母版统一
- iOS 上架合规
- iOS 发布证据

### 铁律 4：先封版，再扩张

在 iOS 1.0 封版前，默认禁止：

- 新增大型产品功能
- 为 Android 做页面级体验重写
- 大范围工程洁癖式重构
- 为“以后可能要用”提前加抽象层

---

## 4. 冻结边界

### 4.1 必须冻结的东西

这些东西是后续 Android 对齐时不能擅自改写的：

- 主导航结构与路由语义
- 仓库 / 当下 / 想法 三大域的入口语义
- 想法、实体、卡片堆、白板、规划的产品定义
- 删除 / 恢复 / 沉淀 / 回收站 语义
- 共享 UI token：字号、字重、圆角、阴影、间距、颜色
- 白板几何规则、编辑器语法能力、图谱数据语义
- iOS 母版下的关键页面层级与组件合同

### 4.2 允许继续演化的东西

这些东西后续仍然允许继续为 Android 对齐而变化，但只能在平台层内变化：

- `useCanvasGesture`
- `GlassAddButton` / `FloatingGlassPill` / `GlassEditBar` / `GlassCard`
- `KeyboardMarkdownAccessory`
- `platformCapabilities.js`
- `platformDialogs.js`
- `appleSync.js` 及 Apple-only 原生桥

---

## 5. 1.0 范围定义

### 5.1 1.0 必须完整的产品域

#### A. Warehouse

- 分类胶囊浏览
- 实体卡片浏览
- 实体创建 / 编辑 / 保存
- 卡片堆详情
- 搜索
- 未分类生命周期

#### B. Schedule

- 当下首页
- 周日期条
- 当下记录 / DayRecord
- 日记编辑主链路
- 规划详情协作链路

#### C. Thoughts

- 想法首页
- 分类胶囊
- 想法详情编辑
- Markdown 块级预览与编辑
- `@` 提及与 `@新建实体`
- 卡片堆

#### D. Whiteboard

- thought / warehouse / panorama 三类白板入口
- 基础浏览、拖动、定位、缩放、新增链路
- 关键头部与卡片壳层合同

#### E. Profile / 设置

- 导出 / 恢复
- 回收站
- 回望
- 沉淀周期设置
- 深色模式入口暂隐藏
- Apple 同步入口（如果保留上架）

### 5.2 当前默认不纳入 1.0 主线的事项

- Android 完整体验对齐
- Android 视觉 polish
- Apple-only 能力在 Android 上的等价实现
- 非阻断性的大范围历史债清理
- 非当前主线的新功能扩张

---

## 6. Phase 划分

## Phase I0 — 范围与母版冻结

目标：

- 决定 iOS 1.0 到底包含什么
- 决定哪些页面是母版页
- 决定哪些 Android 事项降级

退出条件：

- 本文件完成
- [ios_release_gate_checklist.md](./ios_release_gate_checklist.md) 完成首版
- 所有新任务都能判断是否属于 iOS 上架主线

## Phase I1 — iOS 母版统一

目标：

- 把 iOS 关键页面做成统一母版

必须覆盖：

- 首页三大域
- 详情页
- 白板
- 编辑器
- 顶部浮层 / 底部浮层 / 毛玻璃 / 胶囊 / 卡片

退出条件：

- 关键页面有稳定截图基线
- [ios_master_surface_contract.md](./ios_master_surface_contract.md) 成为共享母版合同
- 关键组件合同不再漂移
- 未明确细节全部回落到系统规范

## Phase I2 — iOS 功能闭环

目标：

- 把所有 1.0 主链路真正打通

必须覆盖：

- 保存 / 回读
- 空内容关闭
- `@新建实体 -> 未分类 -> 沉淀 -> 回收站 -> restore`
- 白板新增 / 打开 / 定位 / 拖拽 / 缩放
- 编辑器默认渲染 / 当前块编辑

退出条件：

- 关键 smoke 全部通过
- 主链路不存在语义断裂

## Phase I3 — iOS 稳定性收口

目标：

- 把“能跑”推进到“能稳定长期使用”

必须覆盖：

- 崩溃点清理
- async 错误处理
- 白屏保护
- 数据委托保存核对
- 页面返回 / 关闭 / modal 协作一致

退出条件：

- 发布阻断级 bug 清零
- 核心页面无高概率崩溃

## Phase I4 — 上架准备

目标：

- 补齐 App Store 提审所需材料与配置

必须覆盖：

- App 名称、描述、关键词
- 图标、启动图、截图
- 权限说明
- 隐私声明
- 版本号 / build number
- 审核说明与测试账号

退出条件：

- 提审材料齐全
- 包可提交 TestFlight / App Store Connect

## Phase I5 — RC 与提审

目标：

- 产出 iOS Release Candidate 并完成提审闭环

必须覆盖：

- 真机 smoke
- RC 缺陷分级
- 最终候选包
- 提审与反馈修复

退出条件：

- 至少一版 RC 完成
- 审核阻断项收口

---

## 7. Android 在当前窗口的降级策略

Android 当前不是主目标，但也不是放弃维护。

后续 Android 只允许做以下三类工作：

1. **隔离型工作**
   - 把平台差异收回 adapter / hook / `.ios/.android`
   - 防止 Android 问题继续污染 iOS 主线

2. **不阻塞型验证**
   - 保持基础 `export`、基础 build、基础安装路径不坏
   - 保持平台层有继续收口的可能

3. **共享真相层补错**
   - 如果 Android 暴露的是 shared 层真实错误，允许修 shared

以下 Android 工作在 iOS 上架前默认后置：

- Android 视觉细修
- Android 平台专属扩展能力
- Android 达到与 iOS 一样的完整 QA 覆盖

---

## 8. 每次开发都必须问的 6 个问题

后续任何任务开始前，必须先回答：

1. 这件事是否直接服务于 iOS 上架？
2. 它属于母版统一、功能闭环、稳定性、还是提审材料？
3. 它改的是 shared 真相层，还是平台实现层？
4. 它会不会因为修 Android 而影响 iOS 母版？
5. 如果不做它，会不会阻塞 iOS 发布？
6. 它是否应该被后置到 iOS 上架之后？

只要第 1 题和第 5 题都答“否”，原则上就不应该进入当前主线。

---

## 9. 发布窗口内的禁止事项

- 禁止为了 Android 修共享页面编排
- 禁止因为 Android 差异改写 iOS 母版交互
- 禁止在共享页面新增业务性 `Platform.OS`
- 禁止新增第二套产品入口或第二条动作链
- 禁止“顺手”继续清无关技术债
- 禁止边做边扩功能范围
- 禁止在没有文档门禁的情况下声称“已可上架”

---

## 10. 当前成功标准

当下面这些条件同时成立时，才能说 iOS first 目标真正成立：

- iOS 1.0 范围明确，且没有继续漂移
- iOS 母版页面视觉与交互统一
- iOS 主链路 smoke 全通过
- iOS 发布阻断级 bug 清零
- iOS 提审材料齐全
- shared 真相层已冻结
- Android 已被降级为不阻塞主线的平台对齐工程

---

## 11. 当前正式执行口径

从 2026-04-21 起，Traceum 的当前执行口径正式改为：

> **iOS 先完整开发、先封版、先上架；Android 以后通过平台层对齐 iOS，而不是继续反向主导产品开发。**
