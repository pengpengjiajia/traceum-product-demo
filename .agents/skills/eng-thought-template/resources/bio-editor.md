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
- 建立规划：`plantAs(type)` 保存当前想法并把最新 title/content/images 作为 draft 交给规划全景；真正创建行动 / 项目 / 目标发生在规划详情确认页。
- 迭代：当前版本归档到 `thought_logs`，编辑区清空。
- MiniGraph：`getNodeWithConnections` 构建子图谱。
- 想法标签：`tag_label` 是标签名，`color` 是标签颜色；保存 payload 必须同时带 `tag_label/tagLabel`。

## Ref-Sync

- `saveNowRef` / `contentRef` / `thoughtTagLabelRef` 确保 cleanup、timer、beforeRemove 使用最新值。
- 禁止只保存 `color` 而丢 `tag_label`。
- `mentionSourceTypeRef` 是 @ 双链保存源类型真相；`saveNow` 保存成功后必须集中调用 `syncMentionLinks(id, sourceType, content)`。
- 外部 `onSave` 只作为业务刷新/特殊表保存扩展，不能成为 BioDetail @ 双链唯一同步点。

## 建立规划合同

- “建立规划”是右上角入口名和弹层标题，不加省略号；弹层只显示「行动 / 项目 / 长期目标」三行文字选择，不加额外图标。
- `plantAs(type)` 只负责读取最新 `titleRef/contentRef/imagesRef/liveIdRef`、保存源想法、并导航到 `PlanPanorama` 携带 `planningDraft`；禁止在 `useBioEditor` 内直接 `insertPlan` 或 `createPlantLink`。
- 新规划必须在 `SchedulePlanDetail` 新建确认页确认后才创建。创建时写 `plans.root_thought_id = sourceThoughtId`，同时写 `links` 的 `link_origin='plant'`，方向为 `thought -> goal/project/habit`。
- 源想法仍是独立数据。后续编辑或删除新规划，不得修改、清空、软删或硬删源想法。
- 行动 / 项目 / 长期目标三种入口都走同一套建立规划合同；区别只在 `plans.type`。
- 建立规划读取最新编辑态必须走 `titleRef/contentRef/imagesRef/liveIdRef`，禁止用可能滞后的闭包 state 当复制源。
- 取消或返回规划新建确认页必须不创建 `plans` 和 `plant` 链接。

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
