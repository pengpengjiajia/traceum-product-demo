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

- LiveMarkdownEditor 继续服务 DiaryEditor / DayRecord 等轻量连续 Markdown 输入场景。
- DayRecord 编辑态传 `showStyledPreview={false}`，保持单一原生输入面。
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
}
```

## @mention 三态

| 状态 | 条件 | 展示 |
|---|---|---|
| 有匹配 | `showSuggestions && suggestions.length > 0` | 按类型分组建议 |
| 无匹配 | `showSuggestions && suggestions.length === 0` | 直接展示“新建想法 / 新建实体”，不显示空状态文字 |
| 已有链接 | `activeLink !== null` | 展示“跳转到: 标题” |

## 数据库校验

- WebView 只能上报光标位于 `@xxx` 文本内的候选标题。
- RN 桥层必须用 `searchNodes(title)` 精确匹配后才设置 `activeLink`。
- 光标位于 `@标题` 末尾但还没输入空格时，仍按精确命中处理为 `activeLink`，但不能隐藏其它类型候选；应同时保留 `suggestions/groupedSuggestions`。
- WebView mention 识别必须按中文/英文标点与空白作为边界；点击已渲染的 `.mention` 文本必须主动上报 `activeLinkChanged`。
- DB 同步使用 `shared/database/mentionParser.extractMentionTitles`，支持普通 `@标题`，也支持有明确边界的 `@[标题]` / `@[[标题]]`。
- 无精确匹配时回到新建入口。
- 旧请求必须用 `mentionSeqRef` 丢弃。

## Smart Backspace

删除 `@链接` 时整体删除该链接文本，避免留下半截 mention。
