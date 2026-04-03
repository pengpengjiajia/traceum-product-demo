---
name: mod-thought-editor
description: 涉及想法编辑器、BioDetail、沉思主页、或批量操作修改时必须参照
---

# 想法/沉思系统 (Thought System) — 索引

> **定位**：想法的诞生、组织、编辑 — 堆/册/白板三级容器 + Markdown 富文本编辑。
>
> **哲学锚点**：`product_philosophy.md` §2.5 涌现 — 「每一条记录都是一个可迭代的**活体**」

## 子页面 Skill 路由

| 工作场景 | 必读文件 |
|---------|---------|
| 沉思主页（瀑布流 / 分类胶囊 / 翻书动画 / 选择模式） | `resources/thoughts-screen.md` |
| BioDetail 编辑器（Markdown / @mention / 自动保存） | `resources/bio-detail.md` |
| @mention 补全引擎 / 工具栏 / 编辑器状态机 | `eng-thought-template` |
| @提及链接同步算法 | `eng-relationship-graph` |
| 分类层级系统（N 级，与仓库共通） | `mod-warehouse/resources/category-hierarchy.md` |
| DraggablePillRow / GlassEditBar 共享组件 | `eng-shared-components/SKILL.md` |

## 模块职责

- ✅ 想法卡片瀑布流 (Masonry 双列布局)
- ✅ BioDetail 统一编辑器 — Markdown 富文本 + 图片
- ✅ 堆 (Pile) / 册 (Book) / 白板 (Board) 三级容器
- ✅ 翻书动画 (BookOpenOverlay)
- ✅ 胶囊导航行：**未分类 + 自定义分类**（地位等价，均为用户主动添加）+ **日记本**（特殊：外部注入）— ⛔ 规划空间 tab 已移除（见铁律）
- ✅ N 级自定义分类（categories 表 domain='thought'）
- ✅ 批量操作 — 选择（长按进入）、移动、组合、置顶、删除（GlassEditBar 四按钮）
- ✅ @mention 双向链接
- ✅ TreeView 树状视图（viewMode='tree'，与 card 视图切换）

## 胶囊标题

```
顶层胶囊标题（全部平级）：
  [未分类]  [自定义A]  [自定义B]  [日记本]

选中任意标题后展开子标题行：
  → [未分类] 被选中：[子栏X]  [子栏Y]  [+]
  → [自定义A] 被选中：[子栏1]  [子栏2]  [+]
  → [日记本] 被选中：[子堆α]  [子堆β]  [+]
```

| 胶囊标题 | 来源 | 可删 | 存储介质 |
|---------|------|------|---------|
| 未分类 | 添加按钮 | ✅ | 虚拟 `__all__`，内容靠 `parent_id IS NULL` |
| 自定义分类 | 添加按钮 | ✅ | `categories` 表 `domain='thought'` |
| 日记本 | 添加按钮 | ❌ noDelete | `thoughts.status='__diary_pile__'` |

> 区别只有一个：日记本不可删除，其余均可删除。三者地位完全平等。

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/features/Thought/screens/ThoughtsScreen.js` | 沉思主页（~915 行） |
| `src/features/Thought/screens/BioDetailScreen.js` | 统一编辑器 |
| `src/features/Thought/hooks/useThoughtBooklets.js` | 胶囊行数据管理：日记本（外部注入）+ 未分类/自定义分类（内部等价，N 级子栏）|
| `src/features/Thought/components/ThoughtCard.js` | 单张想法卡片 |
| `src/features/Thought/components/BookOpenOverlay.js` | 翻书动画 |
| `src/features/Thought/components/ThoughtsModals.js` | 所有 Modal 聚合（含搜索/移动/MoveModal 等） |
| `src/features/Thought/components/ThoughtTreeView.js` | 树状视图（viewMode='tree' 时启用） |
| `src/engines/thought-template/LiveMarkdownEditor.js` | 实时 Markdown 渲染 + @ 检测 |
| `src/engines/thought-template/AutocompleteInput.js` | @ 搜索补全 + TYPE_CONFIG 分组 |
| `src/engines/thought-template/MarkdownToolbar.js` | 键盘工具栏 |
| `src/engines/thought-template/useBioEditor.js` | 编辑器状态机 hook |

## 铁律摘要（P0 高危项）

| 铁律 | 详见 |
|------|------|
| @mention 每次保存后同步 syncMentionLinks | `bio-detail.md` |
| Ref-Sync 保存（saveNow 从 ref 读取所有字段） | `bio-detail.md` |
| 滑动 vs 点击隔离（keyboardDismissMode="on-drag"） | `bio-detail.md` |
| focus 回调双刷新（loadThoughts + loadTabContent） | `thoughts-screen.md` |
| 孤儿修复 SQL 同时排除 thoughts 和 categories | `thoughts-screen.md` |
| GlassEditBar isVisible 仅绑定 isSelectionMode | `eng-shared-components` |
| @提及创建实体到叶子分类 | `mod-warehouse/resources/category-hierarchy.md` |
| **🔴 禁止恢复「规划空间」tab** | 想法页面系统标签只保留「未分类/日记本」；Goal 管理入口在「日历→全景」；想法→目标升级路径由 BioDetail「🌱 种植」机制覆盖，无需专属 tab（2026-03-29）|
| **🔴 禁止添加「速记/收藏」等预置册子** | 旧设计曾有 3 本常驻册子（日记本/速记/收藏），现已简化为「未分类+日记本」2 个固定胶囊，融入胶囊行（2026-03-30）|
| **🔴 未分类子栏一致性** | 未分类 (`__all__`) 与其他一级分类地位完全相同，支持 N 级子栏。子栏以 `parent_id='__all__'` 存储在 categories 表。首个子栏添加时自动迁移 `parent_id IS NULL` 的散落想法。有子栏时变非叶子（内容清空、添加按钮隐藏）。硬编码 `return true` 的特判已移除（2026-03-30）|

## 核查清单

- [ ] 🔴 保存后调用了 `syncMentionLinks`？
- [ ] 🔴 `saveNow` 是否从 ref 读取所有字段而非闭包 state？
- [ ] 🔴 ScrollView 使用 `keyboardDismissMode="on-drag"`？
- [ ] 🔴 focus 回调同时刷新了 `loadTabContent(activeDrawerTabRef.current)`？
- [ ] 🔴 孤儿修复 SQL 同时排除了 `thoughts` 和 `categories` 两张表？
- [ ] 🔴 DraggablePillRow 修改前确认影响范围（`eng-shared-components`）？
- [ ] 🟡 新增想法类型在 TYPE_CONFIG 中注册？
- [ ] 🟡 翻书动画用了 `measureInWindow`？
- [ ] 🟡 壁纸使用 `thoughtsWallpaperUri` 而非共享壁纸？

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 编辑器内部渲染/@ 补全逻辑 | `eng-thought-template` |
| @提及链接同步算法 | `eng-relationship-graph` |
| 涉及 UI 颜色/字体/动画 | `sys-ui-design` |
| 统一分类层级系统 | `mod-warehouse/resources/category-hierarchy.md` |
| 共享胶囊行/编辑栏组件 | `eng-shared-components` |
