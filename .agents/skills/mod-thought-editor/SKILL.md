---
name: mod-thought-editor
description: 涉及想法编辑器、BioDetail、沉思主页、批量操作修改，或询问想法/沉思模块是否可收尾、可发布、可上架时必须参照
depends: [eng-thought-template, eng-shared-components, sys-platform-layering]
---

# 想法/沉思系统 (Thought System) — 索引

> **定位**：想法卡片的诞生、组织、编辑 — 卡片 / 想法堆 / 白板 + 分类胶囊 + Markdown 富文本编辑。
>
> **哲学锚点**：`product_philosophy.md` §2.5 涌现 — 「每一条记录都是一个可迭代的**活体**」
> **收尾判断**：凡是询问本模块是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。

## 子页面 Skill 路由

| 工作场景 | 必读文件 |
|---------|---------|
| 沉思主页（瀑布流 / 分类胶囊 / 想法堆打开动画 / 选择模式） | `resources/thoughts-screen.md` |
| BioDetail 编辑器（Markdown / @mention / 自动保存） | `resources/bio-detail.md` |
| @mention 补全引擎 / 工具栏 / 编辑器状态机 | `eng-thought-template` |
| @提及链接同步算法 | `eng-relationship-graph` |
| 分类层级系统（N 级，与仓库共通） | `../mod-warehouse/resources/category-hierarchy.md` |
| DraggablePillRow / GlassEditBar 共享组件 | `../eng-shared-components/SKILL.md` |

## 模块职责

- ✅ 想法卡片瀑布流 (Masonry 双列布局)
- ✅ BioDetail 统一编辑器 — Markdown 富文本 + 图片
- ✅ 想法卡片 / 想法堆 / 白板
- ✅ 想法堆打开动画（`measureInWindow` → `push ThoughtPile(pilePosition)`；任意嵌套层级同源；源堆/目标卡片测量失败必须短帧重试；`pilePosition` 只作为一次性入场动画源）
- ✅ 想法堆详情页标题重命名（点击顶部标题 → `prompt` → 只更新 `thoughts.title/updated_at`，不得重写 content/date/images）
- ✅ 胶囊导航行：**未分类 + 自定义分类**（地位等价，均为用户主动添加）+ **日记本**（特殊：外部注入）— ⛔ 规划空间 tab 已移除（见铁律）
- ✅ N 级自定义分类（categories 表 domain='thought'）
- ✅ 批量操作 — 选择（长按进入）、移动、组合、置顶、删除（GlassEditBar 四按钮）
- ✅ @mention 双向链接
- ✅ TreeView 树状视图（viewMode='tree'，与 card 视图切换）

## 回望边界

- 回望页的 `相册馆` 只索引普通想法 / 日记模板中已经存在的图片（`thoughts.images` 与正文 Markdown 图片），点击照片进入对应 `BioDetail`。相册馆不得创建独立照片数据、复制图片、删除图片或接管编辑器图片能力；图片的增删改仍归 BioDetail / thought-template 引擎。
- 回望页的 `想法馆` 只读取有 `thought_logs` 迭代记录的普通想法，作为“已经发生过迭代”的长期回看入口。
- `想法馆` 只展示标题、迭代次数和最近迭代时间，点击进入 BioDetail；不得复刻想法首页分类胶囊、瀑布流、搜索、批量选择或白板入口。

## 胶囊标题

```
顶层胶囊标题（全部平级）：
  [未分类]  [自定义A]  [自定义B]  [日记本]

选中任意标题后展开子标题行：
  → [未分类] 被选中：[子栏X]  [子栏Y]  [+]
  → [自定义A] 被选中：[子栏1]  [子栏2]  [+]
  → [日记本] 被选中：[子标题α]  [子标题β]  [+]
```

| 胶囊标题 | 来源 | 可删 | 可改名 | 可加子标题 | 存储介质 |
|---------|------|------|--------|-----------|----------|
| 未分类 | 系统 seed | ❌ | ❌ | ✅ | `categories` 表，`id='cat_thought_uncategorized'` |
| 自定义分类 | 添加按钮 | ✅ | ✅ | ✅ | `categories` 表 `domain='thought'` |
| 日记本 | 规划页日记注入 | ❌仅顶层 | ✅ | ✅ | `categories` 表，`id='cat_thought_diary'`，`noDelete=true` |

> **铁律：顶层不可删除的是「未分类」与「日记本」；其中只有「未分类」不可改名。**
> `deleteCategory` 对 `cat_thought_uncategorized` 与 `cat_thought_diary` 都直接 guard 返回 false；日记本仍可改名、添加/删除/排序子标题。
> 所有分类（含日记本）统一走 `categories` CRUD：`updateCategoryTitle` / `insertSubCategory` / `reorderCategories`。无任何双路径。

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/features/Thought/screens/ThoughtsScreen.js` | 沉思主页（~915 行） |
| `src/features/Thought/screens/BioDetailScreen.js` | 统一编辑器 |
| `src/features/Schedule/screens/DiaryEditorScreen.js` | 日记专属编辑器（跨平台 modal 弹出，共享键盘工具栏合同）— 语义属于想法系统，由 `src/features/Thought/routes.js` 注册，复用 `useBioEditor + LiveMarkdownEditor + MarkdownToolbar` |
| `src/features/Thought/routes.js` | 想法模块路由注册（含 BioDetail / DiaryEditor） |
| `src/features/Thought/hooks/useThoughtCategories.js` | 胶囊行数据管理：日记本（外部注入）+ 未分类/自定义分类（内部等价，N 级子栏）|
| `src/features/Thought/components/ThoughtCard.js` | 单张想法卡片 |
| `src/features/Thought/components/ThoughtsModals.js` | 所有 Modal 聚合（含搜索/移动/MoveModal 等） |
| `src/engines/thought-template/ThoughtDocumentEditor.js` | BioDetail WebView 文档编辑器桥 |
| `src/engines/thought-template/thoughtDocumentEditorHtml.js` | BioDetail Markdown ⇄ DOM contenteditable 内核 |
| `src/engines/thought-template/LiveMarkdownEditor.js` | 日记/当下记录等轻量连续 Markdown 输入 |
| `src/engines/thought-template/AutocompleteInput.js` | @ 搜索补全 + TYPE_CONFIG 分组 |
| `src/engines/thought-template/MarkdownToolbar.js` | 键盘工具栏 |
| `src/engines/thought-template/useBioEditor.js` | 编辑器状态机 hook |

## 日记本同步合同

- 日记本内容仍是 `thoughts` 表记录，`parent_id` 落在 `cat_thought_diary` 或其首个叶子子分类。
- 同一天只能有一条日记：保存必须走 `saveDiaryToThoughtsPile`，该 helper 优先按 `date` upsert；即使传入旧 `id`，也先更新当天最新日记。
- 日记标题固定为日期字符串（`YYYY-MM-DD`），不从正文第一行推导，也不允许 DayRecord / DiaryEditor 各自生成标题。
- 日记本详情编辑后，当下页重新聚焦必须刷新当天日记；当下记录收到更新后的 `todayDiary` 时，未发生本地编辑才同步内容，避免旧草稿覆盖日记本正文。
- 当下记录产生的非日记想法（快速输入、完成提交、日记选区“摘成想法”）必须显式写入 `THOUGHT_UNCATEGORIZED_ID`，这样它们在想法首页未分类卡片池、当下今日想法列表、以及后续分类迁移中共享同一归属语义。

## 铁律摘要（P0 高危项）

| 铁律 | 详见 |
|------|------|
| @mention 每次保存后同步 syncMentionLinks | `bio-detail.md` |
| Ref-Sync 保存（saveNow 从 ref 读取所有字段） | `bio-detail.md` |
| BioDetail WebView 编辑器：滚动不退键盘，工具栏命令化 | `bio-detail.md` |
| focus 回调双刷新（loadThoughts + loadTabContent） | `thoughts-screen.md` |
| 孤儿修复 SQL 同时排除 thoughts 和 categories | `thoughts-screen.md` |
| GlassEditBar isVisible 仅绑定 isSelectionMode | `eng-shared-components` |
| 根首页移动模式与仓库共享目标校验 | `thoughts-screen.md` + `../mod-warehouse/resources/category-hierarchy.md` |
| **🔴 想法首页正文预览不得灰化** | `thoughts-screen.md` |
| **🔴 想法卡片结构边界必须读共享 token** | `ThoughtCard` / 想法堆卡片的 `rim light + top bevel + bottom edge` 必须回到共享 token（如 `GLASS.borderColor / bevelTopColorLight / borderBottomColor`），不要在想法模块再手写一组 `rgba(150,150,150,0.12)` / `rgba(255,255,255,0.7)` |
| @提及创建实体到叶子分类 | `../mod-warehouse/resources/category-hierarchy.md` |
| **🔴 禁止恢复「规划空间」tab** | 想法页面系统标签只保留「未分类/日记本」；Goal 管理入口在「日历→全景」；想法→规划建立路径由 BioDetail「建立规划」机制覆盖，无需专属 tab（2026-03-29）|
| **🔴 getAllNodes 结果必须过滤 `type='board'`** | `ThoughtsScreen.loadThoughts` 取到数据后必须 `.filter(item => item.type !== 'board')`。实体白板（boardType='warehouse'）和规划白板（boardType='goal'）只在仓库首页 / PlanPanoramaScreen 访问，绝不在想法瀑布流显示。想法堆白板通过想法堆详情页的白板图标按钮进入，不作独立卡片（2026-04-07）|
| **🔴 白板私有想法不得进入首页/搜索** | 白板内新建想法的 `parent_id` 指向 `type='board'` 的 thoughts 记录，属于白板私有卡。`getAllNodes`、`searchThoughts`、`searchNodes` 必须排除这类记录；导入白板的已有想法必须通过 `board_thought_items` 投影，不得改原 `parent_id`。|
| **🔴 想法首页搜索必须全局** | `ThoughtsModals` 的 `SearchOverlay` 必须传 `searchThoughtHomeCards(query)`，搜索范围覆盖全库普通想法 + 想法堆，并沿用白板私有想法排除规则；禁止传当前页面 `displayItems` 做局部过滤。|
| **🔴 禁止恢复「速记/收藏」等旧册子概念** | 历史设计里曾有「册子」语义和若干常驻入口，现已收敛为「卡片 + 想法堆 + 分类胶囊」。固定胶囊只保留「未分类 + 日记本」，其余均为分类层级（2026-03-30 后持续收口）|
| **🔴 未分类子栏一致性** | 未分类 (`cat_thought_uncategorized`) 与其他一级分类地位完全相同，支持 N 级子栏。子栏以 `parent_id='cat_thought_uncategorized'` 存储在 categories 表。首个子栏添加时自动迁移 `parent_id IS NULL` 的散落想法。有子栏时变非叶子（内容清空、FAB 隐藏）。|
| **🔴 新建想法必须写 THOUGHT_UNCATEGORIZED_ID** | `ThoughtsScreen.handleAddThought` 在「未分类」下：`parentId = THOUGHT_UNCATEGORIZED_ID`（不写 null）。写 null 导致 `displayItems` 过滤 `parent_id === THOUGHT_UNCATEGORIZED_ID` 无法匹配 → 内容空白（2026-04-04 踩坑）。|
| **🔴 新增想法必须传统一 onSave** | `handleAddThought` 打开 `BioDetail` 时必须传 `handleSaveFromDetail` 包装后的 `onSave`，并把当前叶子分类 / 当前想法堆 id 写入 `parent_id`。禁止再传 `onSave: null` 依赖 BioDetail 兜底直写，否则首页不会可靠刷新，当前分类下新增也可能丢归属。|
| **🔴 getAllNodes(null) 三路径** | `nodeOps.getAllNodes(null)` 的 WHERE 条件必须包含三路径：`parent_id IS NULL OR parent_id = '' OR parent_id = 'cat_thought_uncategorized'`。历史数据有 IS NULL，迁移后有 cat_thought_uncategorized，缺一都会出现空白（2026-04-04 踩坑）。|
| **🔴 DiaryEditorScreen @mention 空状态 Bug** | `DiaryEditorScreen.js` 第 134-139 行：无匹配时显示「没有找到匹配的内容」文字，违反 `eng-thought-template` 铁律。正确做法：无匹配时直接展示「新建想法」「新建实体」按鈕，禁止展示空状态文字 |
| **🔴 想法模块 icon-only 按钮不得再手写** | 首页/弹层头部动作走 `ToolbarIconButton`；图片全屏预览等覆盖内容的关闭钮走 `GlassAddButton`；搜索清空、图片移除等内容内小按钮走 `InlineIconButton` |
| **🔴 BioDetail 宿主平台差异必须走共享 helper** | `BioDetailScreen` 的 `KeyboardAvoidingView` 等轻宿主差异只允许读取 `@shared/platform/platformCapabilities`，禁止页内继续写 `Platform.OS` |
| **🔴 BioDetail 只能添加/设置想法标签，不是灵魂色** | 右上角 `⋯` 入口文案必须是「添加标签/设置标签」。数据写 `thoughts.tag_label`（标签名）+ `thoughts.color`（标签颜色），同一个颜色可服务多个标签；禁止把标签身份重新收口成 `getSoulAttribute()` 的灵魂色语义。更多菜单其它动作命名保持「日期 / 迭代 / 建立规划 / 查看关系图谱 / 删除当前想法」；建立规划弹层标题使用「建立规划」，不加省略号。 |
| **🔴 BioDetail 输入底座属于引擎合同** | 想法详情正文走 `ThoughtDocumentEditor`；点击落点、块级渲染、@mention 搜索、图片点击和工具栏命令都在引擎协议内闭环。不要在页面层重写坐标映射或字符串切片。 |
| **🔴 BioDetail 稳定交互基线只允许微调** | 当前下滑/滚动自然呼出左返回与右更多、Markdown 工具栏固定右侧收键盘、横向快捷键栏、点击落点、跨块复制和滚动不退编辑已经是稳定基线。无明确需求时，修改不得波及 `topBarVisibility`、顶部按钮显隐阈值、`ScrollView keyboardDismissMode`、`KeyboardMarkdownAccessory` 布局/顺序或编辑/阅读状态切换。 |

## 核查清单

- [ ] 🔴 保存后调用了 `syncMentionLinks`？
- [ ] 🔴 `saveNow` 是否从 ref 读取所有字段而非闭包 state？
- [ ] 🔴 BioDetail ScrollView 使用 `keyboardDismissMode="none"`，且键盘隐藏不退出编辑？
- [ ] 🔴 focus 回调同时刷新了 `loadTabContent(activeDrawerTabRef.current)`？
- [ ] 🔴 孤儿修复 SQL 同时排除了 `thoughts` 和 `categories` 两张表？
- [ ] 🔴 DraggablePillRow 修改前确认影响范围（`eng-shared-components`）？
- [ ] 🔴 根首页/想法堆内页移动是否继续调用 `useSelectionMoveTarget`，且没有恢复 MoveThoughtModal / “移动到...”底部弹窗？
- [ ] 🔴 选择模式是否保持 `content` / `pile` 源类型互斥，普通想法批次里的想法堆点击是否只作为移动目标？
- [ ] 🔴 移动模式下进入目标想法堆是否没有传 `pilePosition`，没有复用正常想法堆展开动画？
- [ ] 🔴 任意层级正常浏览打开想法堆是否仍然 `measureInWindow → navigation.push('ThoughtPile', { pile, pilePosition })`，没有只保留根首页第一层动画？
- [ ] 🔴 想法堆详情页点击顶部标题是否能直接重命名，且只调用 `updateThoughtTitle` 更新标题字段，没有复用 `updateThought` 覆盖正文/日期/图片？
- [ ] 🔴 新建想法时 `parentId` 是 `THOUGHT_UNCATEGORIZED_ID` 而非 null？
- [ ] 🔴 `getAllNodes(null)` WHERE 包含三路径（IS NULL / '' / cat_thought_uncategorized）？
- [ ] 🔴 BioDetail 标签修改是否同步保存 `tag_label`，并避免恢复「设置灵魂色」？
- [ ] 🔴 涉及 BioDetail Markdown 输入底座时 `npm run audit:live-preview-edit` 仍然通过？
- [ ] 🔴 涉及 BioDetail 顶部按钮、滚动、键盘工具栏时，是否确认现有稳定交互未被顺手改变？
- [ ] 🔴 涉及想法模板输入性能时，是否确认 Live Preview 预算降级与 @mention 旧请求失效仍在？
- [ ] 🔴 涉及 BioDetail 标签入口时 `npm run audit:thought-tags` 仍然通过？
- [ ] 🟡 新增想法类型在 TYPE_CONFIG 中注册？
- [ ] 🟡 想法堆打开动画用了 `measureInWindow`，源堆/目标卡片测量失败有短帧重试，Masonry 入场 index 来自原始数组顺序，且 `pilePosition` 已一次性消费，返回子详情不重播？
- [ ] 🟡 沉思页是否继续遵守“全局壁纸 + 统一明暗派生”而没有重新长出 `thoughtsWallpaperUri` 或页面独立壁纸状态？

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 编辑器内部渲染/@ 补全逻辑 | `eng-thought-template` |
| @提及链接同步算法 | `eng-relationship-graph` |
| 涉及 UI 颜色/字体/动画 | `sys-ui-design` |
| 统一分类层级系统 | `../mod-warehouse/resources/category-hierarchy.md` |
| 共享胶囊行/编辑栏组件 | `eng-shared-components` |
| DiaryEditor / BioDetail 的双端键盘与工具栏一致性 | `sys-platform-layering` |
| **🔴 日记本统一架构（2026-04-04）** | 日记本容器已从 `thoughts.status='__diary_pile__'` 完全迁移至 `categories` 表 `id='cat_thought_diary'`（domain='thought'）。新日记内容写入 `thoughts.parent_id=<叶子分类 id>`（由 `getFirstLeafDiaryCategory()` 定位）。`useThoughtCategories` 无任何 diary 特殊分支，全部走统一 categories CRUD。`deleteCategory('cat_thought_diary')` 内部 guard 直接返回 false。|
