# 减熵 App — 文档索引

> 哲学先写（指导开发），规范后写（等功能稳定）。
> 最后更新：2026-03-22

---

## 核心文档

| 文档 | 内容 |
|------|------|
| [product_philosophy.md](./product_philosophy.md) | **WHY** — 产品哲学、心理学理论、设计信念（灵魂文档） |
| [philosophy_quickref.md](./philosophy_quickref.md) | **CHEATSHEET** — 关键规则 + 决策树 + 反模式清单 |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | **WHERE** — 代码目录、路径别名、模块依赖 |

## AI 开发规范

| 场景 | 规范位置 |
|------|---------|
| 写 UI / 改样式 | `.agents/skills/sys-ui-design/` |
| 涉及手势/拖拽 | `.agents/skills/sys-gesture-principles/` |
| 修改代码前 | `.agents/skills/sys-dev-principles/` |
| 数据库/命名 | `.agents/skills/sys-naming-and-data/` |
| 各模块规范 | `.agents/skills/mod-*/` |

## 已归档（开发稳定后再生成）

以下文档在快速迭代期容易过时，等功能稳定后从代码自动生成：

- ~~feature_spec.md~~ → 分散到各 `mod-*` skill 中
- ~~data_model.md~~ → 上线前从 `core.js` 自动生成
- ~~roadmap.md~~ → 核心约束已提取到 `sys-product-context` skill
