# 减熵 App — Android 健康标准

> 适用范围：Android 端是否已经达到“可用 / 健康 / 双端对齐”的正式判断口径。
> 最后更新：2026-04-20

---

## 1. 为什么单独定义 Android 标准

当前仓库的 `health:all` 仍以 iOS 构建与 iOS 关键链路为主。

这意味着：

- `Android 能打包` 不等于 `Android 健康`
- `Android 页面能打开` 不等于 `Android 可长期开发`
- `iOS 全绿` 不能替代 `Android 全绿`

Android 必须有独立健康口径，否则会持续退化成“附带兼容”。

---

## 2. 三层判断口径

### L1 — 健康可用

满足以下条件即可判定为 Android 健康可用：

1. Android 能构建 / 导出成功
2. 仓库、想法、规划三大主域可以打开、编辑、保存、回读
3. `@新建实体 -> 未分类 -> 沉淀回收` 链路可用
4. 备份 / 恢复可运行
5. 所有 iOS-only 功能在 Android 上要么隐藏，要么给出明确降级
6. 不出现“入口可见但功能不可用”的伪功能

### L2 — 体验对齐

在 L1 基础上，还要满足：

1. Android 的 Markdown 编辑工具栏具备等价操作能力
2. DayRecord / Diary / BioDetail 的编辑体验语义一致
3. 键盘、工具栏、焦点切换、提交/关闭不出现明显机械跳变
4. 高频链路的交互成本与 iOS 同量级

### L3 — 功能全对齐

在 L2 基础上，还要满足：

1. 平台专属能力在 Android 也有正式等价实现
2. Android 与 iOS 的功能矩阵不再存在真实缺项

当前仓库里，Apple 日历 / 提醒事项同步仍属于 iOS-only，所以在未新增 Android 等价实现前，**不能宣称 Android 已达到 L3**。

---

## 3. Phase A-D 的正式目标

本轮 Phase A-D 完成后，目标不是直接声称“Android 全功能完成”，而是把仓库推进到：

- **L1 基本完成**
- **L2 核心链路开始成立**

也就是：

- Android 不再暴露 Apple-only 伪入口
- 平台差异回到单一真相源
- Markdown 编辑器具备双端统一工具栏合同
- Android 健康标准和 feature matrix 有正式文档可依

---

## 4. Android 健康的四类硬门槛

### 4.1 能力门槛

所有高风险平台差异必须从单一能力文件读取：

- `src/shared/platform/platformCapabilities.js`

禁止继续在多个 feature 内散写平台判断来决定是否显示功能。

### 4.2 表面门槛

Android 上以下入口不得继续暴露：

- Apple 同步设置
- Apple 日历导入
- Apple 日历导出
- 任何引导用户去开启 Apple 权限的无解提示

### 4.3 编辑器门槛

以下入口必须遵守同一套工具栏合同：

- `DiaryEditorScreen`
- `DayRecordCard`
- `BioDetail`

合同要求：

- iOS：可挂到系统键盘顶部
- Android：必须有键盘上方回退工具栏
- 操作集合一致：撤销、重做、标题、强调、列表、引用、插图等

### 4.4 证据门槛

至少要有以下证据，才能声称 Android 达到 L1：

- `npx expo export --platform android`
- 本地可离线安装 APK 构建成功（优先 `app-release.apk`）
- Android 关键页面 smoke
- 最新设备级 checklist 已回填：`docs/device-smoke/device_smoke_checklist_2026-04-21.md`
- Android feature matrix 已同步
- 文档明确列出平台专属能力和隐藏规则

---

## 5. 反模式

以下任一条出现，Android 视为不健康：

- iOS-only 功能仍在 Android 可见
- Android 需要靠“用户别点那个功能”才能正常使用
- Markdown 编辑器在 Android 缺一整层工具栏能力
- Android 只能编译通过，但没有正式 feature matrix
- 平台差异散落在多个组件内部，无法统一排查

---

## 6. 当前口径说明（2026-04-20）

截至 2026-04-20：

- Android 已可静态导出
- Android 已可本地构建 debug APK
- Android 已补齐本地 release APK 构建入口
- Android 已纳入 `health:all`
- Android 已拥有独立的 `audit:platform-capabilities` 与 `audit:android-surface`
- Android 已有仓库级验证快照
- Android 仍未达到“全部功能对齐”

因此当前仓库**不能**正式声称：

- “Android 全功能完成”
- “双端已经完全一致”

当前仓库已完成到：

- Android 健康标准文档化
- 平台能力真相源收口
- Android 伪入口隐藏
- Android 核心编辑器双端工具栏合同固定
- Android 仓库级 health gate 建立

仍未完成的是设备级补证和平台专属能力的全量对齐。
