---
name: sys-skill-maintenance
description: 每次修复 Bug 后必须执行的 Skill 写入与经验蒸馏协议 — 保证知识不丢失、不重复踩坑
---

# Skill 维护协议 (Skill Maintenance Protocol)

> **定位**：这是"管理 skill 库"的 skill。每次修复 bug、踩坑、发现新规律，必须按本协议写入对应 skill，并在知识积累到阈值时执行蒸馏。

---

## 第一步：修复完成后立即写入经验

### 触发时机
每当发生以下任何一种情况，**修复完成后当场写入**，不允许"下次再写"：

| 触发事件 | 必须写入 |
|----------|---------|
| Bug 修复（逻辑错误、重复数据、崩溃） | 对应模块 skill |
| 手势/动画问题修复 | `sys-gesture-principles` 或 `eng-*` |
| UI 违规被发现（颜色/图标/阴影/圆角） | `sys-ui-design` |
| 数据库操作错误（重复插入、漏级联） | `mod-warehouse` 或 `sys-naming-and-data` |
| 状态管理/闭包 Bug | `sys-dev-principles` |
| 任何未来可复现的坑 | 最相关的 skill |

### 写入目标 Skill 的路由规则

```
Bug 涉及领域                  → 写入 Skill
─────────────────────────────────────────
UI / 颜色 / 图标 / 阴影       → sys-ui-design
手势 / 滑动 / 拖拽 / 捏合     → sys-gesture-principles
命名 / 数据模型 / DB 表结构   → sys-naming-and-data
编辑器 / @提及 / 工具栏       → eng-thought-template
仓库 / 实体 / items.js        → mod-warehouse
白板 / 画布 / 卡片拖拽        → mod-whiteboard / eng-whiteboard
行动地图 / 规划首页           → mod-schedule-homepage
潮汐流 / 当下页               → mod-tidal-flow
日历视图                      → mod-calendar-views
目标/阶段/项目                → mod-goal-system
图谱 / 双链 / @提及同步      → eng-relationship-graph
通用工程铁律                  → sys-dev-principles
测试/验证                     → sys-testing
```

### 写入格式（铁律表条目）

在对应 skill 的 `## 铁律` 表中追加一行：

```markdown
| 🔴 P0 | **[铁律名称]** | [具体约束/正确做法] | ← [错误表现，引发的 bug] |
```

等级规范：
- `🔴 P0` — 踩了会产生 bug、数据错误、崩溃
- `🟡 P1` — 踩了会产生 UI 不一致、体验下降
- `🟢 P2` — 踩了只是不优雅、有更好写法

### 写入格式（详细说明块）

如果铁律需要代码示例，在铁律表之后追加一个命名说明块：

```markdown
### [铁律名称]的正确写法

```[语言]
// ✅ 正确
[正确代码]

// ❌ 错误反模式
[错误代码] // ← 这样会导致 [具体 bug]
```
```

---

## 第二步：蒸馏阈值检测

每次写入新铁律后，检查该 skill 的铁律数量：

| 铁律总数 | 操作 |
|---------|------|
| < 5 条 | 仅追加，无需蒸馏 |
| 5–8 条 | 检查是否有重复/重叠，合并同类项 |
| ≥ 9 条 | **必须执行蒸馏** → 提炼出更高层的抽象规律，合并细节条目 |

### 蒸馏操作步骤

1. **归类**：将现有铁律按主题分组（如「数据写入」「状态管理」「UI 规范」）
2. **提炼**：从同组铁律中抽出共同的根因，写成 1 条更高层的铁律
3. **保留**：具体的举例和代码示例保留在对应说明块中，不删代码
4. **替换**：将已归纳的细节条目从铁律表中移除，替换为更高层条目
5. **添加「已蒸馏」标注**：在 skill 文件顶部更新最后蒸馏时间

示例（蒸馏前 → 蒸馏后）：

```markdown
# 蒸馏前（3 条细节）
| biography 不能在 updateItem 重复处理 | ...
| autoLogs 不能在 onSave 重复追加      | ...
| mentionedDiaries 插入不能无幂等保护  | ...

# 蒸馏后（1 条抽象规律）
| 🔴 P0 | **写操作幂等性** | 任何数据插入必须保证幂等：insertItem 只做一次迁移，updateItem 只更新字段，增量数据走专用 add* 函数 | ← 重复插入导致数据翻倍 |
```

---

## 第三步：经验快照（每 10 次修复后）

每累积 10 次修复（计数保存在下方 `## 修复计数` 中），创建或更新经验快照文件：

**路径**：`.agents/skills/sys-dev-principles/resources/bug-patterns.md`

快照内容：

```markdown
# Bug 模式图鉴（最近10次修复）

| 序号 | Bug 描述 | 根因分类 | 写入 Skill | 核心铁律 |
|------|----------|----------|-----------|---------|
| 1 | 实体小记1条变4条 | 写操作非幂等 | mod-warehouse | biography只迁移一次 |
| 2 | 模板滑动触发编辑 | 手势冲突 | eng-thought-template | Scroll-Press Guard |
| ... | ... | ... | ... | ... |
```

常见根因分类（供参考）：
- **写操作非幂等** — 同一数据被多次插入
- **手势冲突** — scroll/press/swipe 互相干扰
- **闭包陷阱** — useEffect/callback 捕获了过期的值
- **状态来源不唯一** — 同一数据有多个 source，没有做 dedup
- **副作用在渲染期执行** — 在 render 或 useMemo 里做 DB 操作
- **UI 规范遗漏** — 图标包背景框、圆角用了非标值

---

## 修复计数

<!-- 每次修复后将下面的数字 +1 -->

**累计修复次数**：3

| 序号 | 日期 | Bug 简述 | 写入 Skill |
|------|------|----------|-----------|
| 1 | 2026-03-24 | 模板滑动触发编辑 | `eng-thought-template` + `sys-gesture-principles` |
| 2 | 2026-03-24 | 实体小记1条变4条（biography重复迁移） | `mod-warehouse` |
| 3 | 2026-03-24 | 日历Icon包背景框违规 | `sys-ui-design` |

---

## 核查清单（每次修复完毕打勾）

- [ ] 已在对应 skill 的铁律表追加条目
- [ ] 铁律等级正确（P0/P1/P2）
- [ ] 如需代码示例，已在铁律表后附上正确/错误写法对比
- [ ] 蒸馏阈值检测：该 skill 铁律总数 < 9 条？（≥9 则蒸馏）
- [ ] 修复计数 +1，修复记录已追加到上方表格
- [ ] 如累计 10 次，已更新 `bug-patterns.md` 快照
