# MarkdownToolbar 与平台键盘附件

## MarkdownToolbar API

```js
const MarkdownToolbar = ({
  value,
  selection,
  onChangeText,
  onSelectionUpdate,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onPickImage,
  onPickBottomImage,
  commandTargetRef,
  onDismissKeyboard,
})
```

## 按钮分组

```text
[撤销|重做] | [H B I S] | [• 1.] | [❝ </> @ ─ 🖼️ 🎙]        [⌄ 固定收键盘]
```

## 局部微调防扩散

- 调整单个按钮时，优先只改 `toolbarConfig.js`、`MarkdownToolbar.js` 命令映射、目标编辑器命令。
- 禁止因为一个快捷键问题改动整条工具栏高度、背景、阴影、横向 `ScrollView` 或固定右侧收键盘按钮。
- H/B/I/S、列表、引用、code、@、分割线、图片、STT、收键盘互不隐式耦合。

## 图片插入

- 文中插入：写入 Markdown `![](...)`。
- 底部插入：写入宿主 `images` 数组。
- 同时提供 `onPickImage + onPickBottomImage` 时，图片按钮先弹出“文中插入 / 底部插入”选择。
- `KeyboardMarkdownAccessory.shared.js` 只透传回调，不写页面保存逻辑。

## 键盘附件合同

- 页面统一 import `@shared/components/ui/KeyboardMarkdownAccessory`。
- iOS：`InputAccessoryView`。
- Android：键盘上方回退工具栏。
- 对多行内联宿主（例如 DayRecord）若原生 `InputAccessoryView` 链路不稳定，可通过 `preferNativeAccessory={false}` 明确走共享可见 fallback；仍必须统一使用 `KeyboardMarkdownAccessory`，不能在页面里手写第二套 toolbar。
- DayRecord 在当下页内使用时，fallback toolbar 必须由 `DaseinViewContent` 页面根层 host 承载，不能留在日记卡片或父级 `ScrollView removeClippedSubviews` 内部；`DayRecordCard` 只通过 `onAccessoryStateChange` 上报工具栏/@面板元素和键盘 bottom。
- 工具条右侧固定收起键盘 icon，不进入横向 `ScrollView`。
- `DiaryEditorScreen`、`DayRecordCard`、`BioDetail` 禁止各写一套平台分叉。
- 输入桥真相在 `KeyboardMarkdownAccessory.shared.js`。
- 宿主差异只允许停在 `KeyboardMarkdownAccessory.ios.js` / `.android.js`。
- 页面若需要 `KeyboardAvoidingView` 或 header padding，必须读取 `@shared/platform/platformCapabilities`。

## 性能合同

- `MarkdownToolbar` 按钮组件 memo 化。
- 格式化动作读取 `valueRef / selectionRef`，不让整排按钮随每次输入重建闭包。
- 工具条挂载、键盘显示、退出语音面板、退出标题选择后必须 `scrollTo({x:0})`。

## 格式化模式

- `wrap`：包裹选区或插入空对。
- `prefix`：行首插入/切换前缀。
- `insert`：在光标处插入文本。

BioDetail 传 `commandTargetRef.current.applyMarkdownCommand` 后，工具栏必须优先发送命令；没有 `commandTargetRef` 时保留 TextInput 字符串编辑逻辑。

## STT

- `expo-speech-recognition` 安全导入，未构建时降级。
- 语言 `zh-CN`，实时识别 + 脉冲动画。
- 确认后在快照光标位置插入。
- STT 逻辑收口在 `useSpeechToText.js`；按钮和标题配置收口在 `toolbarConfig.js`。
