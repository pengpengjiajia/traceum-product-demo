---
name: eng-thought-template
description: 涉及 Markdown 编辑器内部渲染、@提及补全、工具栏、或编辑器状态机修改时必须参照
depends: [sys-dev-principles, sys-ui-design, sys-platform-layering]
---

# 想法模板引擎 (Thought Template Engine)

> **定位**：Obsidian 风格 Live Preview 编辑器 — 实时 Markdown 渲染 + @提及 + 键盘工具栏 + 编辑器状态机。
>
> **哲学锚点**：`product_philosophy.md` §2.5 第一层 — 「最细粒度的觉知单元。可迭代、可@关联、可转化（**种植**）」
>
> 源码位于 `src/engines/thought-template/`。上层页面（ThoughtsScreen/BioDetail）见 `mod-thought-editor`。
>
> **平台约束**：凡是涉及 `KeyboardMarkdownAccessory`、`InputAccessoryView`、Android 键盘上方工具栏、IME 差异、DiaryEditor / BioDetail 双端编辑体验，必须同时加载 `sys-platform-layering`。工具栏分叉应收在输入桥，不能散回页面。

## 子模块结构

```text
engines/thought-template/
├── LiveMarkdownEditor.js   (413行) — Obsidian live preview 主组件
├── AutocompleteInput.js    (406行) — @提及补全 TextInput
├── MarkdownToolbar.js      (506行) — 键盘工具栏 + STT
├── useBioEditor.js         (515行) — 编辑器状态机 hook
├── newlineContinuation.js  — 回车续行纯函数：返回新文本与新光标
└── index.js                — barrel export
```

## 组件 API

### LiveMarkdownEditor

```js
const LiveMarkdownEditor = ({
    value,                  // string — 当前文本（含 Markdown 语法）
    onChangeText,           // (text) => void
    onMentionStateChange,   // (mentionState) => void — @状态回调
    onSelectionStateChange, // ({start,end}) => void — 光标位置
    methodsRef,             // ref — 暴露 { selectNode, createNode, setSelection, focus }
    onPreviewImage,         // (uri) => void — 点击内联图片
    style, placeholder, placeholderTextColor, autoFocus,
    showStyledPreview,      // bool — false 时显示源码输入态
})
```

**双模渲染架构**：
- **无图片** → 单个 `AutocompleteInput` + `styledChildren`（Obsidian 风格实时着色）
- **有图片** → `splitContent()` 拆为 text/image 分段 → 多个 `AutocompleteInput` + `Image`

**Markdown 实时着色**（`markdownToStyledChildren`）：
- `# H1` → fontSize: 26, fontWeight: 800
- `## H2` → fontSize: 22, fontWeight: 700
- `### H3` → fontSize: 19, fontWeight: 600
- `**bold**` → fontWeight: 700
- `*italic*` → fontStyle: italic
- `~~strike~~` → textDecorationLine: line-through
- `@mention` → color: #007AFF
- `> quote` → color: #6B7280, fontStyle: italic

### AutocompleteInput

```js
const AutocompleteInput = ({
    value, onChangeText,
    onLinkCreated,          // (node) => void — 链接创建回调
    onMentionStateChange,   // (mentionState) => void
    onSelectionStateChange, // ({start,end}) => void
    methodsRef,             // ref → { selectNode, createNode, setSelection, focus }
    ignoreTitle,            // string — 避免链接自己
    styledChildren,         // JSX — Obsidian 模式带样式子组件
})
```

**TYPE_CONFIG — 7 种实体类型**：

| key | icon | label | color |
|-----|------|-------|-------|
| thought | bulb-outline | 想法 | #3C3C43 |
| item | cube-outline | 实体 | #3C3C43 |
| goal | flag-outline | 长期目标 | #3C3C43 |
| project | folder-outline | 项目 | #3C3C43 |
| habit | flash-outline | 行动 | #3C3C43 |
| stage | git-branch-outline | 阶段 | #8E8E93 |
| category | albums-outline | 分类 | #8E8E93 |

**mentionState 协议**：
```js
{
    showSuggestions: bool,    // 是否显示建议列表
    query: string,            // 当前@后的搜索词
    suggestions: [],          // 搜索结果
    groupedSuggestions: {},   // 按 TYPE_CONFIG key 分组
    activeLink: string|null,  // 光标在已有 @链接 内时的标题
}
```

**@mention UI 三态渲染规则**（上层页面必须按此实现）：

| 状态 | 条件 | 展示内容 |
|------|------|----------|
| **有匹配结果** | `showSuggestions && suggestions.length > 0` | 建议列表（按类型分组） |
| **无匹配结果** | `showSuggestions && suggestions.length === 0` | 不显示空状态文字！直接展示「新建想法」「新建实体」 toolbar |
| **光标在已有链接内** | `activeLink !== null` | 展示「跳转到: "标题"」 toolbar |

> ❗️ **禹如显示「没有找到匹配内容」文字—— 创建按鈕已经传达了「无匹配，可创建」居意，重复文字是噪音。**

**Smart Backspace**：删除 `@链接` 时整体删除（检测到删除字符在 @...范围内 → 整段移除）。

### MarkdownToolbar

```js
const MarkdownToolbar = ({
    value, selection,       // 当前文本和光标
    onChangeText,           // (text) => void
    onSelectionUpdate,      // ({start,end}) => void
    onUndo, onRedo,         // 撤销/重做回调
    canUndo, canRedo,       // bool
    onPickImage,            // (selection) => void — 插入图片
})
```

**按钮分组**：
```
[撤销|重做] | [H B I S] | [• 1. ☐] | [❝ </> @ ─ 🖼️ 🎙]
```

**键盘附件合同**：

- 统一使用共享层 `KeyboardMarkdownAccessory`
- iOS：`InputAccessoryView`
- Android：键盘上方回退工具栏
- `DiaryEditorScreen`、`DayRecordCard`、`BioDetail` 不能再各写一套平台分叉
- 输入桥真相在 `KeyboardMarkdownAccessory.shared.js`
- iOS/Android 宿主差异只允许停在 `KeyboardMarkdownAccessory.ios.js` / `.android.js`
- 页面继续只 import `@shared/components/ui/KeyboardMarkdownAccessory`
- 页面层若还需要 `KeyboardAvoidingView` / header padding 这种轻宿主差异，必须读取 `@shared/platform/platformCapabilities` 的共享 helper，禁止在 `BioDetailScreen` / `DayRecordCard` / `SearchOverlay` 本地写 `Platform.OS`
- Markdown 阅读态里的 code / fence monospace 回退也必须读取 `@shared/platform/platformCapabilities`，禁止在 `BioDetailScreen.markdownStyles` 本地写 `Platform.OS`

**H 按钮**：点击 = `##`，长按 300ms = 弹出 H1/H2/H3 选择。

**格式化三种模式**：
- `wrap` — 用 syntax 包裹选区（`**text**`）或在光标处插入空对（`****`+光标居中）
- `prefix` — 在行首插入/切换前缀（`## `, `- `, `1. `, `> `）
- `insert` — 在光标处直接插入（`@`, `\n---\n`）

**语音转文字（STT）**：
- `expo-speech-recognition` 安全导入（未构建时降级）
- 语言 `zh-CN`，实时识别 + 脉冲动画
- 确认/取消按钮，确认后在快照光标位置插入

### useBioEditor

```js
const editor = useBioEditor({
    bioItem,       // 编辑的想法对象
    onSave,        // 自定义保存回调（为空则默认 insert/update thought）
    onDelete,      // 删除回调
    linkedEntity,  // 关联实体（阶段想法用）
    defaultTitle,  // 默认标题
    defaultContent,// 默认内容
    navigation,    // React Navigation
})
```

**核心能力**：
- **Auto-Save** — debounce 1.5s 自动保存（`saveNowRef` + Ref-Sync 模式）
- **Undo/Redo** — 200 步栈，`isUndoRedoActionRef` 防止 undo 操作本身入栈
- **列表自动续号** — `resolveMarkdownNewlineEdit(oldText,nextText,selectionBefore)` 检测 `\n` 插入 → 返回新文本 + 新光标（包含 IME 中文输入保护）
- **种植** — `plantAs(type)` 将想法种植为行动/项目/目标
- **迭代** — 将当前版本归档到 `thought_logs`，编辑区清空
- **MiniGraph** — `handleOpenMiniGraph()` → `getNodeWithConnections` → 子图谱
- **想法标签** — `thoughtTagLabel` 与 `thoughtColor` 分离：`tag_label` 是标签名，`color` 只是标签颜色；保存 payload 必须同时带 `tag_label/tagLabel`

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **引擎层依赖** | 只 import `@shared/`，不 import `@features/` | ← 引擎是基础设施 |
| 🔴 P0 | **Ref-Sync** | `saveNowRef`/`contentRef` 确保 cleanup/timer 中使用最新值 | ← 旧闭包丢数据 |
| 🔴 P0 | **想法标签 Ref-Sync** | `useBioEditor` 的自动保存必须从 `thoughtTagLabelRef` 读取 `tag_label`；禁止只保存 `color`，否则会把“标签”退化回“灵魂色” | ← 2026-04-25 |
| 🔴 P0 | **滚动压制锁 (Scroll-Press Guard)** | `Bounceable` 在水平 `ScrollView` 内时，**必须**用 `isScrollingRef` 阻断 `onPress` | ← 滑动触发编辑 |
| 🟡 P1 | **IME 保护** | 列表续号仅在 `diff === '\n'` 且后缀完全匹配时触发 | ← 中文输入误触发 |
| 🟡 P1 | **mentionState 不可破** | 父组件通过 `onMentionStateChange` 获知状态，不能自行修改 | ← 状态被外部覆盖 |
| 🟡 P1 | **methodsRef 暴露** | `{ selectNode, createNode, setSelection, focus }` 是唯一通信协议 | ← 绕过协议直接操作 |
| 🔴 P0 | **setSelection 必须真正落到 TextInput** | `AutocompleteInput` 的 `methodsRef.setSelection` 不能只改内部 state；必须把 `selection` 传入 `TextInput`，并用 `setNativeProps({selection})` 兜底，否则工具栏/回车续行算出的光标不会真实生效 | ← 光标跳行 / 回到上一行 |
| 🔴 P0 | **Live Preview 输入树必须稳定** | 开启 `styledChildren/showStyledPreview` 后，即使文本为空也必须保留同一层 `livePreviewWrap + TextInput` 结构；禁止用 `!!styledChildren` 决定是否切回普通输入树 | ← 清空内容时键盘 / InputAccessoryView 闪动 |
| 🔴 P0 | **多行回车必须继续换行，不得失焦** | `AutocompleteInput` / `LiveMarkdownEditor` 只要是 multiline，就必须在输入桥层固化 `blurOnSubmit={false}` + `returnKeyType="default"` + `submitBehavior="newline"`；禁止把“Android 回车收键盘”问题留给页面层各自补丁 | ← 2026-04-23 |
| 🔴 P0 | **Markdown 工具栏必须走共享键盘附件合同** | 编辑器工具栏的双端分叉必须收口到 `KeyboardMarkdownAccessory`；iOS 走 `InputAccessoryView`，Android 走键盘上方回退工具栏 | ← Diary / DayRecord / BioDetail 三套逻辑漂移 |
| 🔴 P0 | **输入桥 shared/ios/android 分层** | `KeyboardMarkdownAccessory.shared.js` 只负责组装 `MarkdownToolbar` 和可见性合同；宿主包装只能出现在 `.ios.js` / `.android.js` | ← 修 Android 误伤 iOS |
| 🔴 P0 | **块级编辑器回车不得因 block 解析重挂载** | `BioDetailBlockEditor` 的 activeRange 必须独立渲染为一个 `LiveMarkdownEditor`，并只渲染 activeRange 前后的 preview blocks；禁止用解析后 block.start/end 精确相等来决定 active editor 是否存在；active editor 的 React key 只能在“激活新块”时变化，禁止包含 `activeRange.end`，因为输入/回车会改变 end 并导致 TextInput 重挂载 | ← 回车后键盘退出 |
| 🔴 P0 | **回车续行只有一个真相源** | `- ` / `1. ` / `- [ ] ` / `> ` 的续行必须走 `newlineContinuation.resolveMarkdownNewlineEdit(oldText,nextText,selectionBefore)`，并消费它返回的 `selection`；禁止在 `useBioEditor`、`BioDetailBlockEditor` 或页面层复制 diffPos/patterns 逻辑 | ← 跳行 / 回到上一行 / 光标错位 |
| 🔴 P0 | **块级编辑器列表续行必须在块内完成** | `BioDetailBlockEditor` 的 active block 按回车时，必须先用共享 helper 在块内解析并更新 activeRange 与 global selection，再交给上层 content；必须维护局部 `activeSelectionRef`，因为仅靠 old/new 文本无法区分“在已有换行前插入新换行”的场景 | ← 列表换行后焦点/内容错位 |
| 🔴 P0 | **创建后必须清除 mentionState** | `handleCreateNewThought/Entity` 完成后必须调 `setMentionState(null)` 作为保险—键盘收起时 `methodsRef` 可能为 null 导致 Banner 永远不关闭 | ← 2026-03-28 |
| 🟡 P1 | **Create 按鈕行居中对齐** | `keyboardToolbarBtn` 必须 `justifyContent:'center'`，用 `gap` 控制图标到文字间距，不用 `marginLeft` | ← 两按鈕无法对齐 |
| 🔴 P0 | **@mention 新建实体→仓库「未分类」** | `handleCreateNewEntity` 创建的 item 必须写入仓库系统「未分类」真实记录（`category_id = 'cat_warehouse_uncategorized'`），并记录 `uncategorized_since = Date.now()`；禁止写 `NULL` 或跳进任意子分类；实现上必须走共享实体入口（`insertItem` / 委托到它的 `getOrCreateNode`），不要在编辑器里再手写一份 `INSERT INTO items` | ← 2026-04-17 / 2026-04-20 |
| 🔴 P0 | **当前编辑块 = live preview + 弱显语法** | `BioDetailBlockEditor` 激活块不能退回纯裸 `TextInput`；应继续走 `LiveMarkdownEditor`，只把当前块的 Markdown 语法改为 muted 显示。标题行必须单独隔离成独立 block，并显式开启 `semanticHeadingScale`，让 `# / ## / ###` 标记、标题正文、光标高度共用同一套标题度量；整篇编辑器默认保持统一正文度量，禁止把块级标题缩放外溢到 Diary / DayRecord | ← 2026-04-20 / 2026-04-22 |
| 🟡 P1 | **MarkdownToolbar 属于键盘系统 chrome 例外** | `MarkdownToolbar` 的外层 BlurView 允许继续使用系统键盘材质（如 `systemChromeMaterial`）；它不是页面悬浮玻璃按钮，也不接 `GLASS_CONTROL` / `GLASS` 合同 | ← 误把键盘条改成页面玻璃 |

### 滚动压制锁标准写法

```jsx
// ✅ 凡是 Bounceable/Pressable 在横向 ScrollView 内，必须加此锁
const isScrollingRef = useRef(false);

const handlePress = () => {
    if (isScrollingRef.current) return; // ← 压制误触
    // ... 正常逻辑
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

> ❌ 禁止：横向 ScrollView 内的 Pressable 直接绑定 handler，不加滚动保护。


## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改 BioDetail 页面 UI 布局 | `mod-thought-editor` |
| 修改 @提及后的链接同步 | `eng-relationship-graph` |
| 涉及 UI 颜色/字体 | `sys-ui-design` |
| @mention 新建实体的存储位置规则 | `../mod-warehouse/resources/category-hierarchy.md` |
| 输入桥 / 键盘附件的 Android / iOS 分层 | `sys-platform-layering` |

## 核查清单

- [ ] 🔴 `engines/thought-template/` 没有 import `@features/`？
- [ ] 🔴 `saveNowRef` / `contentRef` 使用 Ref-Sync 模式？
- [ ] 🔴 横向 ScrollView 内的 Bounceable 加了 `isScrollingRef` 滚动压制锁？
- [ ] 🔴 Markdown 工具栏是否统一走 `KeyboardMarkdownAccessory`？
- [ ] 🔴 `npm run audit:live-preview-edit` 仍然通过？
- [ ] 🟡 IME 保护：列表续号仅在 `diff === '\n'` 时触发？
- [ ] 🟡 父组件只通过 `onMentionStateChange` 获取 mentionState？
- [ ] 🟡 外部通信只通过 `methodsRef` 暴露的 4 个方法？
