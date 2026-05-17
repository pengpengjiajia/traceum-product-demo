# 保存、空内容与刷新

## 空内容判定

保存前必须判断内容是否有意义，而不是只判断字符串是否非空。

- 禁止把 `trim().length > 0` 当作最终落库标准。
- 纯 Markdown scaffold，如 `##`、`- [ ]`、`1.`、`---`、单独 `>`，必须视为空。
- 想法/日记统一走 `hasMeaningfulMarkdownContent(...)`。
- “空内容关闭不落库”和“已有记录被清空后删除/回收”必须使用同一判定。

## Save-on-Back

想法和实体共享同一个保存时机：页面移除前必须先保存。native-stack 下的 BioDetail 用 `usePreventRemove` 拦截移除，保存完成后再放行原 action；其它普通栈页面可继续由 `beforeRemove` 触发保存。

```text
BioDetailScreen
  useBioEditor 初始化 state + ref
  usePreventRemove -> saveNow() -> dispatch 原返回 action
    new  -> insertThought(...) -> syncMentionLinks(...)
    old  -> updateThought(...) -> syncMentionLinks(...)

AddItemScreen
  route.params: item / categoryId / onSave
  state + ref
  beforeRemove -> saveData()
    new -> onSave(newItem) -> insertItem(...)
    old -> onSave(updatedItem) -> updateItem(...)
```

## Ref-Sync

`saveNow` / `saveData` 注册进 navigation listener 后，闭包不会自动更新。保存函数必须读取 ref。

```js
const [title, setTitle] = useState("");
const titleRef = useRef(title);
titleRef.current = title;

const saveNow = useCallback(async () => {
  await updateThought(id, titleRef.current);
}, []);
```

## 显式提交 vs cleanup

- 显式点击“完成/提交”成功后，卸载 cleanup 只能跳过或兜底。
- cleanup 的职责是防异常离场丢数据，不是重放正常提交流程。
- 否则会造成双写、双刷新、键盘/焦点闪动、旧 id / 新 id 状态错位。

## Focus Refresh

返回列表页时必须同时刷新主列表和当前分类/Tab 子内容。

```text
focus
  loadThoughts()
  loadPlans()
  loadDiaries()
  if current custom tab:
    loadTabContent(activeDrawerTabRef.current)
```

`activeDrawerTab` 必须用 ref 镜像同步，避免 focus listener 读旧 state。
