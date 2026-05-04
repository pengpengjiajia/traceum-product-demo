# 减熵 App — 核心体验闭环方案（2026-04-20）

> 目标：把当前仓库从“工程健康 + UI 运行时收口”推进到“核心体验闭环 + 可回归验证”。
> 这不是新一轮无边界重构，而是把最常用、最跨域、最有产品辨识度的链路做成真正稳定的主干。

关联真相源：

- [health_checklist.md](./health_checklist.md)
- [active_feature_map.md](../active_feature_map.md)
- [runtime_convergence_plan_2026-04-20.md](./runtime_convergence_plan_2026-04-20.md)
- [product_philosophy.md](../product/product_philosophy.md)

执行进度（2026-04-20）：

- 已完成：Phase A 第一轮收口
  - DayRecord 日记/想法统一改为“有意义内容”判定，不再用局部 `trim()`
  - 显式提交后跳过卸载二次 flush，避免双写和双刷新
  - 日记删除/不落库语义已统一回写到共享保存链路
- 已归档：旧河流图表几何收口
  - 该图表已在 2026-04-27 从运行时移除，历史记录仅保留为归档背景
- 已完成：核心链路真相源去分叉
  - `@ 新建实体` 已回到 `insertItem` 正式入口，不再旁路写 `items`
  - Live Preview 当前编辑块已改为弱显语法，不再整块退回裸源码样式
- 待继续：块级 Live Preview 一致性、未分类实体生命周期 smoke 固定化

---

## 1. 为什么下一步是“核心体验闭环”

当前仓库已经完成两类重要收口：

1. **工程健康完成态**
   - `health:all`、lint、export、已有 smoke 已通过
2. **运行时材质真相源收口**
   - 毛玻璃、胶囊、边界、图标合同已回到共享 token

所以下一步最值钱的，不再是继续扫零碎样式，而是把下面这些**高频主链路**彻底闭环：

- `Schedule -> DayRecord -> Diary / Thought -> Thoughts`
- `Thought @新建实体 -> Warehouse 未分类 -> 沉淀周期 -> RecycleBin`
- `BioDetail / DiaryDetail -> Live Preview 编辑 -> 块级渲染 / 编辑一致性`

这些链路有三个共同点：

- 用户高频使用
- 跨模块最多
- 一旦断裂，不会立刻红屏，但会让产品语义失真

---

## 2. 本轮完成态

本方案完成，不以“又拆了多少文件”为标准，而以以下 4 条同时满足为标准：

- DayRecord 的“空内容不落记录 / 有内容才提交 / 提交后进入正确域”闭环稳定
- `@` 新建实体进入仓库未分类，并在沉淀周期后进入回收站的生命周期闭环稳定
- Markdown Live Preview 达到“默认渲染、仅编辑当前块、编辑前后排版不跳”的一致性
- 上述三条链路都有固定 smoke / health gate，不再靠肉眼回归

---

## 3. 执行边界

### 本轮明确要做

- 核心体验链路收口
- 高风险数据契约补强
- 核心链路 smoke 固定化
- 必要的 skill / docs 回写

### 本轮明确不做

- 不做全仓 UI 改版
- 不做无边界 TS 迁移
- 不做无边界的大文件重构
- 不顺手改无关页面
- 不把“局部优化建议”混进主链路修复

---

## 4. Phase 设计

## Phase A — DayRecord 提交闭环

### 目标

把“当下记录”从一个局部输入面板，收口成一个**语义稳定的输入出口**：

- 空内容：只关闭，不生成记录
- 有内容：
  - 日记 Tab → 写入日记链路
  - 想法 Tab → 写入想法链路
- 提交后：Schedule / Thoughts / 相关详情页都能回读到最新结果

### 当前风险

- 提交按钮语义和关闭按钮语义容易混淆
- 键盘、工具栏、输入框、提交动作之间还存在闪动和状态残留
- 提交后虽然局部 UI 关闭，但上下游列表未必总能按同一合同刷新

### 范围文件

- `src/features/Schedule/components/DayRecordCard.js`
- `src/features/Schedule/screens/ScheduleScreen.js`
- `src/features/Schedule/components/TidalFlowSection.js`
- `src/engines/thought-template/MarkdownToolbar.js`
- `src/engines/thought-template/LiveMarkdownEditor.js`
- `src/engines/thought-template/useBioEditor.js`
- `src/shared/database/thoughts.js`
- `src/features/Thought/screens/ThoughtsScreen.js`

### 具体工作

1. **统一提交状态机**
   - 明确 `close / submit / empty-close` 三种出口
   - 右上角图标语义固定为“提交完成”，不再承担取消语义

2. **统一空内容合同**
   - 日记、想法两个 Tab 都必须满足“空内容只收起，不落库”
   - 不能因为占位文字、换行或格式符号导致误判为“有内容”

3. **统一落库出口**
   - 日记内容统一进入日记真实链路
   - 想法内容统一进入 `thought_uncategorized` 真实链路
   - 写入后返回真实 `id`，避免后续刷新只能靠猜

4. **统一提交后刷新协议**
   - Schedule 本地状态刷新
   - Thoughts 对应分类刷新
   - 需要时补 focus / event / callback 的单一协议

5. **统一键盘体验**
   - 工具栏始终贴键盘顶部
   - 删除到空时不出现键盘闪动
   - 提交时不出现多余的焦点切换

### 验收证据

- 提交空日记：不生成新记录
- 提交空想法：不生成新记录
- 提交非空日记：日记链路可在对应入口重新读取
- 提交非空想法：`ThoughtsScreen` 未分类可见
- 键盘工具栏在 DayRecord 中稳定挂载

### 建议 smoke

- `scripts/check_day_record_submit.js`
- `scripts/check_day_record_empty_close.js`

### 退出条件

- DayRecord 成为“稳定输入出口”，而不是“视觉上能输入的卡片”

---

## Phase B — Live Preview 编辑一致性闭环

### 目标

把 Markdown 编辑体验收口到 Obsidian 风格的核心合同：

- 默认状态：块内容以渲染态显示
- 编辑某一块时：只暴露该块源码
- 编辑前后：字号、行高、间距、块高度尽量一致，不出现机械跳变

### 当前风险

- 编辑态与渲染态的排版度量不完全一致
- 仍可能出现“进入编辑后字号突然变化、段距突然变化”的机械感
- 块级编辑的可见源码范围和当前焦点块还不够严格

### 范围文件

- `src/engines/thought-template/LiveMarkdownEditor.js`
- `src/engines/thought-template/AutocompleteInput.js`
- `src/engines/thought-template/MarkdownToolbar.js`
- `src/engines/thought-template/useBioEditor.js`
- `src/features/Thought/screens/BioDetailScreen.js`
- `src/features/Schedule/screens/DiaryEditorScreen.js`

### 具体工作

1. **块级状态机显式化**
   - 统一“渲染块 / 当前编辑块 / 选区块”的内部协议
   - 禁止继续靠零散布尔值拼接块级行为

2. **统一排版度量**
   - 标题、正文、引用、列表在 preview / edit 两态使用同一套度量
   - 编辑态只允许露出 Markdown 语法，不允许连字号和行高一起跳

3. **统一源码暴露范围**
   - 只暴露当前正在编辑的块
   - 非当前块继续保持渲染态
   - 不允许整页退回源码编辑器

4. **统一工具栏协议**
   - BioDetail / DiaryDetail / DayRecord 三处工具栏行为一致
   - 保留 `MarkdownToolbar` 的键盘系统 chrome 例外地位

5. **统一块间过渡**
   - 焦点切换、回车拆块、删除合并块时，不出现结构闪烁

### 验收证据

- 进入编辑只暴露当前块源码
- 退出编辑后立即回到渲染态
- 标题块和正文块进入编辑前后没有明显排版跳变
- 工具栏在 BioDetail / DiaryDetail / DayRecord 三处语义一致

### 建议 smoke

- `scripts/check_live_preview_edit.js`
- `scripts/check_markdown_toolbar_attach.js`

### 退出条件

- Live Preview 不再只是“实时着色输入框”，而是达到“块级编辑器”的一致体验

---

## Phase C — 未分类实体生命周期闭环

### 目标

把“想法里 @ 新建实体”真正接到仓库的正式生命周期上：

- 新建实体 → 进入仓库未分类
- 未归类且超过沉淀周期 → 进入回收站
- 中途被归类 → 退出未分类生命周期
- restore 后 → 生命周期继续一致

### 当前风险

- “新建成功”与“真正进入未分类链路”之间仍可能存在实现分叉
- 沉淀周期如果只存在 UI 层，不存在统一数据协议，就会后续失真
- 从未分类移出、进入回收站、从回收站恢复，这几个节点需要统一数据定义

### 范围文件

- `src/engines/thought-template/AutocompleteInput.js`
- `src/engines/thought-template/useBioEditor.js`
- `src/shared/database/items.js`
- `src/shared/database/categories.js`
- `src/shared/database/recycleBin.js`
- `src/features/Warehouse/screens/HomeScreen.js`
- `src/features/Profile/screens/ProfileScreen.js`
- `src/features/Profile/screens/RecycleBinScreen.js`

### 具体工作

1. **显式定义未分类生命周期字段**
   - `category_id = cat_warehouse_uncategorized`
   - `uncategorized_since`
   - 沉淀期配置项的真实读取来源

2. **显式定义生命周期转移条件**
   - 新建实体时进入未分类
   - 用户手动归类时清除未分类生命周期
   - 超过沉淀周期且仍未归类时进入回收站

3. **显式定义 restore 合同**
   - restore 后回到未分类还是原分类，必须唯一
   - `deleted_at / parent_id / category_id / uncategorized_since` 必须保持一致

4. **显式定义查询过滤**
   - Warehouse 首页未分类胶囊
   - RecycleBin 列表
   - 可能存在的关系图谱 / 详情引用
   - 三处必须按同一合同解释

5. **显式定义设置页配置出口**
   - 沉淀周期的配置值在哪里写、在哪里读、如何影响生命周期任务

### 验收证据

- 在想法中 `@` 新建实体后，仓库未分类立即可见
- 修改分类后，实体脱离未分类链路
- 人工构造过期未分类实体后，回收站可见
- restore 后字段与入口表现一致

### 建议 smoke

- `scripts/check_uncategorized_item_lifecycle.js`
- `scripts/check_uncategorized_restore.js`

### 退出条件

- “未分类”不再只是一个首页胶囊，而是一个真实、可回放、可恢复的数据生命周期

---

## Phase D — 核心体验 smoke 固定化

### 目标

把 A-C 三条链路的验收，正式接入健康门禁。

### 具体工作

1. 新增 smoke 脚本并统一命名
2. 接入 `package.json` 和 `health:all`
3. 更新：
   - `docs/health/health_checklist.md`
   - `docs/README.md`
   - 相关 `mod-*` / `eng-*` skill

### 最低接入项

- `day-record-submit`
- `day-record-empty-close`
- `live-preview-edit`
- `uncategorized-item-lifecycle`

### 退出条件

- 这三条主链路从“开发者记得要测”变成“仓库自己会拦”

---

## 5. 推荐执行顺序

推荐顺序不是按技术模块，而是按产品主链路：

1. **Phase A — DayRecord 提交闭环**
   - 最高频
   - 最贴近日常使用
   - 也是最容易放大语义错误的入口

2. **Phase B — Live Preview 编辑一致性**
   - 与 DayRecord / BioDetail 共用同一编辑底座
   - 应紧接着做，避免两个编辑入口再次分叉

3. **Phase C — 未分类实体生命周期**
   - 跨 Thoughts / Warehouse / Profile
   - 需要前面两个输入出口先稳定

4. **Phase D — smoke 固定化**
   - 每完成一条主链就补一条 smoke
   - 不等全部做完再统一补

---

## 6. 当前最重要的判断

接下来最该避免的误区有两个：

1. **继续把时间花在零散 UI 清洁上**
   - 当前最大收益已经不在这里

2. **继续做无边界结构重构**
   - 如果没有绑定主链路，重构只会继续制造迁移噪音

下一阶段的总方向应该固定成一句话：

> **从“运行时收口”切到“核心体验闭环”。**

只有这样，后面的功能开发才会真正站在稳定主干上继续往前走。
