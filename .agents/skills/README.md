# Skill 体系总览

> Traceum 的 AI 工程化知识体系。每个 skill 都是独立的知识模块，按需加载。

## 架构

```
sys-*  = 全局铁律（任何修改都可能触发）
eng-*  = 引擎层约束（修改可复用基础设施时触发）
mod-*  = 模块规范（只在修改对应模块时加载）
```

## 健康标准

- Skill 体系的健康定义、引用语法、owner 规则见 `HEALTH.md`
- 只要 `.agents/skills` 有变更，必须运行 `npm run validate:skills`
- `README + 各 SKILL.md` 是路由层真相源，数量、引用、关键文件必须与仓库一致

## 功能开发第一原则

- 先对齐：先确认理解与用户描述一致，再开始开发
- 只做所求：对齐后只开发用户明确要求的那个功能，不扩散影响其他功能
- 未明确处走系统规范：需求未说明的字号、字重、圆角、图标尺寸、阴影层级等，自动回落到 `sys-ui-design`

## 何时触发哪个 Skill

```
问：这次改了什么？
  ├─ 任何代码 → sys-dev-principles（索引 + 核查清单）
  ├─ 涉及 UI/样式 → + sys-ui-design
  ├─ 涉及 Android/iOS/Platform.OS/双端一致性 → + sys-platform-layering
  ├─ 涉及手势/拖拽 → + sys-gesture-principles
  ├─ 涉及数据库/命名 → + sys-naming-and-data
  ├─ 涉及删除/保存/级联 → + sys-data-lifecycle
  ├─ 设计新功能 → + sys-product-context
  ├─ 涉及引擎层 → + 对应 eng-*
  └─ 涉及具体模块 → + 对应 mod-*（精简索引），再按场景加载 resources/ 子文件
```

## ⚠️ 共享组件检查协议（必须执行）

修改以下任意共享组件时，**不能只改一处就声称完成**：

| 组件 | 影响范围 | 必须同时检查 |
|------|---------|-------------|
| `DraggablePillRow` | 仓库首页 + 想法页 | `mod-warehouse` + `mod-thought-editor` |
| `GlassEditBar` | 仓库首页 + 想法页 | `mod-warehouse` + `mod-thought-editor` |
| `ItemCard` | 仓库首页 | `mod-warehouse` |

**检查步骤**：修改前先 `rg -l --glob '*.js' "组件名" src/` 确认影响范围。
详细组件 API 和铁律见 `eng-shared-components/SKILL.md`。

## Skill 结构规范

每个 skill 遵循渐进式披露：

```
skill-name/
├── SKILL.md              ← 精简索引（~50-80 行）
│   ├── frontmatter       ← name, description
│   ├── 铁律速查表         ← 每条一句话
│   └── 核查清单          ← 快速验证
└── resources/            ← 深入内容（按需加载）
    ├── topic-a.md
    └── topic-b.md
```

### Skill 只记三种东西

| 类型 | 记什么 | 示例 |
|:---:|--------|------|
| **决策 D** | 选了什么 + 排除了什么 + 为什么 | 用软删除而非硬删除 |
| **失败 F** | 试了什么 + 为什么不行 | getBacklinks 查 manual → 空白 |
| **陷阱 T** | 非直觉的技术细节 | PanResponder handler 必须用 ref |

### 写入前准入测试

> 新开一次对话不看这条，AI 还能做对吗？
> - **能** → 不写（代码里已体现，写进来是废纸）
> - **不能** → 写入（项目决策理由、踩坑铁律、设计取舍）

## Skill 清单（19 个）

### 系统级 (sys-*) — 9 个

| Skill | 触发条件 | 自动注入 |
|-------|---------|---------|
| `sys-overview` | **每次对话冷启动** — 全局架构地图 | ✅ |
| `sys-dev-principles` | 任何代码修改 | ✅ |
| `sys-ui-design` | UI/样式修改 | ✅ |
| `sys-navigation-shell` | AppNavigator / MainTabs / 底部 TabBar / 主导航壳视觉或交互 | — |
| `sys-platform-layering` | Android/iOS 差异、Platform.OS、`.ios/.android`、双端一致性、平台构建 | — |
| `sys-product-context` | 新功能设计 | — |
| `sys-naming-and-data` | 数据库/命名 | — |
| `sys-data-lifecycle` | 删除/保存/级联/回收站 | — |
| `sys-gesture-principles` | 手势/拖拽 | — |

### 引擎级 (eng-*) — 4 个

| Skill | 触发条件 | resources/ |
|-------|---------|-----------|
| `eng-whiteboard` | 白板画布/卡片/拖拽/连线/预览 | ui-tree · interaction-map · viewport-fix |
| `eng-thought-template` | Markdown 编辑器/@补全/工具栏 | bio-editor · document-editor · live-markdown-and-mention · toolbar-and-platform |
| `eng-relationship-graph` | 图谱/链接/@提及同步 | — |
| `eng-shared-components` | Bounceable/DraggablePillRow/GlassEditBar/ItemCard | — |

### 模块级 (mod-*) — 6 个

| Skill | 触发条件 | resources/ |
|-------|---------|-----------|
| `mod-schedule-homepage` | 规划首页编排/视图路由/弹窗协作 | action-detail · focus-timer |
| `mod-tidal-flow` | 当下行动场/行动列表/时长 Scrubber/意识指针/当下记录 | breathing-axis · bug-patterns · day-record · focus-direction · pointer · rail-layout · roadmap |
| `mod-profile-review` | Profile 回望页/专注变化/实体回望/旧物博物馆预览 | — |
| `mod-thought-editor` | 想法页/BioDetail | thoughts-screen · bio-detail |
| `mod-warehouse` | 仓库/实体系统 | category-hierarchy · home-screen · entity-detail · museum |
| `mod-goal-system` | 目标/阶段/项目层级 | detail-modals · panorama |

## 健康闸门

```bash
npm run validate:skills
```

当前 gate 会校验：

- skill 总数是否和 README 一致
- 所有 skill id 是否真实存在
- README 的 eng/mod resource 清单是否覆盖实际文件
- 每个 resources 子文件是否从所属 `SKILL.md` 有明确路由
- 所有 markdown cross-ref 是否可解析
- 顶层 `SKILL.md` 的关键源码路径是否可命中真实文件
- `.agents/rules/skill.md` 是否仍含有已废弃路由或资源名
- `.agents/skills` 下是否混入垃圾文件
