# BioDetail 编辑器 (BioDetailScreen)

> 文件：`Thought/screens/BioDetailScreen.js`
> 相关：`engines/thought-template/LiveMarkdownEditor.js` · `useBioEditor.js`

## 组件树

```
<View style={container}>

  <View row>                                                   ← Header
    [←]                                             [⋯]
    ⋯ → ActionSheet: 种植 / 迭代 / 图谱 / 删除
  </View>

  <ScrollView keyboardDismissMode="interactive">
    <LiveMarkdownEditor                                        ← Obsidian 风格
      value={content}
      onChangeText → debounce(1500ms) → autoSave
      onMentionStateChange → 控制建议列表
      methodsRef → { selectNode, createNode, setSelection, focus }
      实时着色: # H1(26px) ## H2(22px) **bold** *italic* @mention(#007AFF)
    />

    {mentionState.showSuggestions && suggestions.length > 0 && <View>  ← @建议面板(键盘上方)
      {groupedSuggestions}.map → 分组列表
        TYPE_CONFIG: thought(#FF9500) item(#bdbdc1) goal(#FF3B30) ...
      ❗️ 禁止在此面板内显示「没有找到匹配内容」文字
    </View>}

    {toolbarContent && <View style={keyboardToolbar}>            ← @快捷操作工具栏
      create 模式(有 query 无匹配): [➕ 新建想法]  [➕ 新建实体] — #3C3C43 无彩色
      jump   模式(activeLink≠null):   [→ 跳转到: "标题"]     — #3C3C43 无彩色
      单行水平排列，图标+文字同行，背景 #F2F2F7
    </View>}

    {backlinks.length > 0 && <View>                            ← 反向链接
      被以下想法提及: {backlinks}.map → 点击跳转
    </View>}
  </ScrollView>

  <MarkdownToolbar                                             ← 键盘工具栏(固定底部)
    [撤销|重做] | [H B I S] | [• 1. ☐] | [❝ </> @ ─ 🖼️ 🎙]
    H: 点击=## / 长按300ms弹出H1/H2/H3
    @: 插入@字符 → 触发 mentionState
    🎙: expo-speech-recognition(zh-CN) + 脉冲动画
  />
</View>
```

## @mention 完整流程

```
输入 @ → LiveMarkdownEditor 检测 → onMentionStateChange 触发
  → searchNodes(query) UNION 查询 5 张表：
    thoughts / items / plans / stages / categories
    返回 type + subtype 字段
  → 建议面板展示 groupedSuggestions（按 TYPE_CONFIG 分组）
  → 点击选中项 → selectNode(item) 插入 @名称 纯文本

@名称 光标停留 → mentionState.activeLink 激活
  → 工具栏变「跳转到: XXX」→ handleJumpToEntity() 按 type 路由跳转

自动保存时 → syncMentionLinks(id, sourceType, content)
  → 正则 @([^\s@]+) 提取所有 @名称
  → searchNodes() 精确匹配标题
  → 新增/删除 links 表记录（仅管理 link_origin='mention'）
```

## 操作映射

| 交互 | 行为 |
|------|------|
| Markdown 编辑区 | 实时预览，返回/blur 自动保存 `updateThought()` |
| 工具栏 B | 插入 `**光标**` |
| 工具栏 - list | 插入 `- ` 前缀，智能续行 |
| 工具栏 # 标题 | 插入 `# ` / `## ` / `### ` |
| 工具栏 🖼️ 图片 | ImagePicker 选图 → 保存到 FileSystem → 插入路径 |
| 输入 @ | 触发 `onMentionStateChange` → 进入提及模式（建议面板 + 工具栏） |
| ⋯ 菜单 | ActionSheet: 种植 / 迭代 / 图谱 / 删除 |

## 铁律（BioDetail 专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **@mention 同步** | 每次保存内容后必须调用 `syncMentionLinks(id, type, content)` |
| 🔴 P0 | **滑动 vs 点击隔离** | ScrollView 必须使用 `keyboardDismissMode="on-drag"`，严禁 `"none"`。滑动时只滑动、绝不呼出键盘 |
| 🔴 P0 | **Ref-Sync 保存** | `saveNow` 必须从 ref 读取所有字段（title/content/images/date/color），禁止直接读 state 闭包 |
| 🔴 P0 | **@建议面板禁空文案** | 禁止在 @建议面板内显示「没有找到匹配内容」文字 |
| 🟡 P1 | **想法即 node** | `nodes` 表，`type: 'thought' | 'pile' | 'book' | 'board'` |
