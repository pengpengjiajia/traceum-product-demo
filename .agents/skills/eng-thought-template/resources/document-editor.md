# BioDetail 文档编辑器

## ThoughtDocumentEditor API

```js
const ThoughtDocumentEditor = ({
  value,
  onChangeText,
  onMentionStateChange,
  onSelectionStateChange,
  methodsRef,
  onPreviewImage,
  placeholder,
  autoFocus,
})
```

## 当前底座

- BioDetail 只挂一个 `ThoughtDocumentEditor`。
- 编辑器内部是 `contenteditable` 文档：点击哪里，浏览器原生 selection 就落在哪里。
- Markdown 保存格式不变：DOM 序列化回 Markdown，`useBioEditor` 保存 `thoughts.content` 并同步 @mention links。
- 工具栏在 BioDetail 走 command mode：`H/B/I/S/列表/引用/分割线/@/图片/STT` 发送 `applyMarkdownCommand`。
- 当前块显示源码标记；非当前块按阅读样式渲染。
- 手输 `## `、`- `、`1. `、`---` 后由内核转换为对应块。
- 已完成的 `@mention` 在 DOM 中是 `contenteditable=false` 原子 token，带 `data-title/data-raw`；只 token 变蓝，前后输入的普通文字不得进入同一个 span。
- @query 检测必须与 `getSelectionOffsets()` 使用同一套 `Range.toString()` 文本，避免 `innerText` 与 Range offset 不一致导致候选面板不出现。
- @mention 状态分两路：DOM 命中 `.mention` 原子 token 时只上报跳转态；普通文本 `@query` 才上报候选态，并在 `compositionend` 后刷新以覆盖中文输入法。

## 图片合同

- 文中图片是内容块：`![](...)` 渲染为完整 `contain / auto height` 图片。
- 点击图片上报宿主预览；删除由宿主 preview modal 删除对应 Markdown。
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
