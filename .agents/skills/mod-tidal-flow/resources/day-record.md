# 当下记录

## 输入优先级

当下记录的优先级是快速、稳定记录。光标、选区、回车、中文输入法稳定性高于编辑态富文本外观。

## 边界

- 当下记录面板只写当天日记，不承载普通想法。
- 面板标题固定为“日记”，不显示“想法” Tab、想法数量、快速想法输入或今日想法列表。
- 提交按钮只处理日记草稿；禁止从该面板写入 `cat_thought_uncategorized`。
- 日记正文可以包含 `@` 提及，仍按日记记录同步 mention links。

## 日记

- 同一天日记只有一条真实记录，按 `date` upsert。
- 标题固定为日期字符串 `YYYY-MM-DD`，正文才是用户输入。
- 面板内不显示独立标题输入、标题预览或从正文第一行推导标题。
- 重新聚焦当下页时必须刷新当天日记；本地未编辑时同步外部更新，避免旧草稿覆盖新内容。
- 空内容判断必须使用共享 helper，纯 Markdown scaffold 不得落库。

## 编辑器约束

- DayRecord 编辑态必须复用想法模板的 `ThoughtDocumentEditor`，而不是在日记面板里另写半套 TextInput Markdown 工具栏。
- DayRecord 可以复用 `ThoughtDocumentEditor + MentionAssistPanel(variant="compact") + useMentionActions + KeyboardMarkdownAccessory`，让 Markdown 工具栏、@ 深层节点候选、新建想法/实体、跳转节点与想法模板一致。
- DayRecord 的 `KeyboardMarkdownAccessory` 必须传 `commandTargetRef={methodsRef}`，并由 `ThoughtDocumentEditor.applyMarkdownCommand` 执行 H/B/I/S/list/@ 等命令；点击工具栏、二级标题或 @ 面板不得触发 `onBlur` 切回预览态。
- DayRecord 是内联文档编辑面，不能绑定 `inputAccessoryViewID` 去赌 iOS 原生 `InputAccessoryView`；必须让 `KeyboardMarkdownAccessory` 走共享可见 fallback（`preferNativeAccessory={false}`），并在编辑器 `onFocus` / 进入编辑时立即置 `keyboardVisible=true`，但工具栏最终可见性必须以真实 `keyboardHeight > 0` 为准，避免键盘收起后工具栏沉到底部。
- DayRecord 的 MarkdownToolbar 必须和想法模板一样由页面根层 accessory host 承载：`DayRecordCard` 只产出编辑状态和附件元素，`DaseinViewContent` 在外层 `ScrollView` 之外渲染 `dayRecordMarkdownAccessoryHost` / `dayRecordMentionAccessoryHost`。工具栏高度复用想法模板同一行高度，host 的 `bottom` 使用真实 `keyboardHeight`，让 Markdown 工具栏固定在键盘上方、@面板贴在工具栏上方；禁止把工具栏留在日记卡片或 `ScrollView removeClippedSubviews` 内部，也禁止为了错位去改 toolbar 本体高度。根层 `ScrollView` 必须允许键盘打开时的提交/工具栏点击直达，避免第一次点击只被系统拿去收键盘。
- DayRecord 的 @ 跳转前允许调用日记 `saveNow` 刷新当天记录；候选选择和新建节点只替换当前 `@query` 文本，不改变日记标题、分类和保存归属。
- 允许编辑态/预览态分离；禁止把只读 styled preview 叠在 TextInput 上模拟富文本。
- 回车必须插入换行，不得提交或收起键盘。
- 显式提交后必须一次性保存、退出编辑并关闭面板；卸载 cleanup 只能兜底，不能重放同一份保存。
