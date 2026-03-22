---
name: mod-thought-editor
description: 涉及想法编辑器、BioDetail、或沉思页面修改时必须参照
---

# 想法/沉思系统 (Thought System)

> **定位**：想法的诞生、组织、编辑 — 堆/册/白板三级容器 + Markdown 富文本编辑。
>
> **哲学锚点**：`product_philosophy.md` §2.5 涌现 — 「每一条记录都是一个可迭代的**活体**」

## 模块职责

- ✅ 想法卡片瀑布流 (Masonry 双列布局)
- ✅ BioDetail 统一编辑器 — Markdown 富文本 + 图片
- ✅ 堆 (Pile) / 册 (Book) / 白板 (Board) 三级容器
- ✅ 翻书动画 (BookOpenOverlay)
- ✅ 三本常驻册子（日记本 / 速记 / 收藏）
- ✅ 树视图 (ThoughtTreeView) — 父子层级可视化
- ✅ 批量操作 — 选择、移动、删除、置顶
- ✅ @mention 双向链接

## 视觉骨架 (UI Topology)

```text
【沉思主页骨架 (ThoughtsScreen)】
┌────────────────────────────────────────────────────────┐
│ 沉思                       [🔍]  [📖]  [+]   │
├────────────────────────────────────────────────────────┤
│ [📓日记本]  [✍️速记]  [⭐收藏]  (常驻册子×3)         │
├────────────────────────────────────────────────────────┤
│                                                        │
│ ┌───────┐ ┌───────┐   (瀑布流/Masonry 双列)          │
│ │ 想法A  │ │ 堆/册  │                                │
│ │ 预览.. │ │ [📚翻书] │                                │
│ ├───────┤ └───────┘                                │
│ │ 想法B  │ ┌───────┐                                │
│ │ 预览.. │ │ 想法C  │                                │
│ └───────┘ │ 预览.. │                                │
│             └───────┘                                │
└────────────────────────────────────────────────────────┘

【BioDetail 编辑器骨架】
┌────────────────────────────────────────────────────────┐
│ [←]                                         [⋯]  │
├────────────────────────────────────────────────────────┤
│                                                        │
│  Markdown 富文本编辑区域                                 │
│  # 标题                                                 │
│  正文内容... @[提及](type:id)                           │
│  - 列表项（智能续行）                                     │
│  [🖼️ 图片]                                               │
│                                                        │
├────────────────────────────────────────────────────────┤
│ 工具栏: [B] [- list] [# 标题] [🖼️ 图片] [@提及]        │
└────────────────────────────────────────────────────────┘
```

## 操作映射 (Interaction Map)

### 沉思主页 (ThoughtsScreen)
- **[📓/✍️/⭐ 常驻册子]**：点击触发翻书动画，切换到对应册子内容；再次点击返回默认书架视图
- **[想法卡片]**：点击导航到 BioDetail 编辑器；长按进入选择模式
- **[堆/册卡片]**：点击 `measureInWindow` → BookOpenOverlay 翻书动画 → `push ThoughtPile`
- **[+ 按钮]**：导航到 BioDetail（空白新想法）
- **[📖 新册子]**：打开 CreateBookModal 创建新册子
- **[🔍 搜索]**：全文搜索

### 选择模式
- **[点击卡片]**：选中/取消选中（蓝色对勾）
- **[⋯ 批量菜单]**：BatchOpsMenu: 新建堆/新建册/移动/置顶/删除

### 堆内页面 (ThoughtPile)
- **[⋯ 菜单]**：ActionSheet: 重命名/升级为册/降级/关联项目/删除
- **[关联项目标签]**：显示堆关联的目标/项目；长按确认取消关联 `deleteLink()`

### BioDetail 编辑器
- **[Markdown 编辑区]**：实时预览，返回/blur 自动保存 `updateThought()`
- **[工具栏 B]**：插入 `**光标**`
- **[工具栏 - list]**：插入 `- ` 前缀，智能续行
- **[工具栏 # 标题]**：插入 `# ` / `## ` / `### `
- **[工具栏 🖼️ 图片]**：ImagePicker 选图 → 保存到 FileSystem → 插入路径
- **[输入 @]**：`LiveMarkdownEditor` 检测 `@` 输入 → 触发 `onMentionStateChange` → 进入提及模式：
  - **搜索范围**：`searchNodes(query)` 通过 UNION 查询 5 张表：`thoughts` / `items` / `plans` / `stages` / `categories`，返回 `type` + `subtype` 字段
  - **建议面板**：键盘上方弹出 `groupedSuggestions` 分组列表（按 `TYPE_CONFIG` 分类显示图标+颜色），点击选中项 → `selectNode(item)` 插入 `@名称` 纯文本
  - **创建新链接**：无匹配结果时，键盘工具栏显示「新建想法」(`getOrCreateNode(query, 'thought')`) 和「新建实体」(`getOrCreateNode(query, 'item')`) 两个快捷入口
  - **跳转已有链接**：光标停在已有 `@名称` 上时，`mentionState.activeLink` 激活 → 工具栏变为「跳转到: XXX」按钮 → `handleJumpToEntity()` 按 type 路由跳转（想法→push BioDetail / 实体→navigate AddItem）
  - **链接同步**：每次自动保存时调用 `syncMentionLinks(id, sourceType, content)`：正则 `@([^\s@]+)` 提取所有 `@名称` → `searchNodes()` 精确匹配标题 → 新增/删除 `links` 表记录（仅管理 `link_origin='mention'` 的链接，不影响种植/手动链接）
  - **反向链接**：`getBacklinks(targetId)` 查询所有指向当前想法的链接，在编辑器底部显示「被以下想法提及」列表
## 容器层级

```
ThoughtsScreen (根)
  ├── 常驻册子 × 3（日记本/速记/收藏 — useThoughtBooklets）
  ├── 用户创建的 堆(pile)/册(book)/白板(board)
  └── 散落想法（无 parent_id）
```

## 约束

1. **想法即 node** — `nodes` 表，`type: 'thought' | 'pile' | 'book' | 'board'`
2. **@mention 同步** — 每次保存内容后必须调用 `syncMentionLinks(id, type, content)`（源码位于 `engines/graph/mentionSync.js`）
3. **翻书动画** — `measureInWindow` 获取布局 → BookOpenOverlay 展开 → 导航
4. **壁纸独立** — 沉思页有独立壁纸 (`thoughtsWallpaperUri`)
5. **Masonry 布局** — 双列等宽，按 index 奇偶分配左右列

## 关键文件

| 文件 | 职责 |
|------|------|
| `Thought/screens/ThoughtsScreen.js` | 沉思主页（~877 行） |
| `Thought/screens/BioDetailScreen.js` | 统一编辑器 |
| `Thought/hooks/useThoughtBooklets.js` | 常驻册子管理 |
| `Thought/components/ThoughtCard.js` | 单张想法卡片 |
| `Thought/components/BookOpenOverlay.js` | 翻书动画 |
| `Thought/components/BatchOpsMenu.js` | 批量操作菜单 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改编辑器内部渲染/@ 补全逻辑 | `eng-thought-template` |
| 修改 @提及链接同步算法 | `eng-relationship-graph` |
| 涉及 UI 颜色/字体/动画 | `sys-ui-design` |

### 引擎层（源码真实位置 `engines/thought-template/`）

| 文件 | 职责 |
|------|------|
| `engines/thought-template/LiveMarkdownEditor.js` | 实时 Markdown 渲染 + @ 检测 |
| `engines/thought-template/AutocompleteInput.js` | @ 搜索补全 + TYPE_CONFIG 分组 |
| `engines/thought-template/MarkdownToolbar.js` | 键盘工具栏 |
| `engines/thought-template/useBioEditor.js` | 编辑器状态机 hook |
