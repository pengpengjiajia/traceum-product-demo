# BioDetail 编辑器 (BioDetailScreen)

> 文件：`src/features/Thought/screens/BioDetailScreen.js`
> 相关：`src/engines/thought-template/ThoughtDocumentEditor.js` · `src/engines/thought-template/thoughtDocumentEditorHtml.js` · `src/engines/thought-template/documentEditorImageRuntime.js` · `src/engines/thought-template/documentEditorStyles.js` · `src/engines/thought-template/useBioEditor.js`

## 当前架构

```
<SafeAreaView>
  <Animated.View>                         ← 顶部返回 / 更多，随滚动显隐
  <KeyboardAvoidingView>
    <BioDetailBody>
      <ScrollView keyboardDismissMode="none">
        <TextInput title />
        <BioDetailBlockEditor>
          <ThoughtDocumentEditor />        ← 唯一正文编辑器
        </BioDetailBlockEditor>
        bottom images / footer meta(iteration logs / planted plans / backlinks)
      </ScrollView>

      <MentionAssistPanel />                ← @建议 + 新建/跳转，键盘上方一体化
      <KeyboardMarkdownAccessory
        commandTargetRef={methodsRef}
      />
    </BioDetailBody>
  </KeyboardAvoidingView>
  <BioDetailModals />                       ← 图片预览删除、日期、图谱、标签、建立规划
</SafeAreaView>
```

BioDetail 的正文不再是“阅读态 Markdown renderer + 编辑态 TextInput”。当前只有一个 WebView 文档编辑器：

- WebView 内部使用 `contenteditable`，点击、拖动、跨块选择、复制由同一原生选择系统处理。
- 保存真相仍是 Markdown；内核负责 Markdown ⇄ DOM 转换，上层继续保存 `thoughts.content`。
- 当前块显示 Markdown 源码标记，非当前块渲染成标题、列表、引用、分割线等阅读样式。
- 工具栏在 BioDetail 走 command mode，不能再直接切 RN 字符串。
- 键盘隐藏不等于退出编辑；滑动正文不能主动收键盘。
- iOS WebView 系统输入附件栏必须隐藏，只保留应用自己的 Markdown 工具栏。
- 编辑态正文用更紧的 WebView 行盒绘制 caret，段落节奏靠 `margin-bottom` 保持，避免 iOS 自动换行后的光标过长。

## 稳定交互基线（2026-04-27）

当前 BioDetail 的页面承载层已经稳定。后续开发默认只做用户明确指出的局部微调，不做无差别重构。

- **顶部按钮显隐冻结**：左返回 / 右更多随滚动自然显隐是既定体验；下滑或回到顶部时呼出，继续沿用当前 `topBarVisibility` / `topBarVisibleRef` / 滚动阈值逻辑。没有明确需求，禁止修改显隐方向、阈值、动画、按钮尺寸或图标。
- **Markdown 工具栏冻结**：工具栏位于键盘上方，横向快捷键栏保持当前分组和滚动体验，右侧收起键盘按钮固定不随横向滑动。调整一个快捷键，只能改该按钮配置、命令映射和目标命令，不得影响其它按钮。
- **滚动与键盘冻结**：正文滚动不收键盘、不退出编辑、不切换阅读态；`ScrollView keyboardDismissMode="none"` 和键盘隐藏不触发 `setIsEditMode(false)` 必须保留。
- **顶部编辑保护**：页面还在标题区域时，键盘、MarkdownToolbar 或 @面板出现只增加底部 clearance，不主动 `scrollTo` 推动正文，避免标题滑到返回按钮下方。
- **@面板不推正文**：点击已有蓝色 @节点时，面板必须立即显示单个跳转节点胶囊，只覆盖在键盘上方，不改变当前阅读位置；附件栈高度测量回写必须锁住点击前的 ScrollView offset，suppress 面板不得计入正文 bottom padding，也不得和 MarkdownToolbar 之间留下额外空白。
- **@节点胶囊紧凑贴合**：已完成 @节点的跳转胶囊是键盘上方的轻量节点提示，必须贴合 MarkdownToolbar 顶部，不保留额外空白或让正文从缝隙露出；只调胶囊层几何时不得改工具栏按钮顺序、横向滚动或收键盘按钮。
- **底部元信息锚定**：BioDetail 的「迭代历史」「已建立规划」「被以下想法提及/反链」都属于页面收尾信息。正文较短时必须作为统一 footer 压到详情底部区域显示，不得插在正文中段或悬在第一屏中间；正文较长时仍随内容自然排在正文和图片之后。
- **迭代历史普通卡片化**：底部「迭代历史」只显示为稳定高度的卡片列表，不再显示左侧黑点、竖线或时间轴结构；卡片高度只能由自身内容决定，不能被键盘附件栈或 footer spacer 拉伸。
- **键盘避让不参与 footer 布局**：键盘、MarkdownToolbar、@面板产生的底部避让高度只能进入 `ScrollView contentInset/scrollIndicatorInsets`，不得写进 `contentContainerStyle.paddingBottom`；否则会和 footer spacer 的 `flexGrow` 耦合，导致迭代历史高度/位置随键盘变化。
- **文档视口高度冻结**：footer 锚定用键盘未显示时测得的 `ScrollView` 视口高度作为稳定 `minHeight`；键盘、MarkdownToolbar 或 @面板出现时不得把变小后的视口高度写回内容容器，否则迭代历史/反链/已建立规划会随键盘重新排版。
- **更多菜单命名冻结**：右上角更多菜单使用「日期 / 迭代 / 建立规划 / 添加标签或设置标签 / 查看关系图谱 / 删除当前想法」。只读过滤必须按 action id，不得按文案字符串匹配；建立规划弹层标题使用「建立规划」，不加省略号。
- **编辑内核冻结**：正文继续只使用一个 `ThoughtDocumentEditor`；点击落点、跨块复制、块级 Markdown 渲染、文中图片点击删除、@mention 新建/跳转都属于引擎合同，页面层不得重写。
- **顶部安全 / 底部开放**：BioDetail 顶部保留 safe-area 边界，正文不能滑到状态栏下；底部不再叠加 Home safe-area 硬边界，只保留轻收尾 padding。
- **改动说明要求**：涉及 BioDetail UI 时，最终说明必须明确本次是否触碰顶部按钮、滚动、键盘工具栏；若需求无关，这些区域代码应保持不动。

## 操作闭环

| 交互 | 行为 |
|------|------|
| 点击正文任意位置 | WebView `contenteditable` 原生落光标到点击处 |
| 拖动选择 | 允许跨段落、跨列表、跨 Markdown 块复制 |
| 输入 `## ` / `- ` / `1. ` / `---` | 内核转换为标题、列表、分割线 |
| 工具栏 H/H1/H2/H3 | `applyMarkdownCommand("toggleHeading")`，BioDetail 中必须真实放大 |
| 工具栏 B/I/S/code | 选区时手动包 inline node 并把 caret 放到节点后；已加同类格式的选区再次点击必须取消格式，禁止嵌套；DOM 渲染，保存为 Markdown，后续输入不得继承格式；active block 必须显示对应 inline 源码标记 |
| 工具栏列表/引用/分割线 | 发送 block 命令，DOM 渲染，保存为 Markdown |
| 工具栏 @ | 在当前 WebView 光标处插入 `@`，触发 mention query |
| 输入 @query | WebView 上报 query；RN 防抖 `searchNodes`；建议以横向节点胶囊展示 |
| 选择建议 | `methodsRef.selectNode(item)` 回到 WebView 替换当前 @query 为蓝色标题 token；可见文本不显示 `@`，保存 raw 保留 `@标题` |
| 光标停在蓝色标题 token / 点击蓝色标题 token | WebView 上报 activeLink；胶囊层显示单个跳转节点；执行跳转前按类型从 DB 水合 |
| 正文新输入片段提到已有节点 | `usePassiveNodeSuggestions` 只读查询候选；胶囊层被动浮现节点，点选后通过 `methodsRef.selectPassiveNode(item)` 把正文已有标题升级为蓝色 token，保存后由 `syncMentionLinks` 写普通 `mention` |
| 文中插入图片 | 图片 picker 持久化后调用 `methodsRef.insertInlineImage(uri)`，WebView 插入 `![](...)` 图片块 |
| 底部插入图片 | 写入 `thoughts.images` 数组，正文下方缩略图展示 |
| 点击当前正文图片 | 打开 preview modal；modal 删除按钮删除对应 Markdown 图片 |
| 长按当前正文图片 | 先让 WebView 失焦并关闭键盘，再弹出删除确认；确认后删除对应 Markdown 图片，必须复用点击预览同一套 image range 元数据 |
| 点击当前底部图片 | 打开 preview modal；modal 删除按钮删除 `thoughts.images` 对应图片 |
| 长按当前底部图片 | 先让 WebView 失焦并关闭键盘，再弹出删除确认；确认后按缩略图 index/uri 删除 `thoughts.images` 对应图片 |
| 旧日记底部行动记录 | BioDetail 仍兼容 `source='diary'`、`type='diary'`、或 `parent_id` 落在旧 `cat_thought_diary` 分类树下的记录，并按日期显示历史 `ActionMomentList`；新的当下记录不再创建日记本内容 |
| 建立规划为行动/项目/长期目标 | 先保存当前想法并把最新 title/content/images 作为 `planningDraft` 交给 `PlanPanorama`；进入对应 `SchedulePlanDetail` 新建确认页后，只有确认创建才写 `plans.root_thought_id` 与 `links.link_origin='plant'`；源想法保留为独立对象，删除新规划不能影响源想法 |
| 滑动正文 | 只滚动页面，不因为 `on-drag` 收键盘，也不 `setIsEditMode(false)` |
| 返回/页面移除 | native-stack 下用 `usePreventRemove` 拦截移除，先调 `saveNowRef.current()` 保存 title/content/images/date/tag，保存完成后再 dispatch 原返回 action |
| 只读打开 | `readOnly=true` 时禁止 title/body/images/tag/date/delete/plant 写入；`ThoughtDocumentEditor` 必须 `contenteditable=false`，且 `saveNow` 直接返回 |

## @mention 数据流

```
WebView selection/input
  → mentionQueryChanged(query)
  → useMentionBridge 120ms debounce searchNodes(query)
  → 精确命中时进入 activeLinkNode / 跳转态，同时保留其它候选列表
  → onMentionStateChange({ showSuggestions, groupedSuggestions })
  → MentionAssistPanel 展示建议/新建/跳转
  → 点击建议 methodsRef.selectNode(item)
  → WebView 替换 active mention
  → contentChanged(markdown)
  → useBioEditor 保存
  → useBioEditor.saveNow 集中 syncMentionLinks(id, sourceType, content)
```

空结果时禁止展示“没有找到匹配内容”文案；创建按钮已经表达“可新建”。

## 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | 单一编辑内核 | BioDetail 正文只能挂一个 `ThoughtDocumentEditor`；禁止恢复 Markdown renderer + TextInput 双态、activeRange、按行 TextInput |
| 🔴 P0 | 光标归内核 | 页面层不得自己做字符坐标映射；正文点击、选择、跨块复制都交给 WebView |
| 🔴 P0 | 工具栏命令化 | BioDetail 必须传 `commandTargetRef={methodsRef}`；工具栏优先 `applyMarkdownCommand`，不按 RN selection 切字符串 |
| 🔴 P0 | 禁止系统附件栏 | `ThoughtDocumentEditor` 的 WebView 必须 `hideKeyboardAccessoryView={true}`，避免 iOS 自动显示“上一项/下一项/Done” |
| 🔴 P0 | caret 行盒独立 | `thoughtDocumentEditorHtml.js` 必须保留 `--edit-body-line`；不要直接用 `READING.body.lineHeight` 作为 contenteditable 正文行盒 |
| 🔴 P0 | 滚动不退编辑 | ScrollView 使用 `keyboardDismissMode="none"`；`keyboardDidHide` 不得 `setIsEditMode(false)` |
| 🔴 P0 | 顶部安全 / 底部开放 | BioDetail 顶部由外层 `KeyboardAvoidingView` 加 `insets.top` 形成安全边界；正文 content 只加顶部按钮 clearance，底部只留轻收尾 padding，禁止再叠加 `insets.bottom` 做硬底边 |
| 🔴 P0 | 键盘附件栈不遮挡正文 | 键盘可见时，正文 `paddingBottom` 必须额外计入 MarkdownToolbar、节点胶囊层的高度补偿；附件栈变高时必须主动滚动正文同等高度，不能只加静态 padding |
| 🔴 P0 | 顶部不被附件栈推走 | `useEditorAccessoryStack` 在 `scrollY <= BIO_DETAIL_DOCUMENT_TOP_CLEARANCE` 时不得主动 `scrollTo`；标题区域的键盘弹出只能靠底部 padding 适配 |
| 🔴 P0 | 附件栈计算集中 | 键盘 / @面板 / MarkdownToolbar 的 bottom clearance 与主动 scroll 只允许放在 `useEditorAccessoryStack`；`BioDetailBody` 只负责摆放 |
| 🔴 P0 | 附件栈必须实测 | `useEditorAccessoryStack` 用 `onLayout` 实测 @面板和 MarkdownToolbar 高度，常量只做首帧 fallback；禁止再只靠固定高度猜测，避免新建/跳转行被工具栏视觉压住 |
| 🔴 P0 | Markdown 保存不变 | WebView 编辑 DOM，但保存字段仍是 Markdown `content`；保存后仍调用 `syncMentionLinks` |
| 🔴 P0 | 自动保存 id 闭环 | 新建或由实体 legacy 小记迁移来的 BioDetail，首次 `onSave` 返回 id 后必须写入 `liveIdRef`；删除时优先使用 `liveIdRef.current`，不能继续使用初始 `bioItem.id` |
| 🔴 P0 | 非 thought 模板不得读 thoughts | Goal / Project / Action / Stage 等复用 BioDetail 时，`bioItem.type` 必须传真实语义类型，`useBioEditor` 只能在 `type='thought'` 时按 id 回读 `thoughts` / 迭代 / 建立规划数据，禁止把 plans/stages 的 id 当 thought id 水合 |
| 🔴 P0 | 嵌套打开想法不继承外层 onSave | BioDetail 内的 backlink / 白板 / 沉淀卡片再次打开某条 thought 时，必须使用 thought 自保存闭环或独立 thought onSave；禁止继承外层 goal/project/action 的 `onSave`，否则会把被点击想法内容写回外层对象 |
| 🔴 P0 | 只读入口必须真只读 | 仓库「被提及」等引用入口传 `readOnly=true` 后，页面层和 WebView 内核都必须拒绝内容修改、图片删除、标签/日期/删除等写操作；只允许阅读和查看关系图谱等安全操作 |
| 🔴 P0 | @双链同步内聚 | BioDetail 的 @ 双链同步必须在 `useBioEditor.saveNow` 里兜底完成；页面外部 `onSave` 只负责额外业务刷新，不能成为唯一同步点 |
| 🔴 P0 | @双链真实闭环 | WebView 点击 `.mention` 要进入跳转态；DB 同步要用 `mentionParser.extractMentionTitles`，支持中文标点边界和 `@[[标题]]`，禁止只用空格截断 |
| 🔴 P0 | @mention 只给 token 着色 | `.mention` 必须是 `contenteditable=false` 的原子 token，并保留 `data-title/data-raw`；输入到 token 前后的普通文字必须保持正文颜色，禁止被蓝色 mention span 吞进去 |
| 🔴 P0 | @query 检测 offset 同源 | WebView 里 @query 检测必须与 `getSelectionOffsets()` 使用同一种 Range 文本，禁止 `innerText` + Range offset 混用，否则段落/列表后输入 `@词` 会不出候选面板 |
| 🔴 P0 | @双链双态分离 | 已完成 `.mention` 通过 DOM token 上报跳转态；普通文本 `@query` 上报候选态。禁止让已完成链接重新走候选检测，也禁止把正在输入的普通文字包进 `.mention` |
| 🔴 P0 | @光标命中边界 | 普通 `@query` 扫描必须排除已完成 `.mention` 内部的 `@`；只有折叠光标真正落在原子 token 上才显示跳转态，选区或 token 外普通文字不得触发 |
| 🔴 P0 | @块级边界 | 普通 `@query` 只能在当前 Markdown 块内扫描；段落、引用、列表项、图片块之间允许连续选择复制，但不得合并成同一个 @token |
| 🔴 P0 | @边缘不继承 | 已完成 `.mention` 不得用全局 offset include-edge 判断跳转态；下一块开头不能继承上一块 token，只允许 DOM 命中或刚点击 token 的同块右侧落点保持跳转 |
| 🔴 P0 | @点击落点稳定 | 点击已完成 `.mention` 或当前活动 `@query` 必须阻止默认 selection 跳块；完成态用同块可编辑文本落点承接 caret，输入态用当前块 DOM Range 折叠到 query 末尾 |
| 🔴 P0 | @点击不推页 | 点击/触碰 `.mention` 或当前活动 `@query` 触发面板时必须在 `touchstart/pointerdown` 阶段带上 `suppressAccessoryAutoScroll`，附件栈只更新 padding/面板，不主动 `scrollTo` 推动页面；正常键入 @ 仍可避让 |
| 🔴 P0 | @面板出现锁住 offset | `suppressAccessoryAutoScroll && showMentionAssistPanel` 时，`useEditorAccessoryStack` 必须记录当前 `scrollY` 并在面板首次出现、实测高度变化后恢复该 offset；期间任何系统滚动事件必须立即回滚；禁止节点胶囊层把正文整体上推 |
| 🔴 P0 | @完成态不走新建中间态 | 点击已完成 `.mention` 必须立即进入 `jump` toolbarContent；禁止先显示 create 胶囊再等 DB 搜索结果 |
| 🔴 P0 | @完成态只跳转 | 点击已完成 `.mention` 后面板只允许显示单个跳转胶囊；候选胶囊、新建想法、新建实体都只能出现在普通输入 `@query` 的候选态 |
| 🔴 P0 | @选择后关闭面板 | 选择候选 / 新建节点后必须立即清空 `mentionState`；WebView 的普通 `@query` 检测结果必须携带当前块内 DOM Range，并用该 Range 原地替换，避免光标跳到下一块、建议/跳转面板残留或附件栈变高导致页面自动下滑 |
| 🔴 P0 | @候选全域搜索 | `searchNodes` 必须跨 thought/item/plan/stage/category 检索并排序后截取；禁止 DB 早期 `LIMIT 20` 造成实体、目标、阶段、项目、行动、分类候选消失 |
| 🔴 P0 | @状态不得被滚动误清 | WebView selection 不在编辑器内时，`emitMentionState` 必须直接 return；只有 selection 明确在编辑器内且不在 @ token 上，才允许发 `mentionCleared` |
| 🔴 P0 | @状态机集中 | WebView 的 `mentionQueryChanged` / `activeLinkChanged` / `mentionCleared` 必须交给 `useMentionBridge`；清理事件要带 reason，布局抖动不能清空 @双链状态 |
| 🔴 P0 | @跳转覆盖全节点类型 | `handleJumpToEntity` 必须覆盖 thought/item/plan/stage/category，并在跳转 BioDetail/AddItem/Schedule/Whiteboard 前先 DB 水合；禁止对 plan 只弹提示 |
| 🔴 P0 | @跳转优先结构化节点 | 跳转胶囊优先传 `activeLinkNode`，按 id/type 直接水合；只有旧字符串入口才二次搜索，避免同名/近似标题导致双链状态反复消失 |
| 🔴 P0 | @面板不做第二键盘栏 | 搜索结果、新建入口和跳转动作属于同一个横向节点胶囊层；禁止单独插一条 `keyboardToolbar` 或整行“跳转到”动作条挤在 MarkdownToolbar 和建议层之间 |
| 🔴 P0 | @节点胶囊视觉同源 | 节点候选 / 新建 / 跳转都必须走 `MentionAssistPanel` 内的 `SelectionPill`：未选中浅灰胶囊，跳转态白色软浮卡。`mentionAssistHost` 只承载透明悬浮层，不得有白色长方形底板、顶部边线或 `overflow:hidden` 裁掉阴影 |
| 🔴 P0 | @面板与工具栏层级隔离 | `MentionAssistPanel` 必须包在 `mentionAssistHost`，MarkdownToolbar 必须包在 `markdownAccessoryHost`；前者 zIndex 高于后者，并保留真实底部间隔，防止 BlurView 视觉压住节点胶囊 |
| 🔴 P0 | @面板不参与页面布局 | MarkdownToolbar 继续留在 `bottomContainer` 的原布局中；`mentionAssistHost` 必须放在全屏绝对 `mentionAssistOverlay` 内，并按实测 toolbar 高度贴到工具栏上方；不能让 @面板增加页面布局高度，否则出现面板会压缩 `ScrollView` 视口并导致正文自动下滑 |
| 🔴 P0 | @跳转胶囊不漏底 | 节点胶囊层高度保持克制，底部必须贴住 MarkdownToolbar；禁止在胶囊层与 MarkdownToolbar 之间留下正文可见缝隙 |
| 🔴 P0 | 被动节点浮现 token 化 | BioDetail 的 passive node suggestions 只能通过 `usePassiveNodeSuggestions` 和 `passiveNodeMentions` 做只读发现；点选后只能通过 `ThoughtDocumentEditor.selectPassiveNode` token 化正文已有标题，并由后续保存的 `syncMentionLinks` 写普通 `mention`；点选瞬间不调用 `createLink`、不直接写 `links` |
| 🔴 P0 | 图片双落点 | 图片按钮同时支持文中图片和底部图片；两类当前内容图片都必须支持点击预览、预览删除、长按删除确认；删除确认前必须 blur 编辑器并关闭键盘。历史迭代图片只读 |
| 🔴 P0 | 想法标签不是灵魂色 | BioDetail 只能暴露“添加/设置标签”；保存 `tag_label` + `color`，不能恢复“设置灵魂色”。视觉选择器和规划灵魂色共用 `ColorLabelPicker` / `SelectionPill` / `color_labels`，但数据库语义必须分开：规划写 `plans.color_type`，想法写 `thoughts.tag_label + thoughts.color` |
| 🔴 P0 | @建议面板禁空文案 | 无匹配时只显示新建入口，不显示空状态文字 |
| 🔴 P0 | 顶部显隐体验冻结 | 下滑/回到顶部自然呼出左返回与右更多是稳定基线；禁止顺手修改 top bar 显隐逻辑 |
| 🔴 P0 | 工具栏单点隔离 | 调整单个 Markdown 快捷键不得影响其它按钮、横向滚动、固定收键盘按钮或键盘附件层 |

## 视觉合同

| 元素 | 真值 |
|------|------|
| 页面标题 | `READING.title` |
| 正文基准 | `READING.body` |
| WebView 标题块 | H1/H2/H3 对齐 `READING.title / READING.lead / READING.signature`，字重不超过 600 |
| 当前块源码标记 | `#` / `##` / `###` / `-` / `>` 用弱灰显示，只作为编辑状态信号 |
| 顶部按钮 | 左返回 / 右更多统一 `GlassAddButton size=40`，图标固定 22 |
| 顶部按钮显隐 | 上滑渐出；下滑或 `contentOffset.y <= 12` 渐入 |
| 正文边界 | 顶部保留状态栏安全边界；底部允许向 Home 指示条方向开放，只保留轻收尾 padding |
| 文中图片 | `.image-block` 圆角固定 20px，`overflow:hidden`，细边框，三列方形缩略图展示；单张也只占一列，禁止恢复满宽大图；点击预览、长按删除是当前稳定交互基线 |
| 底部图片 | `thoughts.images` 缩略图必须用 `OptimizedImage` 缩略图缓存，三列方形网格展示；单张也只占一列，点击预览，长按删除确认，当前内容可删除，预览继续使用原图数据 |
| 迭代图片 | 历史迭代只读；迭代卡片与迭代详情中的图片网格必须用 `OptimizedImage` 缩略图缓存，三列方形网格展示，禁止在列表里直接解码原图 |

## 禁止恢复

- `react-native-markdown-display` 作为 BioDetail 正文主编辑层。
- `activeRange` / `parseBlocks` / `renderPreviewBlock`。
- 每行一个 TextInput。
- 透明 overlay 假渲染。
- 滑动时 `keyboardDismissMode="on-drag"`。
- 键盘隐藏时 `setIsEditMode(false)`。
