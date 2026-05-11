---
name: eng-thought-template
description: 涉及 Markdown 编辑器内部渲染、@提及补全、工具栏、编辑器状态机修改，或询问想法模板/编辑器引擎是否可收尾、可发布、可上架时必须参照
depends: [sys-dev-principles, sys-ui-design, sys-platform-layering]
---

# 想法模板引擎

> 定位：Markdown 输入引擎。BioDetail / DayRecord 使用 WebView 文档编辑器底座；Diary 使用连续 Markdown TextInput；@提及、键盘工具栏、图片插入、自动保存由共享协议连接。
> 平台约束：涉及 `KeyboardMarkdownAccessory`、`InputAccessoryView`、Android 键盘上方工具栏、IME、Diary / BioDetail 双端体验时，必须同时加载 `sys-platform-layering`。
> 收尾判断：凡是询问本引擎是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。

## 稳定基线

当前 `ThoughtDocumentEditor + KeyboardMarkdownAccessory + MarkdownToolbar` 已进入稳定基线。后续默认只做用户指定的局部微调，禁止为了单点问题重走底层重构、替换编辑底座、恢复 overlay、多 TextInput、按行拆分或页面层坐标映射。

| 子模块 | 职责 | 文件 |
|---|---|---|
| BioDetail 文档编辑器 | WebView contenteditable、Markdown ⇄ DOM、点击落点、图片点击/长按、@mention 桥、选区 inline 格式 | `src/engines/thought-template/ThoughtDocumentEditor.js`, `src/engines/thought-template/thoughtDocumentEditorHtml.js`, `src/engines/thought-template/thoughtDocumentEditorConfig.js`, `src/engines/thought-template/documentEditorImageRuntime.js`, `src/engines/thought-template/documentEditorInlineFormatRuntime.js`, `src/engines/thought-template/documentEditorMentionActivationRuntime.js`, `src/engines/thought-template/documentEditorStyles.js` |
| BioDetail @mention 状态桥 | WebView @事件、搜索防抖、精确命中、跳转/新建状态、合法清理 | `src/engines/thought-template/useMentionBridge.js` |
| 连续 Markdown 输入 | Diary 原生 TextInput 输入面、图片预览、只读预览 | `src/engines/thought-template/LiveMarkdownEditor.js`, `src/engines/thought-template/AutocompleteInput.js` |
| 工具栏与键盘附件 | MarkdownToolbar、命令桥、@ 面板动作、STT、iOS/Android 附件层 | `src/engines/thought-template/MarkdownToolbar.js`, `src/engines/thought-template/MentionAssistPanel.js`, `src/engines/thought-template/useMentionActions.js`, `src/engines/thought-template/toolbarConfig.js`, `src/engines/thought-template/useSpeechToText.js`, `src/shared/components/ui/KeyboardMarkdownAccessory.shared.js` |
| 编辑器状态机 | 保存、撤销、续行、建立规划、迭代、MiniGraph、想法标签 | `src/engines/thought-template/useBioEditor.js`, `src/engines/thought-template/newlineContinuation.js` |

## Resources 路由

| 场景 | 必读文件 |
|---|---|
| BioDetail 文档编辑器、点击落点、块级渲染、文中图片 | `resources/document-editor.md` |
| LiveMarkdownEditor、AutocompleteInput、@mention 状态与搜索 | `resources/live-markdown-and-mention.md` |
| MarkdownToolbar、KeyboardMarkdownAccessory、STT、平台分层 | `resources/toolbar-and-platform.md` |
| useBioEditor、自动保存、撤销、续行、建立规划、标签 | `resources/bio-editor.md` |

## P0 铁律

| 铁律 | 约束 |
|---|---|
| 引擎层依赖 | `engines/thought-template/` 只 import `@shared/`，不 import `@features/` |
| BioDetail 单一文档编辑器 | `BioDetailBlockEditor` 只挂一个 `ThoughtDocumentEditor`；禁止恢复 renderer + TextInput 双态、activeRange、按行 TextInput |
| BioDetail 点击落点归编辑内核 | 正文点击、拖动、跨块选择、当前块源码标记都在 WebView `contenteditable` 内完成 |
| BioDetail 顶部安全 / 底部开放 | BioDetail 顶部必须保留 safe-area 边界，避免标题滑到状态栏下；底部不叠加 Home safe-area 硬边界，只保留轻收尾 padding |
| BioDetail 键盘附件补偿 | 键盘 / @面板出现时，正文滚动内容必须额外加 MarkdownToolbar、@动作条、@建议列表的 bottom clearance；附件栈变高时必须主动 scroll 当前正文，避免光标行被底部附件栈遮挡 |
| BioDetail 顶部保护 | 页面仍在标题/顶部 clearance 区域时，键盘或 @面板出现不得主动 `scrollTo`，避免标题被推到返回按钮下方 |
| BioDetail 工具栏命令化 | 传 `commandTargetRef` 后，`MarkdownToolbar` 必须调用 `applyMarkdownCommand`，禁止 RN selection 字符串切片 |
| BioDetail 选区格式不外溢 | B/I/S/code/highlight 在 active source block 内只允许插入真实 Markdown 文本标记；inactive 富文本 DOM 中才允许 `<strong>/<em>/<s>/<code>/<mark>` 标签。再次点击同类格式必须能删除外侧真实标记，禁止生成 `****文字****`、`~~~~文字~~~~`、`====文字====` 等重复包裹 |
| H 必须真实渲染 | H1-H6 全部支持；active block 用 `activateSourceBlock` 调 `blockToMarkdown()` 转为 `<p class="md-source-block">## 真实文本</p>`，`##` 是真实 DOM 文本可逐字删除；非 active block 渲染为 `<h1>-<h6>` 标签 |
| 当前块源码真实化 | P/DIV/H1-H6/BLOCKQUOTE/LI 进入编辑态必须统一变成纯 Markdown 文本 source block；`#`、`>`、`-`、`1.`、`**`、`*`、`~~`、`` ` ``、`==` 都必须是普通文本节点，可逐字符选择/删除；禁止用 marker span 或 CSS `::before/::after` 假显示 Markdown 标点 |
| 源码块生命周期 | 任何块进入编辑态前必须由 `blockToMarkdown` 同步其文本状态，禁止修改未激活的块；离开当前块必须触发 `deactivateSourceBlock` 按文本前缀重新解析成预览渲染，`## 标题` 可升为 H2，删除 `## ` 可降为 P，删除列表前缀可降为 P；显式 blur / 收起键盘必须调用 `exitSourceEditingMode(true)`，重置 `isComposing`，清掉 `.active-block` 并把当前 source block 全部渲染回富文本 |
| 块级嵌套源码渲染 | Blockquote ( `>` ) 与 List ( `-` / `1.` / `- [ ]` ) 在 active 状态下必须包含真实可编辑源码前缀；列表项前缀删除后离开块必须真正退出列表，不能在序列化时重新补回 |
| IME 保护机制 | 在 `compositionstart` 到 `compositionend` 期间，禁止触发 `autoSave` 或 `serializeBlock` 导致的 DOM 重绘，防止输入法候选框因 WebView 重渲染而消失 |
| 递归深度保护 | 禁止在 `contenteditable` 内部进行无限嵌套的 DOM 序列化；任何 `recursiveParse` 必须具备 `depthLimit`，超过 5 层嵌套强制截断 |
| 列表层级序列化 | 序列化列表时必须追踪 `indent-level`，确保每一层级的 `<li>` 对应正确的 `tab` 缩进字符；禁止将不同层级的列表混入同一 `ul` 节点 |
| Enter 续行规则 | 列表项末尾回车 → 新建同级 LI（task-item 继承 `task-item` class）；空列表项回车 → 退出列表变 `<p>`；引用内回车 → 新建 `<blockquote>`；空引用回车 → 退出引用变 `<p>`。WebView `keydown` 完全接管 Enter，不依赖浏览器默认行为 |
| 高亮 `==text==` | `inlineMarkdownToHtml` 解析 `==text==` → `<mark>`；`inlineNodeToMarkdown` 序列化 `MARK` → `==text==`；源码块内工具栏直接插入/删除真实 `==` 文本；工具栏通过 `toggleHighlight` 命令调用 `applyInlineFormat("mark", "hiliteColor")` |
| 打勾列表 `- [ ] / - [x]` | `collectList` 解析 `- [ ] / - [x]` → `<li class="task-item" data-checked="false/true">`；序列化检测 `task-item` class 输出 `- [ ] / - [x]` 前缀；active source block 显示真实 `- [ ]`/`- [x]` 前缀；点击 checkbox 区域切换 `data-checked` + `task-checked` class；`toggleTaskList` 命令在源码态修改文本前缀 |
| 缩进命令 | `indentBlock` / `outdentBlock` 通过 `document.execCommand("indent"/"outdent")` 实现；工具栏按钮通过 `action` type 派发 |
| inline 格式重复点击 | B/I/S/code/highlight 选区若已完整处在同类格式内，再点同一按钮必须取消该格式；无论 iOS 把选区边界放在源码标点内侧、外侧还是正文中，都必须按文本上下文删除同一组真实标点；禁止生成 `****文字****`、`~~~~文字~~~~`、`====文字====` 等重复包裹 |
| 第三方键盘隐藏兜底 | 第三方输入法收起键盘可能不触发 WebView `blur` / `compositionend`；`KeyboardMarkdownAccessory` 必须在 `keyboardVisible: true → false` 时调用 `commandTargetRef.current.exitMarkdownEditing()`，WebView 也必须用 `visualViewport.resize` 兜底调用 `exitSourceEditingMode(true)` |
| 滚动不退出编辑 | BioDetail 外层 `ScrollView keyboardDismissMode="none"`；普通滚动不得让编辑器失焦；用户显式收起键盘 / `blur` 时必须退出当前 Markdown 源码态并完整渲染当前块 |
| DayRecord 复用文档编辑器 | DayRecord 编辑态使用 `ThoughtDocumentEditor`，与 BioDetail 共用 WebView contenteditable、@mention、MarkdownToolbar 命令桥；只读预览可用 `markdownToStyledChildren(..., "none", true)` |
| DayRecord 附件栈根层承载 | DayRecord 的 MarkdownToolbar / MentionAssistPanel 必须通过 `DaseinViewContent` 根层 host 渲染在当下页 `ScrollView` 外，与 BioDetail 的页面根层附件栈同构；`DayRecordCard` 内部只能保留兜底 host，禁止在当下页实际使用卡片内绝对定位或流式 toolbar |
| Live Preview 有预算 | 超过 `MAX_STYLED_PREVIEW_CHARS=16000` 或 `MAX_STYLED_PREVIEW_LINES=260` 必须 plain input 降级 |
| @mention 搜索防抖 | 保留并导出 `MENTION_SEARCH_DEBOUNCE_MS`、`searchMentionCandidates(query)`、`mentionSearchSeqRef`、`mentionSearchTimerRef`；旧请求不得覆盖当前 query。白板导入搜索等跨模块入口必须复用 `searchMentionCandidates`，禁止各自重写一套搜索排序 |
| @mention 状态机集中 | BioDetail WebView 的 `mentionQueryChanged` / `activeLinkChanged` / `mentionCleared` 必须进入 `useMentionBridge`；禁止在页面组件或 `ThoughtDocumentEditor` 里重新散写搜索与清理状态 |
| @mention token 原子化 | 已完成/已渲染的 `.mention` 必须 `contenteditable=false` 且带 `data-title/data-raw`；只允许 token 本身变蓝，用户在 token 前后输入文字不得进入同一个 span |
| @mention offset 同源 | WebView 内 @token 检测必须使用与 `getSelectionOffsets()` 同源的 `Range.toString()` 文本；禁止用 `innerText` 搭配 Range offset，避免段落/列表位置偏移导致候选面板不出现 |
| @mention 双态分离 | WebView 必须先用 DOM 判断光标/点击是否在已完成 `.mention` 原子 token 上，命中则只上报 `activeLinkChanged`；普通文本中的 `@query` 才上报 `mentionQueryChanged`，避免已完成链接和正在输入的候选态互相污染 |
| @mention 光标命中 | WebView 扫描普通 `@query` 时必须排除已完成 `.mention` 内部的 `@`；只有折叠光标落在原子 token 上才显示跳转态，普通文字前后不得误触发 |
| @mention 块边界 | 普通 `@query` 只能在当前 Markdown 块内扫描；段落、引用、列表项、图片等块之间可连续复制，但不得被同一个 @token 吃进去 |
| @mention 边缘不继承 | 已完成 `.mention` 的跳转态不得用全局 text offset 的 include-edge 判断；下一块开头即使 offset 紧贴上一块 token，也必须清掉上一块 @状态 |
| @mention 点击落点 | 点击已完成 `.mention` 或当前活动 `@query` 必须阻止 WebView 默认 selection 跳块；完成态必须在 `touchstart/pointerdown` 阶段阻止默认触摸选择，用 no-scroll focus 和同块可编辑文本落点承接 caret，输入态用当前块 DOM Range 折叠到 query 末尾 |
| @mention 选择后收尾 | 选择候选 / 新建后必须立即关闭 MentionAssistPanel；WebView 的普通 `@query` 检测结果必须携带当前块内 DOM Range，并用该 Range 原地替换 `@query`；禁止用全局 offset 重新选中或回找光标 |
| @mention 中文 IME 兜底 | BioDetail WebView 除 `input/selectionchange` 外，必须在 `compositionend`、`keyup`、`mouseup/touchend` 后刷新 mention 状态，避免中文输入法组合态结束后候选面板不出现 |
| @mention 精确命中即跳转态 | 光标在 `@标题` 末尾时，如果 `searchNodes(query)` 精确命中，RN 桥层必须设置结构化 `activeLinkNode` 与兼容字段 `activeLink`；同时保留 `suggestions/groupedSuggestions`，不能因为一个精确命中就隐藏其它类型候选 |
| @mention 点击可跳转态 | WebView 渲染出的 `.mention` 文本点击后必须上报 `activeLinkChanged`；不能只依赖键盘输入过程触发 |
| @mention 完成态立即跳转 | 点击已完成蓝色 `.mention` 后，桥层必须立即生成 `jump` toolbarContent；禁止先进入 `create` 中间态再等搜索回填，否则会误显示新建并触发附件栈抖动 |
| @mention 完成态面板互斥 | 点击已完成蓝色 `.mention` 只允许显示「跳转到」动作；不得再显示上方想法/实体/规划候选列表，也不得显示新建想法/新建实体。候选和新建只属于正在输入的普通 `@query` |
| @mention 输入态精确跳转 | 普通手输 `@query` 只有 DB 精确命中时才进入 `jump`；未命中时继续显示新建入口，禁止把所有搜索完成的 query 都当成可跳转节点 |
| @mention 不被布局抖动误清 | `emitMentionState` 必须先确认 selection 在 editor 内；父级滚动/键盘布局导致 selection 暂时丢失时，不允许发 `mentionCleared` |
| @mention 清理必须带语义 | WebView 只在明确离开 @token 时发 `mentionCleared`，payload reason 为 `cursor-outside-token`；`selection-unavailable` / `layout-jitter` 等布局原因必须被 `useMentionBridge` 忽略 |
| @mention 面板一体化 | 搜索结果和新建/跳转动作必须在同一个 assist panel 中；动作条作为 suggestions footer，禁止再做第二条 `keyboardToolbar` 挤在 MarkdownToolbar 上方 |
| @mention 面板层级隔离 | `MentionAssistPanel` 与 `KeyboardMarkdownAccessory` 必须分别包在独立 host；@动作条 host 层级高于 MarkdownToolbar，并保留真实底部间隔，避免 Toolbar BlurView 视觉压住新建/跳转行 |
| @mention 面板不挤布局 | MarkdownToolbar 保持原来的底部正常布局；`MentionAssistPanel` 必须放进全屏绝对 `mentionAssistOverlay`，并用实测 toolbar 高度贴在工具栏上方，不能让 @面板参与页面纵向布局，否则面板出现会压缩 `ScrollView` 视口并造成正文自动下滑 |
| @mention 跳转条贴合 | 已完成 @节点的“跳转到”动作条必须保持轻量高度，并贴合 MarkdownToolbar 顶部；动作条和工具栏之间不得露出正文缝隙 |
| @mention 点击不推页 | 点击/触碰已完成 `.mention` 或当前活动 `@query` 必须在 `touchstart/pointerdown` 阶段标记 `suppressAccessoryAutoScroll`，只允许显示跳转/候选面板，不允许触发附件栈主动 `scrollTo` 或布局占位把页面内容整体下推；正常键入 @ 时仍保留必要避让 |
| @mention 面板锁定滚动 | 已有 @节点点击触发“跳转到”面板时，`useEditorAccessoryStack` 必须锁住点击前的 ScrollView offset；面板出现、测量高度变化或 toolbar clearance 回写不得带动正文上滑；被 suppress 的 @面板不得计入正文 bottom padding，期间任何系统滚动事件必须立即回滚到锁定 offset |
| @mention 跳转用结构化节点 | `MentionAssistPanel` 点击“跳转到”时优先传 `activeLinkNode`，`handleJumpToEntity` 直接按 `{id,type,subtype,title}` 水合跳转；只有 legacy 字符串才允许二次 `searchNodes(title)` |
| BioDetail 附件栈集中 | MarkdownToolbar、@动作条、@建议列表的 bottom clearance 与主动 scroll 只允许由 `useEditorAccessoryStack` 计算；`BioDetailBody` 只消费结果 |
| BioDetail 附件栈实测 | `useEditorAccessoryStack` 必须用 `onLayout` 实测 `MentionAssistPanel` 与 MarkdownToolbar 高度；常量只作为初次布局 fallback，禁止只靠固定高度猜测遮挡 |
| 图片长按删除闭环 | `.image-block` 点击打开预览，长按必须上报 `imageLongPressed` 并由宿主确认删除；底部 `thoughts.images` 缩略图也必须支持长按删除确认；两类当前内容图片的删除确认弹出前都必须 blur WebView + `Keyboard.dismiss()`，禁止键盘留在确认弹窗后面 |
| 图片预览统一 | BioDetail 文中图片与底部图片预览必须复用 `src/shared/components/ui/ZoomableImagePreviewModal.js`：点击打开、双指缩放/拖动、点空白处关闭；文中图片必须优先使用 WebView 解析后的 `displayUri` 预览，保留原始 `uri` 用于删除和 Markdown 回写，禁止回退到黑屏 `source={string}` 独立预览；图片预览是查看态，打开前必须 blur WebView 并 `Keyboard.dismiss()`，关闭预览不得主动 focus 编辑器或呼出键盘 |
| 创建后清除 mentionState | `handleCreateNewThought/Entity` 完成后必须 `setMentionState(null)` |
| BioDetail 保存 owns 双链同步 | `useBioEditor.saveNow` 保存成功后必须集中调用 `syncMentionLinks(id, sourceType, content)`；外部 `onSave` 可额外刷新页面，但不能成为 @双链唯一同步点 |
| DB mention 解析统一 | `syncMentionLinks` 必须使用 `shared/database/mentionParser.extractMentionTitles`；支持中文标点边界和 `@[[标题]]`，禁止直接 `/@([^\s@]+)/` |
| @跳转必须真导航 | `handleJumpToEntity` 覆盖 thought/item/plan/stage/category；plan/stage/category 不能只 Alert，必须水合后跳到 Schedule/Whiteboard |
| @mention 新建实体归仓库未分类 | 新 item 写 `cat_warehouse_uncategorized` 且记录 `uncategorized_since`，禁止写 `NULL` |
| Markdown 工具栏走共享键盘附件 | 双端分叉收口到 `KeyboardMarkdownAccessory`，页面不得各写一套平台分支 |
| 输入桥分层 | `.shared.js` 组装工具栏和可见性；宿主包装只在 `.ios.js` / `.android.js` |
| 页面轻平台差异走 capability | `BioDetailScreen` / `DayRecordCard` / `SearchOverlay` 禁止本地写业务性 `Platform.OS` |
| Markdown 文本块禁止 Bounceable | BioDetail 正文点击交给原生 selection；图片点击仍可上报宿主预览 |
| 工具栏混合图标库 | `ToolbarButton` 通过 `item.iconFamily === "mci"` 分派 `MaterialCommunityIcons`，否则走 `Ionicons`；italic 用 MCI `format-italic`、highlight 用 MCI `format-color-highlight`；`iconSize` 默认 18，`iconStyle` 支持逐项微调 |
| MCI 图标基线对齐 | MaterialCommunityIcons 视觉重心比 Ionicons/文字标签偏高，必须加 `iconStyle: { marginTop: 3 }` 下压对齐；Android `btn` 为 `32×32`，iOS 为 `minWidth:40 / h:36 + paddingHorizontal:8`，这是合理的平台尺寸差异 |
| 高亮视觉：平面荧光黄 | `mark` CSS 只用 `background: rgba(255, 214, 10, 0.30)` + `border-radius: 4px` + `padding: 1px 3px`；禁止加 `border-bottom`（会产生立体感）；工具栏图标保持黑白 `#3C3C43`，正文高亮保持荧光黄 |

## 修改门禁

| 改动 | 必跑 |
|---|---|
| `src/engines/thought-template/` 任意修改 | `npm run audit:live-preview-edit` |
| 工具栏 / 键盘附件 / 平台桥 | `npm run audit:platform-capabilities && npm run audit:android-surface` |
| DayRecord 编辑面 | `npm run audit:day-record-submit && npm run audit:day-record-empty-close` |

## 交叉引用

| 场景 | 参照 |
|---|---|
| BioDetail 页面 UI 布局 | `mod-thought-editor` |
| @提及后的链接同步 | `eng-relationship-graph` |
| UI 颜色/字体 | `sys-ui-design` |
| @mention 新建实体位置 | `../mod-warehouse/resources/category-hierarchy.md` |
| 键盘附件 Android / iOS 分层 | `sys-platform-layering` |

## 核查清单

- [ ] `engines/thought-template/` 没有 import `@features/`？
- [ ] BioDetail 仍只挂一个 `ThoughtDocumentEditor`？
- [ ] DayRecord 编辑态是否仍复用 `ThoughtDocumentEditor`，并把 MarkdownToolbar / MentionAssistPanel 交给页面根层 host，而不是另写半套 TextInput 工具栏或卡片内局部定位？
- [ ] @mention 搜索防抖、清理 timer、丢弃旧请求？
- [ ] MarkdownToolbar 是否用 `valueRef/selectionRef` 保持按钮回调稳定？
- [ ] 工具栏是否统一走 `KeyboardMarkdownAccessory`？
- [ ] `npm run audit:live-preview-edit` 通过？
