---
name: eng-thought-template
description: 涉及 Markdown 编辑器内部渲染、@提及补全、工具栏、或编辑器状态机修改时必须参照
---

# 想法模板引擎 (Thought Template Engine)

> **定位**：Obsidian 风格 Live Preview 编辑器 — 实时 Markdown 渲染 + @提及 + 键盘工具栏 + 编辑器状态机。
>
> **哲学锚点**：`product_philosophy.md` §2.5 第一层 — 「最细粒度的觉知单元。可迭代、可@关联、可转化（**种植**）」
>
> 源码位于 `engines/thought-template/`。上层页面（ThoughtsScreen/BioDetail）见 `mod-thought-editor`。

## 子模块结构

```text
engines/thought-template/
├── LiveMarkdownEditor.js   (413行) — Obsidian live preview 主组件
├── AutocompleteInput.js    (406行) — @提及补全 TextInput
├── MarkdownToolbar.js      (506行) — 键盘工具栏 + STT
├── useBioEditor.js         (515行) — 编辑器状态机 hook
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
| thought | bulb-outline | 想法 | #FF9500 |
| item | cube-outline | 实体 | #bdbdc1 |
| goal | flag-outline | 长期目标 | #FF3B30 |
| project | folder-outline | 项目 | #007AFF |
| habit | flash-outline | 行动 | #34C759 |
| stage | git-branch-outline | 阶段 | #8E8E93 |
| category | albums-outline | 分类 | #AF52DE |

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
- **列表自动续号** — 检测 `\n` 插入 → 匹配前行前缀 → 自动追加（包含 IME 中文输入保护）
- **种植** — `plantAs(type)` 将想法种植为行动/项目/目标
- **迭代** — 将当前版本归档到 `thought_logs`，编辑区清空
- **MiniGraph** — `handleOpenMiniGraph()` → `getNodeWithConnections` → 子图谱

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **引擎层依赖** | 只 import `@shared/`，不 import `@features/` | ← 引擎是基础设施 |
| 🔴 P0 | **Ref-Sync** | `saveNowRef`/`contentRef` 确保 cleanup/timer 中使用最新值 | ← 旧闭包丢数据 |
| 🔴 P0 | **滚动压制锁 (Scroll-Press Guard)** | `Bounceable` 在水平 `ScrollView` 内时，**必须**用 `isScrollingRef` 阻断 `onPress` | ← 滑动触发编辑 |
| 🟡 P1 | **IME 保护** | 列表续号仅在 `diff === '\n'` 且后缀完全匹配时触发 | ← 中文输入误触发 |
| 🟡 P1 | **mentionState 不可破** | 父组件通过 `onMentionStateChange` 获知状态，不能自行修改 | ← 状态被外部覆盖 |
| 🟡 P1 | **methodsRef 暴露** | `{ selectNode, createNode, setSelection, focus }` 是唯一通信协议 | ← 绕过协议直接操作 |
| 🔴 P0 | **创建后必须清除 mentionState** | `handleCreateNewThought/Entity` 完成后必须调 `setMentionState(null)` 作为保险—键盘收起时 `methodsRef` 可能为 null 导致 Banner 永远不关闭 | ← 2026-03-28 |
| 🟡 P1 | **Create 按鈕行居中对齐** | `keyboardToolbarBtn` 必须 `justifyContent:'center'`，用 `gap` 控制图标到文字间距，不用 `marginLeft` | ← 两按鈕无法对齐 |
| 🔴 P0 | **@mention 新建实体→仓库「未分类」** | `handleCreateNewEntity` 创建的 item 必须存入仓库「未分类」（`category_id = NULL`）。「未分类」是系统初始标题，不可删除，可添加子标题 | ← 2026-03-28 |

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
| @mention 新建实体的存储位置规则 | `mod-warehouse`（`resources/category-hierarchy.md`） |

## 核查清单

- [ ] 🔴 `engines/thought-template/` 没有 import `@features/`？
- [ ] 🔴 `saveNowRef` / `contentRef` 使用 Ref-Sync 模式？
- [ ] 🔴 横向 ScrollView 内的 Bounceable 加了 `isScrollingRef` 滚动压制锁？
- [ ] 🟡 IME 保护：列表续号仅在 `diff === '\n'` 时触发？
- [ ] 🟡 父组件只通过 `onMentionStateChange` 获取 mentionState？
- [ ] 🟡 外部通信只通过 `methodsRef` 暴露的 4 个方法？
