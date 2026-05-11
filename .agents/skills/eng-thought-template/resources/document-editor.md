# ThoughtDocumentEditor 文档编辑器

## ThoughtDocumentEditor API

```js
const ThoughtDocumentEditor = ({
  value,
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  onPreviewImage,
  onRequestDeleteImage,
  placeholder,
  autoFocus,
})
```

## 当前底座

- BioDetail 只挂一个 `ThoughtDocumentEditor`；DayRecord 内联日记也复用同一编辑内核，只替换宿主保存链路与 compact @面板。
- 编辑器内部是 `contenteditable` 文档：点击哪里，浏览器原生 selection 就落在哪里。
- Markdown 保存格式不变：DOM 序列化回 Markdown，`useBioEditor` 保存 `thoughts.content` 并同步 @mention links。
- 空文档按删除键后，WebView 可能把根内容清成顶层 text/inline 节点；序列化和 input 事件前必须调用 `normalizeEditorRootBlocks()` 包回块级节点，确保后续输入继续进入 Markdown 保存输出。
- 工具栏在 BioDetail 走 command mode：`H/B/I/S/列表/引用/分割线/@/图片/STT` 发送 `applyMarkdownCommand`。
- 当前块显示纯 Markdown 源码；非当前块按阅读样式渲染。P/DIV/H1-H6/BLOCKQUOTE/LI 进入 active 状态时必须通过 `blockToMarkdown()` 变成 source block 文本，`#` / `-` / `1.` / `>` / `- [ ]` / `**` / `*` / `~~` / `` ` `` / `==` 都是 DOM 里的真实普通字符，允许逐字符选择/删除，禁止用 CSS `::before/::after` 或 marker span 假显示。
- 用户显式收起键盘或 WebView `blur` 时，必须调用 `exitSourceEditingMode(true)`：当前 source block 立即 `deactivateSourceBlock()` 渲染回富文本，`isComposing` 重置，`.active-block` 全部清除，并强制上报一次最新 Markdown。普通滚动仍不得让编辑器失焦。
- 第三方输入法可能只隐藏键盘、不触发 WebView `blur` 或 `compositionend`。共享 `KeyboardMarkdownAccessory` 必须监听 `keyboardVisible: true → false` 并调用 `commandTargetRef.current.exitMarkdownEditing()`；WebView 内还要保留 `visualViewport.resize` 兜底，键盘高度恢复时退出 source mode。
- 手输 `## `、`- `、`1. `、`---` 后由内核转换为对应块。
- B/I/S/code/highlight 工具栏在 active source block 内必须做文本级 wrap/toggle：有选区时包裹或移除两侧真实标记；无选区时插入成对标记并把 caret 放中间；禁止再使用装饰 span 假造 inline 源码标点。inactive DOM 中才允许 `<strong>/<em>/<s>/<code>/<mark>` 富文本标签，离开块时由 `inlineMarkdownToHtml()` 重新解析。
- 已完成的 `@mention` 在 DOM 中是 `contenteditable=false` 原子 token，带 `data-title/data-raw`；只 token 变蓝，前后输入的普通文字不得进入同一个 span。
- @query 检测必须与 `getSelectionOffsets()` 使用同一套 `Range.toString()` 文本，避免 `innerText` 与 Range offset 不一致导致候选面板不出现。
- @mention 状态分两路：DOM 命中 `.mention` 原子 token 时只上报跳转态；普通文本 `@query` 才上报候选态，并在 `compositionend` 后刷新以覆盖中文输入法。
- 点击已完成蓝色 `.mention` 后，RN 桥层必须立即显示 `跳转到`，不能先显示 `新建想法/新建实体` 的 create 中间态。
- 点击已完成蓝色 `.mention` 的完成态面板必须互斥：只显示 `跳转到`，不显示想法/实体/规划候选列表，也不显示新建入口；候选和新建只属于正在输入的普通 `@query`。
- 普通手输 `@query` 仍然只有精确命中 DB 节点时才显示 `跳转到`；未命中时显示新建入口。
- 已完成 `.mention` 的跳转态不能用全局 text offset 的 include-edge 兜底；块边界处下一段开头不得继承上一块 token。只允许 DOM 命中 `.mention` 或刚点击该 token 且 caret 仍在其同块右侧落点时保持跳转态。
- 普通 `@query` 检测结果必须携带当前块内 DOM Range；选择 @候选后只能用该 Range 原地替换 `@query` 并把 caret 折叠到 token 后空格，禁止再用全局 offset 选中或反查光标位置。
- 点击已完成 `.mention` 不能只 `setStartAfter(span)`；块尾 `contenteditable=false` 在 iOS WebView 可能把 selection 纠正到上一段。必须在 `touchstart/pointerdown` 阶段阻止默认触摸选择，用 no-scroll focus 插入/复用同块文本落点承接 caret，再上报跳转态；点击当前活动 `@query` 时用该 query 的当前块 DOM Range 折叠到末尾。
- 点击/触碰 `.mention` 或当前活动 `@query` 导致面板出现时，必须在 `touchstart/pointerdown` 阶段先标记 `suppressAccessoryAutoScroll`，避免后续 `touchend/selectionchange` 先触发无抑制的附件栈滚动；正常键入 @ 不带该标记。
- MarkdownToolbar 保持原来的底部正常布局；`MentionAssistPanel` 必须放进全屏绝对 overlay，并用实测 toolbar 高度贴在工具栏上方。@面板不能作为普通 View 插在 `ScrollView` 与 MarkdownToolbar 之间；点击已完成 @节点触发的 suppress 面板也不能计入 ScrollView bottom padding，面板与 toolbar 之间不保留额外空白或正文漏底，否则会触发视口重排或视觉断层。

## 图片合同

- 文中图片是内容块：`![](...)` 渲染为完整 `contain / auto height` 图片。
- 底部图片是 `thoughts.images` 附件缩略图；当前内容底部图片必须与文中图片一样支持点击预览、预览删除和长按删除确认，历史迭代图片只读。
- 点击图片上报宿主预览；长按图片必须上报 `imageLongPressed` 并由宿主弹出删除确认，确认后删除对应 Markdown。
- 长按删除确认弹出前必须先让 WebView 失焦并在宿主调用 `Keyboard.dismiss()`，确认弹窗后面不能保留系统键盘或 Markdown 工具栏输入态。底部图片长按也遵守同一规则。
- 图片点击/长按运行时独立在 `src/engines/thought-template/documentEditorImageRuntime.js`，只依赖 WebView 内的 `editor`、`post`、`getMarkdownRangeForBlock`；不要把这段逻辑重新塞回 HTML 主内核。
- preview modal 的删除按钮和长按删除必须复用同一套 Markdown range 元数据，不允许另写一套图片字符串匹配逻辑。
- `.image-block` 保持 `border-radius: 20px`、`overflow: hidden`、细边框。
- Markdown / `data-src` 保存持久化 `file://` 原始 URI；WebView `<img src>` 可使用 `data:image/...;base64` 显示源。
- 禁止把 base64 写回 Markdown 正文或数据库。

## 禁止恢复

- Markdown renderer + TextInput 双态。
- 透明 overlay。
- 多 TextInput。
- 按行 / 按块拆输入器。
- RN 页面层自行映射字符坐标。

这些方案会破坏 selection、回车、跨块复制和中文 IME。

## 光标和键盘

- BioDetail 外层 `ScrollView keyboardDismissMode="none"`。
- 键盘隐藏只隐藏 toolbar，不退出编辑。
- WebView 必须 `hideKeyboardAccessoryView={true}`，避免 iOS 系统附件栏夹在自定义工具栏和键盘之间。
- 正文保存 `READING.body` 字号/字重；`contenteditable` 的 edit line height 可单独略紧，避免 iOS 光标过高。
