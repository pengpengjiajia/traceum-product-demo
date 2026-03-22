---
trigger: always_on
glob:
description: 修改代码前必须先读相关 Skill
---

# 铁律：先读 Skill，再动代码

**任何代码修改之前，必须执行以下流程：**

1. **识别涉及模块** — 判断本次修改涉及哪些 `mod-*`、`eng-*` 或 `sys-*` skill
2. **读取 SKILL.md** — 用 `view_file` 读取对应 skill 的 `SKILL.md`
3. **加载资源文件** — 如果 SKILL.md 的关键词路由表命中，继续读取 `resources/*.md`
4. **查看交叉引用** — 如果 SKILL.md 有 `## 交叉引用`，判断是否需要加载引用的 skill
5. **对齐约束后再写代码** — 确保修改符合 skill 中的铁律和参数规范

## 触发关键词 → Skill 映射

### 系统层（sys-*）
| 关键词 | 必读 Skill |
|--------|-----------|
| UI / 样式 / 颜色 / 阴影 / 动画 | `sys-ui-design` |
| 手势 / 拖拽 / 滑动 / 捏合 | `sys-gesture-principles` |
| 命名 / 数据模型 / 表结构 | `sys-naming-and-data` |
| 测试 / 验证 / 构建 | `sys-testing` |

### 引擎层（eng-*）
| 关键词 | 必读 Skill |
|--------|-----------|
| 图谱 / 链接 / 双链 / backlink / @提及同步 | `eng-relationship-graph` |
| 白板卡片组件 / 拖拽 hook / 端口连线 | `eng-whiteboard` |
| Markdown 编辑器 / @补全 / 工具栏 / 编辑器状态机 | `eng-thought-template` |

### 模块层（mod-*）
| 关键词 | 必读 Skill |
|--------|-----------|
| 规划首页 / 弹窗编排 / 视图路由 / ScheduleScreen | `mod-schedule-homepage` |
| 潮汐流 / 行动列表 / 意识指针 / 当下页 | `mod-tidal-flow` |
| 日历 / 日视图 / 周视图 / 月视图 | `mod-calendar-views` |
| 白板 / 画布 / 分组框 | `mod-whiteboard` |
| 目标 / 阶段 / 项目 / 规划全景 | `mod-goal-system` |
| 想法编辑 / 沉思 / BioDetail | `mod-thought-editor` |
| 博物馆 / 实体 / 仓库 | `mod-warehouse` |
| 计时器 / 专注 | `mod-focus-timer` |
| 行动详情 / ActionDetail 弹窗 | `mod-action-detail` |
| 时间河流 / TimeRiver | `mod-time-river` |

## 核心 Skill 引用（自动加载）

以下 **sys-*** skill 的完整内容会随本规则自动注入，确保关键约束不被遗忘：

@.agents/skills/sys-ui-design/SKILL.md
@.agents/skills/sys-dev-principles/SKILL.md

## 不读 Skill 直接改代码 = 违规

> 过去的失败案例：不读 `sys-ui-design/resources/layout.md` 就改阴影参数 → 用了错误的 shadowColor；不读 `mod-tidal-flow` 就改指针 → 指针方向放反。
