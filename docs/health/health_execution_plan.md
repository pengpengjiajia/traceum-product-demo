# 减熵 App — 代码健康执行方案

> 目标：不是“继续优化一下”，而是把当前仓库从**可运行态**推进到**健康完成态**。
> 基线时间：2026-04-18
> 配套标准：[`health_checklist.md`](./health_checklist.md)

---

## 1. 当前基线

截至 2026-04-18 当前健康化计划收口，主干状态如下：

- `npm run lint -- --quiet`：通过
- `npx expo export --platform ios`：通过
- 全量 `npm run lint`：`0` 个 warning，`0` 个 error
- `npm run health:all`：通过
- 四类核心 smoke：`planning-open` / `whiteboard-open` / `warehouse-detail` / `restore-open` 全通过

说明：

- 当前已经达到本轮定义的 **健康完成态**。
- “健康完成态”不等于“没有任何 backlog”，剩余事项转入非阻断优化清单，不再阻塞 UI 与体验优化阶段。

### 当前非阻断 backlog

- 仍可继续做的工作：
  - 继续拆分低风险样式 / 展示类热点文件
  - 扩大 TS 覆盖到更多高风险 hook 与查询返回
  - 优化 UI 视觉层、交互细节、资源体积
- 这些事项不再构成“仓库不健康”的证据，只属于后续迭代收益项。

---

## 2. 健康完成态的最终目标

这个方案的最终完成条件不是“做完几个 phase”，而是必须同时满足下面所有条件：

### 2.1 工程目标

- [x] `npm run lint -- --quiet` 持续通过
- [x] `npx expo export --platform ios` 持续通过
- [x] 全量 `npm run lint` warning 压到 `<= 80`
- [x] 单个热点文件 warning 不超过 `8`

### 2.2 结构目标

- [x] 规划域核心热点文件完成拆分或显著瘦身
- [x] 不再存在重复 barrel export、兼容层套兼容层、未定义 setter 这类结构性错误
- [x] shared/database、shared/components、feature 之间的边界稳定

### 2.3 数据目标

- [x] 导出/恢复完成 round-trip + restore-open 闭环烟测
- [x] 规划投影、白板投影、仓库详情读取合同已有脚本化验证
- [x] 白板投影逻辑和列表真相源保持一致

### 2.4 业务目标

- [x] 规划全景稳定进入并完成 SQLite smoke 验证
- [x] 白板入口与读取链路完成 SQLite smoke 验证
- [x] 导出 / 恢复 / restore-open 完成 SQLite smoke 验证
- [x] 仓库详情读取、日志、习惯聚合、手动笔记查询完成 SQLite smoke 验证

当前执行计划的验收条件已经全部满足，可以宣布本轮“代码达到健康完成态”。

---

## 2.5 下一轮结构目标

在 warning 清零后，下一轮不再以 lint 为主，而是以“削减结构热点 + 收口遗留模型”为主：

1. 把 `700+` 行核心文件继续拆成逻辑层、样式层、子组件层。
2. 继续压缩 `legacyPlanningCompat.js` 的使用范围，避免旧 board_id 兼容链继续扩散。
3. 继续压缩 `legacyPlanningCompat.js` 的可见范围，并在需要支持多规划空间时只扩展 `planning_board_items.board_id` 契约。

---

## 3. 执行原则

### 3.1 顺序原则

健康化必须按下面顺序推进：

1. 先清结构性硬门槛
2. 再清 warning 热点
3. 再做业务域烟测
4. 最后做收尾的类型化和文档同步

禁止反过来：

- 先做 UI 美化
- 先做大规模 TS 改写
- 先做无边界的“顺手重构”

### 3.2 收口原则

每个 phase 都必须有：

- 入口条件
- 工作范围
- 退出条件
- 证据要求

没有退出条件的 phase 视为无效 phase。

### 3.3 TS 原则

TypeScript 不是当前健康化的起点，而是**健康收尾的加固手段**。

结论：

- 不做全仓一把梭的 TS 化
- 只对高风险边界做定向 TS 化
- TS 必须服务于“减少数据歧义和接口歧义”，而不是制造迁移噪音

---

## 4. 热点优先级

按当前**结构热点与高频入口**，优先级如下：

### P0 热点

这些文件优先处理，因为它们仍然承担过多编排责任，且处于高频业务链路：

1. `src/features/Schedule/hooks/useActionDetail.ts`
2. `src/features/Warehouse/components/DraggablePillRow.js`
3. `src/features/Warehouse/screens/HomeScreen.js`
4. `src/features/Warehouse/screens/AddItemScreen.js`
5. `src/features/Thought/screens/BioDetailScreen.styles.js`
6. `src/features/Profile/screens/ProfileScreen.js`

### P1 热点

1. `src/shared/components/ui/CustomCalendarModal.js`
2. `src/features/Profile/components/FocusTrendChart.js`
3. `src/features/Thought/screens/ThoughtsScreen.js`
4. `src/features/Schedule/components/GanttChart.js`
5. `src/shared/components/charts/graphViewHtml.js`
6. `src/features/Schedule/components/TidalTimelinePane.js`

### P2 热点

其余文件进入“按域收口”阶段，不再按 warning 机械清理。

---

## 5. 四阶段执行方案

## Phase 1 — 规划域热点收口

### 目标

把规划域从“可运行”推进到“结构清晰、关键详情链路稳定、主视图不再一层吃完”。

### 范围

- `FocusTimer.js`
- `DaseinView.js`
- `ActionDetailContent.js`
- `useVisionDetail.ts`
- `useActionDetail.ts`（下一轮继续）

### 工作内容

1. 把 setup / running / content / summary 这类纯渲染块下沉
2. 把 stage-thought 聚合、日期窗口等纯辅助逻辑下沉
3. 页面保留编排职责，不再混写大块 JSX
4. 不改变规划层级、打卡、详情回流语义

### 退出条件

- [x] `FocusTimer.js` 降到 `< 400` 行
- [x] `ActionDetailContent.js` 拆成多块可独立理解的 section
- [x] `useVisionDetail.ts` 从混合编排转为 hook + helpers + types
- [ ] `useActionDetail.ts` 进入下一轮继续拆分

### 证据

- `npm run lint -- --quiet`
- `npx tsc --noEmit --pretty false`

---

## Phase 2 — 仓库域与想法域热点收口

### 目标

把“新增实体 / 编辑实体 / 仓库首页编排”这几条高频链路进一步收口。

### 范围

- `HomeScreen.js`
- `AddItemScreen.js`
- `HomeScreen.js`
- `DraggablePillRow.js`（下一轮继续）

### 工作内容

1. 把 AddItem 的 modal orchestration 下沉为独立层
2. 把 HomeScreen 背景层和常量层下沉
3. 保留 screen 只做数据编排和导航拼装
4. 不碰 `insertItem` / 生命周期 / 分类叶子节点合同

### 退出条件

- [x] `AddItemScreen.js` 降到 `< 600` 行
- [x] `HomeScreen.js` 完成背景层与常量层下沉
- [ ] `DraggablePillRow.js` / `BioDetailScreen.styles.js` 进入下一轮
- [ ] 仓库新增 / 编辑 / 模板切换烟测继续补证据

### 证据

- `npm run lint`
- 仓库域、想法域烟测记录

---

## Phase 3 — Shared / Database / Export-Restore 收口

### 目标

把 shared/database 的逻辑热点拆成明确边界，避免“查询、归一化、推导、回填”继续混写。

### 范围

- `shared/database/*`
- `shared/database/graphData.js`
- `shared/database/backup.ts`
- 结构审计与导出恢复门禁

### 工作内容

1. 把 `graphData` 拆成编排层 + pure helpers
2. 保持图谱节点字符串 ID、正反向连线去重铁律不变
3. 保持 backup / round-trip / planning-open 门禁继续可跑
4. 用结构审计和全量 health gate 验证本轮拆分没有反噬

### 退出条件

- [x] `graphData.js` 降到 `< 250` 行
- [x] `npm run audit:structure` 通过
- [x] `health:all` 通过后再关闭本 phase

### 证据

- `npm run audit:structure`
- `npm run health:all`

---

## Phase 4 — 健康完成收尾

### 目标

从“收口态”推进到“健康完成态”。

### 范围

- 剩余 warning 尾项
- 高风险接口的定向 TS 化
- 文档与验收记录同步

### 工作内容

1. 把剩余 warning 压到预算以内
2. 对高风险接口做定向 TS 化：
   - 规划层级数据
   - 白板投影数据
   - 备份/恢复 JSON 合同
3. 更新健康文档与最终基线

### 退出条件

- [x] 全仓 warning `<= 80`
- [x] 单文件 warning `<= 8`
- [x] 规划全景 / 白板 / 导出恢复 / 仓库详情四类烟测全部通过
- [x] 达到 `health_checklist.md` 中“健康完成态”定义

### 证据

- `npm run lint`
- `npm run lint -- --quiet`
- `npx expo export --platform ios`
- 最终健康验收记录

---

## 6. TS 具体策略

只做**定向 TS 化**，不做全仓大迁移。

### 6.1 必做边界

- 规划层级数据类型
- 白板投影数据类型
- 备份/恢复数据结构类型
- shared/database 对外公开合同类型

### 6.2 暂不做

- 低价值 UI 样式文件全量迁移
- 纯展示组件大面积迁移
- 为了“TS 覆盖率”而迁移的文件

### 6.3 判断原则

如果一个文件的主要问题是：

- 数据结构模糊
- 回调参数歧义
- 导出结构易错

就适合 TS。

如果一个文件的主要问题是：

- 未使用状态太多
- UI 分支太脏
- hooks 依赖混乱

就应先做 JS 结构收口，再决定是否 TS 化。

---

## 7. 每阶段固定验证动作

每完成一个 phase，固定执行：

1. `npm run lint -- --quiet`
2. `npm run lint`
3. `npx expo export --platform ios`
4. 烟测以下四类链路：
   - 规划全景
   - 项目/行动详情
   - 白板入口
   - 导出/恢复

如果任一步失败，不允许进入下一 phase。

---

## 8. 当前建议结论

当前项目应按下面顺序继续推进：

1. 先做 Phase 1
2. 再做 Phase 2
3. 然后做 Phase 3
4. 最后做 Phase 4

在 Phase 3 完成前，不建议把主要精力转到 UI 精修。

原因：

- 现在最大的成本还不是视觉，而是结构噪音和数据边界噪音
- 过早做 UI，会把结构债带进视觉层，后面返工更重

---

## 9. 当前状态判定

按本方案的标准，当前仓库状态为：

- 状态：**健康完成态**
- 当前证据：`npm run health:all` 全绿，核心 smoke 四类全绿，lint `0 warning / 0 error`
- 后续重点：进入 UI / 体验优化，以及非阻断的类型边界扩展与低风险热点继续瘦身
