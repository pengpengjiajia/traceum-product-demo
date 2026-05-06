# LiveMarkdownEditor 与 @mention

## LiveMarkdownEditor API

```js
const LiveMarkdownEditor = ({
  value,
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  onPreviewImage,
  showStyledPreview,
})
```

## 使用边界

- LiveMarkdownEditor 继续服务 DiaryEditor 等轻量连续 Markdown 输入场景。
- DayRecord 编辑态改用 `ThoughtDocumentEditor`，复用想法模板的 WebView 文档编辑、@mention 与 MarkdownToolbar 命令桥。
- DayRecord 的 Markdown 效果只能在只读预览态出现。
- 日记没有标题层：数据库标题由日期承担，面板只显示正文。
- 需要标题真实放大和精确光标时，使用 `ThoughtDocumentEditor`。

## Markdown block 原则

- block 是标题、段落、列表、引用、代码块、图片等语义块，不是文本行。
- TextInput 场景优先保证原生光标、选区、回车、退格、中文 IME。
- H/B/I/S 快捷键插入的源码语法直接保留在文本中。
- 正文图片 `contentFit="contain"`，禁止裁切。

## 性能预算

- 只有正文 `<= 16000` 字且 `<= 260` 行时，允许生成 styled JSX。
- 超过预算必须降级为 plain `TextInput`。
- 禁止对几 MB 正文每次输入全量 `split/map/regex`。

## AutocompleteInput API

```js
const AutocompleteInput = ({
  value,
  onChangeText,
  onLinkCreated,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  ignoreTitle,
  styledChildren,
})
```

## mentionState 协议

```js
{
  showSuggestions: bool,
  query: string,
  suggestions: [],
  groupedSuggestions: {},
  activeLink: string | null,
  activeLinkNode: { id, title, type, subtype } | null,
}
```

## @mention 三态

| 状态 | 条件 | 展示 |
|---|---|---|
| 有匹配 | `showSuggestions && suggestions.length > 0` | 按类型分组建议 |
| 无匹配 | `showSuggestions && suggestions.length === 0` | 直接展示“新建想法 / 新建实体”，不显示空状态文字 |
| 已有链接 | `activeLink !== null` | 展示“跳转到: 标题” |

## 宿主复用

- `MentionAssistPanel` 是引擎级共享 @ 面板，BioDetail 可用默认视觉，当下 DayRecord 必须用 `variant="compact"` 嵌入当前白色日记卡片语境。
- `useMentionActions` 是轻量宿主动作 hook：选择候选、新建想法、新建实体、跳转 thought/item/plan/stage/category 都在这里复用；宿主只传 `mentionState`、`methodsRef`、`navigation` 和可选 `onBeforeNavigate`。
- `ThoughtDocumentEditor` / `LiveMarkdownEditor` 必须对外暴露 `applyMarkdownCommand`；DayRecord 的 `KeyboardMarkdownAccessory` 必须传 `commandTargetRef={methodsRef}`，禁止退回工具栏 fallback 字符串编辑导致点击工具栏 blur、退键盘或命令丢失。
- DayRecord 复用 @ 面板和动作 hook 时，保存仍由 `useDayRecordDiaryState.saveNow` 负责；跳转前可调用 `onBeforeNavigate` 刷新当天日记，但禁止改走 BioDetail 的标题、迭代、标签或图片保存链路。

## 数据库校验

- WebView 只能上报光标位于 `@xxx` 文本内的候选标题。
- RN 桥层必须用 `searchNodes(title)` 精确匹配后设置结构化 `activeLinkNode`，`activeLink` 只作为兼容标题字段。
- 已完成 `.mention` 由 DOM 原子 token 识别并上报 `activeLinkChanged`；正在输入的普通 `@query` 才走文本 token 检测和 `mentionQueryChanged`。
- 普通 `@query` 检测必须排除已完成 `.mention` 内部的 `@`；只有折叠光标真正落在原子 token 上才进入“跳转到”状态。
- 普通 `@query` 只能在当前 Markdown 块内检测；跨块复制保持可用，但下一段、引用块、列表项或图片后的文字不能被并入同一个 query。
- 已完成 `.mention` 不得用全局 text offset 的 include-edge 判断跳转态；下一块开头必须清除上一块 @状态，只允许 DOM token 命中或刚点击 token 的同块右侧落点保持跳转。
- 点击已完成 `.mention` 或当前活动 `@query` 时必须阻止默认 selection 跳块；完成态用同块可编辑文本落点承接 caret，输入态用当前块 DOM Range 折叠到 query 末尾，再上报对应跳转/候选态。
- 点击/触碰 `.mention` 或当前活动 `@query` 触发面板时必须在 `touchstart/pointerdown` 阶段先带上 `suppressAccessoryAutoScroll`，防止 `touchend/selectionchange` 先触发附件栈主动 `scrollTo` 把页面整体下推；正常键入 @ 时不带该标记。
- 选择候选或新建节点后必须先关闭 `mentionState`；WebView 的普通 `@query` 检测结果必须携带当前块内 DOM Range，并用该 Range 原地替换 `@query`，避免全局 offset 回找导致光标跳到下一块、建议/跳转面板残留和页面自动下滑。
- 光标位于 `@标题` 末尾但还没输入空格时，仍按精确命中处理为 `activeLink`，但不能隐藏其它类型候选；应同时保留 `suggestions/groupedSuggestions`。
- WebView mention 识别必须按中文/英文标点与空白作为边界；点击已渲染的 `.mention` 文本必须主动上报 `activeLinkChanged`。
- 已完成/已渲染 `.mention` 必须是不可编辑原子 token；如果用户在 token 前输入文字，文字必须留在 token 外侧并保持正文颜色。
- WebView 检测 `@query` 时禁止混用 `innerText` 与 Range offset；否则在段落/列表/图片之后输入 `@词` 容易无法出现候选面板。
- 中文 IME 场景必须在 `compositionend` 后刷新 mention 状态；只依赖 `input` 容易出现组合态结束后没有候选面板。
- `searchNodes` 必须先返回跨类型候选，再排序截取；禁止先被 DB `LIMIT 20` 截断，导致实体、目标、阶段、项目、行动或分类候选消失。
- DB 同步使用 `shared/database/mentionParser.extractMentionTitles`，支持普通 `@标题`，也支持有明确边界的 `@[标题]` / `@[[标题]]`。
- 无精确匹配时回到新建入口。
- 旧请求必须用 `mentionSeqRef` 丢弃。

## Smart Backspace

删除 `@链接` 时整体删除该链接文本，避免留下半截 mention。
