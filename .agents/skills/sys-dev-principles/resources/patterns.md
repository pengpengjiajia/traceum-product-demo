# 编码模式库

## 🔴 Ref-Sync 模式（已验证铁律）

**当 Hook 回调需读取最新 state 但不能加依赖时，用 Ref 镜像同步。**

```javascript
const [value, setValue] = useState(initial);
const valueRef = useRef(value);
valueRef.current = value; // ← 每次渲染后同步

// 在 PanResponder/useMemo([]) 中读 ref 而非闭包 state
const gesture = useMemo(() =>
    Gesture.Pinch().onUpdate(() => {
        const current = valueRef.current; // ✅ 永远最新
    }),
[]);
```

**已有范例**：`TimeRiver.js` 的 `activeDaysRef`、`TidalFlowSection.js` 的 `isDraggingPointer`

## Ref-Bridge 模式（时序死区）

**当 Hook 需要一个在组件下方才定义的函数时**：

```javascript
const loadDataRef = useRef(() => {}); // 1️⃣ 先声明
const hook = useMyHook((...args) => loadDataRef.current(...args)); // 2️⃣ 传包装
// ...很多代码后...
const loadData = async () => { ... };
loadDataRef.current = loadData; // 3️⃣ 赋实际函数
```

## 🔴 委托保存模式（Delegated Save）

**导航到编辑页时传的 `onSave` 回调必须包含数据库写入。**

```javascript
// ✅ 正确
onSave: async (savedItem) => {
    await updateThought(savedItem.id, ...); // 1️⃣ 物理写入
    await syncMentionLinks(savedItem.id);   // 2️⃣ 关系同步
    onRefresh?.();                          // 3️⃣ UI 刷新
}

// ❌ 静默丢数据（只刷新不写入）
onSave: async () => { loadData(); }
```

**已有范例**：`LinkedThoughtsSection.js`、`DaseinView.js`（日记）

## 状态安全

- 手势/setTimeout 回调中读数据 → **必须用 useRef**
- PanResponder 闭包中引用 props/state → **必须用 Ref-Sync 模式**
- 改 state 前检查消费者数量和重渲染影响
- `useMemo([])` 空依赖回调中不读 state/props

## 导航数据完整性

- 导航到详情页时，**必须传完整数据或由详情页自行从 DB 加载**
- 只传 `{ id, title }` 而不传 `content` 会导致内容丢失
- **已有安全网**：`useBioEditor` 在 `bioItem.id` 存在时会自动从 DB 回填空字段

## 🔴 全屏覆盖层（Overlay）铁律

```
✅ 正确：top: 0 + paddingTop: insets.top（白色/背景色覆盖全屏）
❌ 错误：top: insets.top（状态栏区域透明，露出底层 wallpaper）
```
