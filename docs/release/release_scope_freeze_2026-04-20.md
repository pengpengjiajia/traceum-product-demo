# Traceum — 范围冻结文档（2026-04-20）

> 用途：给当前最后收尾阶段设定**明确交付边界**。  
> 原则：从本文件开始，后续执行只允许围绕这里定义的主线推进；其余改动一律视为后置项，除非它直接阻塞当前主线。

关联真相源：

- [final_closure_plan_2026-04-20.md](./final_closure_plan_2026-04-20.md)
- [health_checklist.md](../health/health_checklist.md)
- [dual_platform_readiness_2026-04-20.md](../platform/dual_platform_readiness_2026-04-20.md)
- [active_feature_map.md](../active_feature_map.md)
- [legacy_whitelist.md](../legacy/legacy_whitelist.md)

---

## 1. 本轮唯一主目标

本轮不是继续做大范围健康化，也不是继续清全仓视觉债。

本轮唯一主目标是：

> **把当前仓库从“仓库级健康已成立”推进到“核心体验可自动回归 + Android 有真实安装证据 + 双端设备级可证 + 交付面可冻结”。**

---

## 2. 本轮必须进入交付面的四条主线

### 主线 A — DayRecord / Diary / Thought 输入闭环

必须保证：

- 空内容不落库
- 非空内容提交后可回读
- 日记和想法语义不串
- 提交 / 关闭 / 刷新合同一致

### 主线 B — Live Preview 块级编辑闭环

必须保证：

- 默认渲染
- 仅当前块暴露源码
- 编辑前后字号 / 行高 / 间距不机械跳变
- BioDetail / DiaryDetail / DayRecord 三处工具栏合同一致

### 主线 C — `@新建实体 -> 未分类 -> 沉淀 -> 回收站 -> restore`

必须保证：

- 新建实体进入未分类真相源
- 到期进入回收站
- restore 后字段和入口语义一致
- 这条链路可被 smoke 覆盖

### 主线 D — 双端可证链

必须保证：

- Android 有真实 preview 安装产物
- 双端真机验收有书面证据
- modal / 工具栏 / 权限 / 返回关闭链路在设备级有结果

---

## 3. 纳入当前范围的文件边界

下面这些文件族允许继续进入本轮收尾改动：

### 3.1 核心体验主线文件

- `src/features/Schedule/components/DayRecordCard.js`
- `src/features/Schedule/components/TidalFlowSection.js`
- `src/features/Schedule/screens/ScheduleScreen.js`
- `src/features/Schedule/screens/DiaryEditorScreen.js`
- `src/engines/thought-template/*`
- `src/features/Thought/screens/BioDetailScreen.js`
- `src/features/Thought/screens/ThoughtsScreen.js`
- `src/features/Thought/routes.js`

### 3.2 生命周期与设置文件

- `src/shared/database/thoughts.js`
- `src/shared/database/items.js`
- `src/shared/database/categories.js`
- `src/shared/database/recycleBin.js`
- `src/features/Profile/hooks/useProfileSettings.js`
- `src/features/Profile/screens/ProfileScreen.js`
- `src/features/Profile/screens/RecycleBinScreen.js`

### 3.3 双端合同与构建文件

- `src/shared/platform/*`
- `src/shared/services/platformDialogs.js`
- `package.json`
- `eas.json`
- `app.json`（仅当 Android / iOS 构建或权限直接需要）
- `scripts/check_*`

### 3.4 文档与 skill 回写

- `docs/README.md`
- `docs/health/health_checklist.md`
- `docs/platform/dual_platform_readiness_2026-04-20.md`
- `docs/release/final_closure_plan_2026-04-20.md`
- 本文档
- 与上述主线直接相关的 `sys-* / mod-* / eng-*` skill

---

## 4. 明确排除出当前范围的内容

以下内容**不进入当前收尾交付面**，除非它直接阻塞第 2 节四条主线：

### 4.1 大范围视觉精修

- 首页排版继续打磨
- 局部阴影 / 边框 / 毛玻璃微调
- 与 DayRecord / BioDetail / DiaryDetail 无关的视觉 polish

### 4.2 无边界结构重构

- 继续拆大文件
- 更大范围 TS 化
- 数据层继续做非主线相关目录重组
- 白板 / 规划 / 仓库域的额外结构清洁

### 4.3 非主线 legacy 清理

- 不直接影响四条主线的旧兼容层
- 不直接影响当前 build / 真机验收的旧资源清理

### 4.4 非主线功能扩展

- 新增产品功能
- 拓展 Apple-only 能力到 Android 的等价实现
- 新的页面级主题 / 壁纸 / 外观能力

---

## 5. 允许越界的唯一条件

如果必须改动第 3 节之外的文件，只有同时满足下面两条才允许：

1. 这个文件直接阻塞第 2 节四条主线之一
2. 提交时必须把越界原因写进文档或最终说明

否则一律不动。

---

## 6. 当前工作树如何解释

当前仓库仍是大规模脏工作树，但**脏工作树不等于当前交付边界**。

从本文件生效起：

- 工作树里存在，不代表本轮必须继续推进
- 只有第 2 节定义的主线，才是当前收尾的正式目标
- 其他历史改动视为背景噪音，除非它阻塞当前目标

---

## 7. 本轮验证顺序

冻结范围后，后续只按这个顺序推进：

1. 核心体验 smoke 固定化
2. Android preview 产物化
3. 双端最小真机烟测
4. 双端完整真机验收
5. 交付面收束

---

## 8. 范围冻结后的成功标准

K0 完成后，必须出现下面这些结果：

- 任何后续改动都能回答“为什么属于当前主线”
- 不再继续扩散到全仓无边界修改
- 真机验收和 build 结果对应的是稳定边界，而不是移动目标
- 最终交付总结可以围绕明确主线来写，而不是面对一整个模糊工作树

---

## 9. 当前正式口径

从 2026-04-20 起，当前仓库的最后收尾阶段正式口径是：

- **仓库级健康已经成立**
- **当前正在做的不是继续大重构，而是最后四条主线的闭环**
- **超出本文件范围的事项默认后置**
