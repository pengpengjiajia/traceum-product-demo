# BioDetail 编辑器 (BioDetailScreen)

> 文件：`Thought/screens/BioDetailScreen.js`
> 相关：`engines/thought-template/LiveMarkdownEditor.js` · `useBioEditor.js`

## 组件树

```
<View style={container}>

  <Animated.View row>                                          ← Header overlay
    [←]                                             [⋯]
    顶部禁止常驻日期 pill
    ⋯ → ActionSheet: 修改日期 / 生成迭代 / 种植 / 添加标签 / 图谱 / 删除
    上滑阅读 → 顶部按钮渐出；下滑/回到顶部 → 顶部按钮快速渐入
  </Animated.View>

  <ScrollView keyboardDismissMode="on-drag" onScroll={handleBodyScroll}>
    Continuous Live Preview Editor                            ← 整篇连续输入面
      BioDetailBlockEditor 只挂一个 LiveMarkdownEditor
      禁止把正文拆成 Markdown 预览块 + activeRange 编辑块
      点击正文必须交给 TextInput 原生 selection，做到点哪里进哪里
      禁止在 Markdown 文本块外包 Bounceable 缩放动画

    {mentionState.showSuggestions && suggestions.length > 0 && <View>  ← @建议面板(键盘上方)
      {groupedSuggestions}.map → 分组列表
        TYPE_CONFIG: 统一 #3C3C43 图标灰（无彩色区分）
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
| 左上返回 | `GlassAddButton size=40` 圆形毛玻璃返回按钮，半屏/全屏同一套布局 |
| ⋯ 菜单 | `GlassAddButton size=40`，ActionSheet: 修改日期 / 生成迭代 / 种植 / 添加标签 / 图谱 / 删除 |
| 添加标签 | 打开 `ColorLabelPicker mode="thoughtTag"`；写入 `thoughts.tag_label`（语义标签名）+ `thoughts.color`（标签颜色） |
| 顶部按钮线条 | `iconSize=22`，用于提高返回箭头与更多按钮的光学重量；实体小记复用 BioDetail，因此同样生效 |
| 上滑阅读 | 顶部按钮 `opacity/translateY` 渐出，隐藏后 `pointerEvents="none"`，避免遮挡标题点击 |
| 下滑/回到顶部 | 顶部按钮快速渐入，优先恢复返回与更多入口可用性 |

## 铁律（BioDetail 专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **@mention 同步** | 每次保存内容后必须调用 `syncMentionLinks(id, type, content)` |
| 🔴 P0 | **滑动 vs 点击隔离** | ScrollView 必须使用 `keyboardDismissMode="on-drag"`，严禁 `"none"`。滑动时只滑动、绝不呼出键盘 |
| 🔴 P0 | **Ref-Sync 保存** | `saveNow` 必须从 ref 读取所有字段（title/content/images/date/color/tag_label），禁止直接读 state 闭包 |
| 🔴 P0 | **想法标签不是灵魂色** | BioDetail 只能暴露「添加/设置标签」，禁止恢复「设置灵魂色」。`tag_label` 是标签语义，`color` 只是该标签的视觉属性；同一颜色允许被多个标签复用 |
| 🔴 P0 | **@建议面板禁空文案** | 禁止在 @建议面板内显示「没有找到匹配内容」文字 |
| 🟡 P1 | **想法即 node** | `thoughts` / `nodes` 运行时类型以 `thought | pile | board` 为准；`book/booklet` 仅允许留在迁移兼容语义里 |

## 移动排版合同（2026-04-17）

| 元素 | 真值 |
|------|------|
| 页面标题 | `READING.title` |
| 日期元信息 | `READING.meta` |
| 正文基准 | `READING.body` |
| 阅读态 `H1/H2/H3` | `READING.lead / 17 / 15`，全部 `<= 600` |
| 编辑态正文 | 必须与阅读态共享同一正文节奏，禁止编辑区更黑、更粗、更挤 |
| 迭代卡片标题 | `17 / 600` |
| 迭代卡片正文 | `15 / 24` |
| 顶部 Header | 只保留左返回 + 右更多，禁止单独常驻日期 pill 或底部操作条回流 |
| 更多入口 | BioDetail 的日期/种植/迭代/图谱/删除统一收口到右上角 `⋯`，禁止重复挂一排底部工具条 |
| 想法标签 | `thoughts.tag_label` 存标签名；`thoughts.color` 存颜色值。标签与颜色不是一一对应，不能把标签身份编码成“灵魂色” |
| 顶部按钮尺寸 | 左返回 / 右更多统一 `GlassAddButton size=40`，图标固定 `22`，比普通圆形玻璃控件略粗一点 |
| 顶部按钮显隐 | 向上滚动阅读时渐出；向下滚动或 `contentOffset.y <= 12` 时快速渐入 |
| Markdown 输入底座 | BioDetail 使用整篇连续 `LiveMarkdownEditor`；禁止恢复按块 `Markdown + Bounceable` 激活，因为它无法知道块内点击坐标，会导致光标只能进块尾、回车 selection 漂移 |

> 目标不是“做粗做大”，而是让标题、正文、历史卡片形成稳定呼吸。
> BioDetail 现在是 `READING` 合同的首个基准页面。以后新增长文页，先复用 `designTokens.READING`，再谈局部微调。
> BioDetail 若再次出现 `17/24` 正文、`700/800` 字重、暖米色阅读块，优先视为回归。
