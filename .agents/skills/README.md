# Skill 体系总览

> 减熵 App 的 AI 工程化知识体系。每个 skill 都是独立的知识模块，按需加载。

## 架构

```
sys-*  = 全局铁律（任何修改都可能触发）
eng-*  = 引擎层约束（修改可复用基础设施时触发）
mod-*  = 模块规范（只在修改对应模块时加载）
```

## 依赖关系

```mermaid
graph TD
    PC[sys-product-context<br/>产品哲学] --> UI[sys-ui-design<br/>UI 设计系统]
    PC --> DP[sys-dev-principles<br/>开发原则]
    DP --> GP[sys-gesture-principles<br/>手势原则]
    DP --> ND[sys-naming-and-data<br/>命名与数据]
    DP --> ST[sys-testing<br/>测试验证]

    subgraph "引擎层 eng-*"
        ERG[eng-relationship-graph]
        ETT[eng-thought-template]
        EWB[eng-whiteboard]
    end

    ND -.-> ERG
    UI -.-> EWB
    GP -.-> EWB

    UI -.-> TF[mod-tidal-flow]
    UI -.-> WH[mod-warehouse]
    UI -.-> TE[mod-thought-editor]
    GP -.-> TF
    GP -.-> CV[mod-calendar-views]
    GP -.-> TR[mod-time-river]
    ND -.-> GS[mod-goal-system]
    ND -.-> AD[mod-action-detail]
    ETT -.-> TE
    EWB -.-> MW[mod-whiteboard]
    ERG -.-> SH[mod-schedule-homepage]

    style PC fill:#E8D5FF
    style UI fill:#D5E8FF
    style DP fill:#FFE8D5
    style GP fill:#D5FFE8
    style ND fill:#FFEEDD
    style ST fill:#DDFFEE
```

## 何时触发哪个 Skill

```
问：这次改了什么？
  ├─ 任何代码 → sys-dev-principles（索引）
  ├─ 涉及 UI/样式 → + sys-ui-design
  ├─ 涉及手势/拖拽 → + sys-gesture-principles
  ├─ 涉及数据库/命名 → + sys-naming-and-data
  ├─ 设计新功能 → + sys-product-context
  ├─ 验证阶段 → + sys-testing
  ├─ 涉及引擎层 → + 对应 eng-*
  └─ 涉及具体模块 → + 对应 mod-*（精简索引），再按场景加载 resources/ 子文件
```

## ⚠️ 共享组件检查协议（必须执行）

修改以下任意共享组件时，**不能只改一处就声称完成**：

| 组件 | 影响范围 | 必须同时检查 |
|------|---------|-------------|
| `DraggablePillRow` | 仓库首页 + 想法页 | `mod-warehouse/resources/home-screen.md` + `mod-thought-editor/resources/thoughts-screen.md` |
| `GlassEditBar` | 仓库首页 + 想法页 | `mod-warehouse/resources/home-screen.md` + `mod-thought-editor/resources/thoughts-screen.md` |
| `ItemCard` | 仓库首页 | `mod-warehouse/resources/home-screen.md` |

**检查步骤**：修改前先 `grep -r "DraggablePillRow\|GlassEditBar\|ItemCard" src/ --include="*.js" -l` 确认影响范围。
详细组件 API 和铁律见 `eng-shared-components/SKILL.md`。

## Skill 结构规范

每个 skill 遵循渐进式披露：

```
skill-name/
├── SKILL.md              ← 精简索引（~50 行）
│   ├── frontmatter       ← name, description, depends
│   ├── 哲学锚点          ← 引用 product_philosophy.md 对应章节
│   ├── 铁律速查表         ← 每条一句话
│   ├── 关键词路由表       ← 关键词 → 资源文件映射
│   └── 核查清单          ← 快速验证
└── resources/            ← 深入内容（按需加载）
    ├── topic-a.md
    └── topic-b.md
```

## Skill 清单

### 系统级 (sys-*)

| Skill | 触发条件 |
|-------|---------| 
| `sys-dev-principles` | 任何代码修改 |
| `sys-ui-design` | UI/样式修改 |
| `sys-gesture-principles` | 手势/拖拽 |
| `sys-naming-and-data` | 数据库/命名 |
| `sys-product-context` | 新功能设计 |
| `sys-testing` | 验证阶段 |

### 引擎级 (eng-*)

| Skill | 触发条件 |
|-------|---------|
| `eng-relationship-graph` | 图谱/链接/@提及同步 |
| `eng-thought-template` | Markdown 编辑器/@补全/工具栏 |
| `eng-whiteboard` | 白板卡片组件/拖拽 hook/端口连线 |
| `eng-shared-components` | DraggablePillRow / GlassEditBar / ItemCard 跨模块共享组件 |

### 模块级 (mod-*)

| Skill | 触发条件 | 子页面路由 |
|-------|---------|----------|
| `mod-schedule-homepage` | 规划首页编排/视图路由/弹窗协作 | — |
| `mod-tidal-flow` | 潮汐流/行动列表/意识指针 | — |
| `mod-calendar-views` | 日历视图 | — |
| `mod-whiteboard` | 白板画布 | — |
| `mod-goal-system` | 目标/阶段/项目层级 | — |
| `mod-thought-editor` | 想法页/BioDetail | `resources/thoughts-screen.md` · `resources/bio-detail.md` |
| `mod-warehouse` | 仓库/实体系统 | `resources/home-screen.md` · `resources/entity-detail.md` · `resources/museum.md` |
| `mod-focus-timer` | 专注计时器 | — |
| `mod-action-detail` | 行动详情弹窗 | — |
| `mod-time-river` | 时间河流组件 | — |
