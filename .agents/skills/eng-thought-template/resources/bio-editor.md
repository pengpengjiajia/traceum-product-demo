# useBioEditor 状态机

## API

```js
const editor = useBioEditor({
  bioItem,
  onSave,
  onDelete,
  linkedEntity,
  defaultTitle,
  defaultContent,
  navigation,
})
```

## 核心能力

- Auto-Save：debounce 1.5s，走 `saveNowRef` + Ref-Sync。
- Undo / Redo：200 步栈，`isUndoRedoActionRef` 防止 undo 本身入栈。
- 列表自动续号：`resolveMarkdownNewlineEdit(oldText,nextText,selectionBefore)` 返回新文本与新光标。
- 种植：`plantAs(type)` 将想法转为行动 / 项目 / 目标。
- 迭代：当前版本归档到 `thought_logs`，编辑区清空。
- MiniGraph：`getNodeWithConnections` 构建子图谱。
- 想法标签：`tag_label` 是标签名，`color` 是标签颜色；保存 payload 必须同时带 `tag_label/tagLabel`。

## Ref-Sync

- `saveNowRef` / `contentRef` / `thoughtTagLabelRef` 确保 cleanup、timer、beforeRemove 使用最新值。
- 禁止只保存 `color` 而丢 `tag_label`。
- `mentionSourceTypeRef` 是 @ 双链保存源类型真相；`saveNow` 保存成功后必须集中调用 `syncMentionLinks(id, sourceType, content)`。
- 外部 `onSave` 只作为业务刷新/特殊表保存扩展，不能成为 BioDetail @ 双链唯一同步点。

## 回车续行

- `- ` / `1. ` / `- [ ] ` / `> ` 的续行只有一个真相源：`newlineContinuation.resolveMarkdownNewlineEdit(...)`。
- 仅在 `diff === "\n"` 且后缀完全匹配时触发，避免中文 IME 误触发。
- BioDetail 连续编辑由 `useBioEditor` 消费，禁止在页面层复制局部续行逻辑。

## 横向滚动压制

横向 `ScrollView` 内的 `Bounceable` / `Pressable` 必须用滚动锁阻断误触：

```jsx
const isScrollingRef = useRef(false);

const handlePress = () => {
  if (isScrollingRef.current) return;
};

<ScrollView
  horizontal
  onScrollBeginDrag={() => { isScrollingRef.current = true; }}
  onScrollEndDrag={() => {
    setTimeout(() => { isScrollingRef.current = false; }, 150);
  }}
  onMomentumScrollEnd={() => { isScrollingRef.current = false; }}
>
  <Bounceable onPress={handlePress} />
</ScrollView>
```

## 标签语义

- `thoughtTagLabel` 是语义身份。
- `thoughtColor` 只是标签颜色。
- 修改标签保存链路时必须确认 `tag_label` 没被退化成灵魂色。
