# Skill Health Standard

> 目标：让 `.agents/skills/` 从“经验文档”升级为“可执行的工程治理层”。

## 什么叫健康

一个健康的 skill 体系，至少同时满足以下 6 条：

1. `skill id` 真实存在
2. `README` 总数、分层数量、实际目录一致
3. 所有 cross-skill 引用都能按当前文件位置解析到真实文件
4. `SKILL.md` 中声明的关键源码路径能映射到真实仓库文件
5. 不存在已废弃 id、旧模块名、垃圾文件等已知漂移点
6. 存在自动校验命令，且通过后才允许声称“skill 体系健康”

## 引用语法

只允许三类稳定写法：

### 1. 引 skill

使用精确 skill id：

```text
sys-dev-principles
eng-whiteboard
mod-warehouse
```

### 2. 引当前 skill 的 resource

使用当前目录相对路径：

```text
resources/<topic>.md
resources/<sub-topic>.md
```

### 3. 引其他 skill 的文件

必须使用从当前文件出发可命中的相对路径：

```text
eng-shared-components/SKILL.md
mod-warehouse/resources/category-hierarchy.md
```

## 源码路径规范

- `SKILL.md` 的“关键文件”统一写仓库真实路径
- 业务源码优先写 `src/...`
- 非源码文档写仓库根路径，例如 `docs/...`
- 禁止继续使用已经废弃的旧目录名，例如 `Home/...`、`Schedule/...`、`Thought/...`

## Owner 规则

- `sys-*`：全局约束和共性规则
- `eng-*`：共享引擎、共享组件、跨模块基础设施
- `mod-*`：业务入口、交互编排、模块内操作流

同一个高风险主题只能有一个主 owner：

- Action detail owner：`mod-schedule-homepage/resources/action-detail.md`
- Whiteboard owner：`eng-whiteboard`
- Shared component owner：`eng-shared-components`
- Category hierarchy owner：`mod-warehouse/resources/category-hierarchy.md`

## 健康闸门

本仓库使用以下命令校验 skill 路由层健康度：

```bash
npm run validate:skills
```

当前闸门覆盖：

- `.agents/skills/README.md`
- `.agents/rules/skill.md`
- 所有 `.agents/skills/*/SKILL.md`
- 所有 skill markdown 中的 skill id / markdown cross-ref
- README 中 eng/mod resource 清单与实际 `resources/*.md`
- 每个 `resources/*.md` 是否从所属 `SKILL.md` 可发现
- 顶层 `SKILL.md` 是否超过 500 行
- skill 目录垃圾文件检查

## 验收标准

只有以下条件同时成立，才可以宣称“skill 体系健康”：

- `npm run validate:skills` 全绿
- 全仓不存在已废弃 skill id
- 顶层 `SKILL.md` 的 owner、交叉引用、关键文件均可落到真实对象
- README 中的数量、分层和命令说明与当前目录一致
