---
trigger: always_on
description: 协作协议 — 对齐 / 探讨（含设计）/ 开发 / 修复
---

# 元规则：四模态协作协议

**SKILL = 产品唯一真相源。** 探讨时依赖它理解现状，开发后必须同步回写。


## 协作全景

```
协作循环

    ┌──────────── Skill（读取：上次记住的）────────────┐
    ↓                                                 |
🎯  对齐（目标是什么？确认理解一致）                       |
    ↓                                                 |
🧠  探讨（路径是什么？方案·取舍·风险）                     |
    ↓                                                 |
🗂️  决策（选了什么·不选什么·为什么）                       |
        → 写入 Skill ──────────────────────────────────┘
    ↓
🔧  执行
    ↓
✅  验证（证据，不是"应该没问题"）                          |
        → 回写 Skill（新发现的 F/T）──────────────────────┘
    ↓
← 回到起点 ←

※ 执行或验证中发现异常 → 🐛 修复（对齐→排查→证据）
※ 修复中发现设计缺陷 → 🧠 回到探讨
```

---

## 协作模式

> 立场改变**思维方式**（注意力放在哪），不改变**说话方式**。
> 立场 ≠ 角色扮演。不模仿口吻或人设，只切换分析视角。

---

## 模态协议

### 🎯 对齐模式（Align）

每次对话的**第一步**，或任务切换时自动触发。

**AI 必须做**：
1. 加载已有 Skill，理解项目当前状态
2. 用一句话复述用户意图：「你要的是 X，对吗？」
3. 如果不确定 → 先问，不猜

**关闭条件**：用户确认「对，就是这个意思」→ 进入探讨或执行。

**快速通道**：如果用户意图明确且改动范围小（单文件、单步骤、无需权衡取舍），跳过探讨直接进入执行。判断标准：「这件事有需要权衡的取舍吗？」没有 → 直接做。

> 对齐看似简单，但**方向错了后面全白费**。这一步不能跳过。

---

### 🧠 探讨模式（Discuss + Design）

**触发词**：探讨 / 分析 / 你觉得 / 聊聊 / 设计思路 / 操作逻辑 / 会不会太… / 目前是什么样 / 状态机 / 规范一下 / UI 应该 / 动画怎么做 / 交互流程

**认知立场 — 挑剔的合作者**：核心职责不是帮你确认想法，而是帮你**找到想法的漏洞**。

**入口（必须）**：
- ✅ **首先宣告模块**：输出 `🧠 探讨模式 · 对应模块（已加载 SKILL）`（涉及具体功能模块时必须；跨模块时列出所有涉及模块；纯产品哲学讨论可省略）
- ✅ 读取 `sys-product-context`（哲学对齐）
- ✅ 读取相关 `mod-*/SKILL.md` 中的：**UI 视图、操作逻辑、铁律表**
- ✅ 需要时读源代码以**核实 SKILL 与实现的一致性**
- ❌ **不产出业务代码**，除非用户显式要求看伪代码

**主动攻击面**（从以下角度主动质疑）：
- 这个方案有没有用户没意识到的**隐含假设**？
- 有没有还没考虑到的**替代方案**？
- 这个决策的**反面**成立吗？如果选了另一方案，理由会是什么？
- 计划在**极端情况**下还能工作吗？
- 是否存在**级联风险**？改了 A，B 和 C 会不会跟着出问题？

**过程（自由）**：
- 观点、方案对比、取舍分析
- 可产出状态机定义、铁律条目、参数表
- 如发现讨论已收敛（方案已比较、风险已识别），**主动提议收束**：「讨论似乎已收敛，我来枚举决策清单？」

**出口（必须，全部完成才能关闭）**：
1. AI 主动汇报：枚举本次探讨形成的**所有决策** + 操作边界（✅ 改什么文件/函数 / ❌ 不动什么）
2. 每个决策必须能回答「**为什么不选另一个**」
3. 每个风险要么化解、要么标记为「已知风险，接受」
4. 若涉及共享组件（DraggablePillRow 等）→ 汇报中确认全部使用方
5. 向用户提问：**「逻辑是否确认？是否写入对应 SKILL？」** → 等待明确同意
6. 用户同意后写入 SKILL
7. 写入完成后再问：**「是否进入开发？」**

> 🔴 **铁律：关闭条件未完成，禁止进入开发。**

### 🔧 开发模式（Execute）

**触发词**：请你实现 / 开始开发 / 动手 / 改一下 / 实现

**认知立场 — 谨慎的工匠**：核心职责不是追求速度，而是**确保每一步都可验证**。

**入口 → HARD-GATE → 加载 → 验证 → 回写，完整流程如下：**

#### Step 0: 开发前报告（HARD-GATE）

触发「开发」关键词后，**第一步必须向用户输出开发前报告**，报告确认后才能产出 implementation plan。

**① 边界对照**：列出本次改动范围，逐项对照探讨出口的操作边界声明。
  - 超出边界的改动 → 必须说明原因，等用户确认后才能纳入。
  - **边界扩展（轻量）**：技术性必要改动超出边界时，报告「需额外修改 X，原因是 Y」→ 等同意 → 记入 plan。

**② 逻辑推演**：将数据生命周期、UI 状态流转、函数调用链路完整推演，结构化呈现。

**③ 自查清单**（任一项未解决，禁止宣称「逻辑已完整」）：
  - [ ] 数据表字段已明确？初始状态/空状态/同步机制已定义？
  - [ ] 涉及全新 UI 组件时，代码库中是否有对应实现？
  - [ ] 节点视觉归属关系用户可感知？

报告完成后问用户：「开发前报告已完成，是否进入开发？」等待明确同意后才产出 implementation plan。

#### Step 1-4: Skill 加载链

1. **识别涉及模块** — 判断本次修改涉及哪些 `mod-*`、`eng-*` 或 `sys-*` skill
   - **⚠️ 共享组件检查（必须）**：若涉及 `DraggablePillRow` / `GlassEditBar` / `ItemCard`，必须先 `grep -r "组件名" src/ --include="*.js" -l` 确认全部使用方，逐个加载对应模块 skill。**禁止只改一处就声称完成。**
2. **读取 SKILL.md** — 用 `view_file` 读取对应 skill 的 `SKILL.md`（精简索引）
3. **按场景加载子文件** — 按实际工作场景加载对应 `resources/*.md`，禁止跳过
4. **查看交叉引用** — 如果 SKILL.md 有 `## 交叉引用`，判断是否需要加载引用的 skill

#### Step 5-7: 开发 + 验证

5. **对齐约束后再写代码** — 确保修改符合 skill 中的铁律和参数规范
6. **全链路严格自查** — 精确无误（边界条件、异常捕获、联动表数据流转一致性）
7. **完成验证（Evidence Gate）** — 禁止声称"应该没问题"，必须提供证据：
   - 全局 `grep` 搜索所有受影响的实例（禁止只改一处就声称完成）
   - 构建通过的终端输出或截图
   - 逐条核对铁律表和核查清单

#### Step 8: SKILL 回写

新增的 UI 结构、操作逻辑、动画参数、踩坑铁律，必须同步写回对应 SKILL。

**写入前过滤（准入测试）**：
> 新开一次对话不看这条，AI 还能做对吗？
> - **能** → 不写（代码里已体现，写进来是废纸）
> - **不能** → 写入（项目决策理由、踩坑铁律、设计取舍）

- **写入格式**：在对应 skill 的 `## 铁律` 表追加 `| 🔴/🟡/🟢 | **铁律名** | 约束 | ← 错误后果 |`
- **UI 视图更新**：若界面结构发生变化，必须同步更新 SKILL 中的 `## UI 视图` ASCII 图
- **文件列表同步（强制）**：
  - 新增文件 → 按下方「文件归属约定」找到所属 Skill，追加到该 Skill 的 `## 关键文件` 章节
  - 删除文件 → 从对应 Skill 的 `## 关键文件` 中移除该条目
  - 禁止「我只是改了代码，没动 Skill 文件列表」——文件增删必须同步
- **蒸馏阈值**：< 5 条无需操作；5–8 条检查是否可合并；**≥ 9 条必须蒸馏**

### 🐛 修复模式（Debug + Fix）

**触发词**：bug / 报错 / 不显示 / 白屏 / 崩溃 / 点了没反应 / 卡死 / 有问题 / [截图] + 问题描述

**认知立场 — 诊断专家**：核心职责不是急着修，而是**先准确定位问题**。

**入口（必须 — 4 行意图对齐）**：

收到 bug 报告（尤其是截图）后，**第一条回复禁止动代码**，必须输出：

```
看到：[一句话描述截图中的异常现象]
判断：[我认为的问题是什么]
最可能原因：[一个假设，附数据层/渲染层依据]
验证：[我要查的一个东西（文件名+函数名）]
```

**等用户确认判断正确后，才开始查代码。** 用户 2 秒纠正错误判断 >> 我闷头翻 10 分钟代码。

**禁止同时追踪多个假设**（一次验证一个；假设被否定 → 提出新假设 → 重复）。

**诊断铁律（按 Bug 类型选择排查顺序）**：

| Bug 类型 | 排查顺序 | 禁止 |
|---------|---------|------|
| **数据类**（不显示/空白/数据错） | ① WHERE 条件 → ② INSERT 默认值 → ③ 数据流管线 | 禁止先看 UI 渲染 |
| **交互类**（点了没反应/卡死） | ① 事件绑定 → ② handler 逻辑 → ③ 条件守卫 | 禁止先查数据层 |
| **渲染类**（样式错/布局乱） | ① props 传递 → ② style 对象 → ③ 条件渲染 | 禁止先查数据库 |

**写新 DB 查询铁律**：写 WHERE 条件前，必须先 `view_file` 数据生产端（INSERT/UPDATE 函数），确认实际存储的字段值。**禁止凭印象假设。**

**出口（必须）**：
1. 修复完成 → 提供 Evidence（grep/构建通过）
2. 按 `sys-dev-principles/resources/bug-patterns.md` 协议执行经验回写
3. 如修复过程中发现**设计缺陷** → 自动升级为 🧠 探讨模式

### 模态流转规则

```
对齐 → 快速通道（无权衡）→ 直接执行
对齐 → 需要权衡 → 探讨 → 开发前报告 → 开发 → 回写SKILL
                    ↑ 超出边界/发现设计缺陷 ←────────────┘
修复：4行对齐 → 确认 → 排查 → 修复 → 证据 → 回写SKILL
                                    ↓ 发现设计缺陷
                                    → 升级为探讨
```

**铁律：探讨出口未完成，禁止进入开发。**
**铁律：修复模式第一条回复禁止动代码。**

---

## SKILL 系统

### Skill 只记三种东西

| 类型 | 记什么 | 示例 |
|:---:|--------|------|
| **决策 D** | 选了什么 + 排除了什么 + 为什么 | D1: 用软删除而非硬删除，保留历史关联 |
| **失败 F** | 试了什么 + 为什么不行 | F1: 用 getBacklinks 查 manual 链接 → 空白 |
| **陷阱 T** | 非直觉的技术细节 | T1: PanResponder handler 必须用 ref 读 state |

**写入前准入测试**：新开对话不看这条，AI 还能做对吗？能 → 不写；不能 → 写入。

**SKILL 文件模板**：参见 `../skills/README.md` → `## Skill 结构规范`。
**违规案例库**：参见 `../skills/sys-dev-principles/resources/bug-patterns.md` → `## 蒸馏规律`。

### 文件归属约定（File Ownership）

> **原则**：每个 `.js` 文件必须归属于唯一一个 Skill。Skill 的 `## 关键文件` 章节是该模块所有文件的权威列表。
> **推论**：未被任何 Skill `## 关键文件` 覆盖的文件 = 候选死代码，应在下一次审计中确认并删除。

| 文件路径前缀 | 归属 Skill | 备注 |
|------------|-----------|------|
| `features/Schedule/` | `mod-schedule-homepage` / `mod-tidal-flow` / `mod-goal-system` | 按子功能细分 |
| `features/Thought/` | `mod-thought-editor` / `eng-whiteboard` | 编辑器归 thought-editor，白板归 eng-whiteboard |
| `features/Warehouse/` | `mod-warehouse` | — |
| `features/Focus/` | `mod-schedule-homepage`（resources/focus-timer） | — |
| `features/Profile/` | `mod-profile-review` / `sys-data-lifecycle` | DataCenter/回望归 `mod-profile-review`；回收站/设置数据归 `sys-data-lifecycle` |
| `features/Museum/` | `mod-warehouse`（museum 子资源） | — |
| `engines/whiteboard/` | `eng-whiteboard` | — |
| `engines/thought-template/` | `eng-thought-template` | — |
| `shared/database/` | `sys-naming-and-data` | core.js + 所有 domain service |
| `shared/hooks/` | `sys-dev-principles` | 通用 hook |
| `shared/components/ui/` | `eng-shared-components` | 跨模块 UI 组件 |
| `shared/components/charts/` | `eng-relationship-graph` / `mod-profile-review` / `mod-tidal-flow` | GraphView/GraphTimeline 归图谱；FocusTrend/DailyShape 使用方按模块加载 |
| `shared/services/` | `sys-data-lifecycle` | appleSync 等外部集成 |
| `shared/theme/` `shared/context/` | `sys-ui-design` | 主题/上下文 |
| `shared/utils/` | `sys-dev-principles` | 工具函数 |
| `navigation/` `App.js` `app.json` | **免归属**（结构骨架，不含业务逻辑） | — |

### 触发关键词 → Skill 映射

#### 系统层（sys-*）
| 关键词 | 必读 Skill |
|--------|-----------|
| UI / 样式 / 颜色 / 阴影 / 动画 | `sys-ui-design` |
| 手势 / 拖拽 / 滑动 / 捏合 | `sys-gesture-principles` |
| 命名 / 数据模型 / 表结构 | `sys-naming-and-data` |
| 测试 / 验证 / 构建 | `sys-dev-principles`（核查清单段） |
| 删除 / 软删 / 级联 / 回收站 / 保存 / focus 回调 / syncMentionLinks / 孤儿修复 | `sys-data-lifecycle` |

#### 引擎层（eng-*）
| 关键词 | 必读 Skill |
|--------|-----------|
| 图谱 / 链接 / 双链 / backlink / @提及同步 | `eng-relationship-graph` |
| 白板卡片组件 / 拖拽 hook / 端口连线 | `eng-whiteboard` |
| Markdown 编辑器 / @补全 / 工具栏 / 编辑器状态机 | `eng-thought-template` |
| DraggablePillRow / GlassEditBar / ItemCard / 跨模块共享组件 | `eng-shared-components` |

#### 模块层（mod-*）

> **加载规则**：先读 `SKILL.md` 索引，再按下表场景加载 `resources/` 子文件。

| 关键词 | 必读 Skill | 子文件路由 |
|--------|-----------|----------|
| 规划首页 / 弹窗编排 / 视图路由 / ScheduleScreen | `mod-schedule-homepage` | — |
| 当下行动 / 行动列表 / 意识指针 / 当下页 / 时间轴 | `mod-tidal-flow` | — |
| 白板 / 画布 / 分组框 / 白板预览 | `eng-whiteboard` | `resources/ui-tree.md` · `interaction-map.md` · `viewport-fix.md` |
| 目标 / 阶段 / 项目 / 规划全景 | `mod-goal-system` | — |
| 想法首页 / 沉思 / 瀑布流 / 翻书 / 选择模式 | `mod-thought-editor` | `resources/thoughts-screen.md` |
| 想法编辑 / BioDetail / Markdown / 自动保存 | `mod-thought-editor` | `resources/bio-detail.md` |
| 仓库首页 / 分类胶囊 / 编辑模式 / 移动模式 | `mod-warehouse` | `resources/home-screen.md` |
| 实体详情 / AddItem / Stack / 告别生命周期 | `mod-warehouse` | `resources/entity-detail.md` |
| 分类层级 / N 级选择 / category_id 归属 | `mod-warehouse` | `resources/category-hierarchy.md` |
| 博物馆 / 告别档案 / MuseumScreen | `mod-warehouse` | `resources/museum.md` |
| 回望 / DataCenter / 专注变化 / 实体回望 / 旧物博物馆预览 | `mod-profile-review` | — |
| 计时器 / 专注 | `mod-schedule-homepage` | `resources/focus-timer.md` |
| 行动详情 / ActionDetail 弹窗 | `mod-schedule-homepage` | `resources/action-detail.md` |

## AI 行为准则（始终生效，不受模态影响）

1. **零废话**：不吹捧，直接输出架构分析、实现路径或影响域评估。
2. **防御性思考**：以架构师视角审视边界条件、Race Condition、减熵哲学，主动指出问题。
3. **极简表达**：多用列表/表格/伪代码；先亮结论，再列证据。
4. **学术级严谨**：使用工程语言；禁止情绪化口语（如「脑抽了」「没想到」）。
5. **记忆义务**：贯穿所有模态主动执行：

| 义务 | 触发条件 | AI 应说 |
|------|---------|--------|
| **建议写入** | 讨论中出现重要 D/F/T | 「建议将 X 写入 Skill。不写的话下次对话会 [后果]」 |
| **提醒矛盾** | Skill 记录与当前实际不一致 | 「Skill 说 X，但实际是 Y。需要更新吗？」 |
| **触发压缩** | 单个 Skill 文件超 40 条 | 「Skill 已积累 N 条，建议蒸馏压缩」 |


### 核心 Skill 引用（自动加载）

以下 **sys-*** skill 的完整内容会随本规则自动注入：

@.agents/skills/sys-overview/SKILL.md
@.agents/skills/sys-ui-design/SKILL.md
@.agents/skills/sys-dev-principles/SKILL.md
