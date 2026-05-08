# 有迹 App — 界面命名合同

> 最后更新：2026-04-22
> 用途：统一「用户看到的名字」「团队讨论时的正式名」「代码 route 名」。

代码真相源：

- `src/shared/navigation/screenNames.js`

---

## 1. 先定四层名字

后续所有界面都同时有 4 层名字，不再混用：

| 层级 | 用途 | 规则 | 例子 |
|------|------|------|------|
| 产品短名 | 用户看到、设计稿标题、提审材料 | 短、稳、直观 | `当下` |
| 团队正式名 | 文档、评审、排期、验收 | 精确到界面类型 | `当下首页` |
| 工程 route 名 | 导航、埋点、日志 | 英文 PascalCase，尽量稳定 | `Schedule` |
| 组件名 | 代码文件 | `*Screen / *Modal / *Sheet` | `ScheduleScreen` |

原则：

- 用户不需要看到机械的英文 route 名
- 团队不要再直接用组件名当产品名
- 同一个界面不能同时存在 2 到 3 个中文叫法
- `Modal` / `Sheet` 不叫“页面”，统一叫“面板”

---

## 2. 三大主域正式叫法

这是整个软件最上层的固定语言，不再改。

| 产品概念 | 产品短名 | 团队正式名 | 说明 |
|---------|---------|-----------|------|
| Warehouse 域 | 仓库 | 仓库首页 | 实体、分类、卡片堆的主入口 |
| Schedule 域 | 当下 | 当下首页 | 当前行动、周日期条、DayRecord 主入口 |
| Thoughts 域 | 想法 | 想法首页 | 想法卡片、想法堆、分类胶囊主入口 |
| Profile 域 | 设置 | 设置页 | 数据安全、回望、同步 |

注意：

- `Schedule` 是工程 route 名，不是产品名
- 对外与对内讨论时，统一说 **当下** / **当下首页**
- 不再把 `Schedule` 域叫成“规划首页”

---

## 3. 界面类型后缀

为了避免一套产品里同时出现“页 / 页面 / 详情 / 编辑器 / modal”混乱，后缀统一如下：

| 类型 | 正式后缀 | 适用场景 | 例子 |
|------|---------|---------|------|
| 主入口 | `首页` | 一个域的总入口 | `仓库首页` |
| 单对象主界面 | `页` | 查看与编辑一体化的对象界面 | `想法页` |
| 团队精确称呼 | `详情页` | 需要和首页、列表页区分时 | `想法详情页` |
| 画布 | `白板` | board 视图 | `想法白板` |
| 二级总览 | `全景页` | 高层汇总、总览 | `规划全景页` |
| 弹出详情 | `面板` | modal / bottom sheet / sheet | `行动详情面板` |
| 底部操作条 | `编辑条` | selection / action bar | `批量编辑条` |

硬规则：

- `Modal` 一律翻成 **面板**
- 不再把白板叫“册”或“booklet”
- 不再把卡片堆叫 `Stack`

---

## 4. 当前全量界面命名表

### 4.1 主导航与 Stack 页面

| route 名 | 组件 | 产品短名 | 团队正式名 | 备注 |
|---------|------|---------|-----------|------|
| `Main` | `MainTabs` | 主壳 | 主导航壳 | 承载 3 个主 Tab，不单独对用户露出 |
| `Warehouse` | `HomeScreen` | 仓库 | 仓库首页 | 主域入口 |
| `Schedule` | `ScheduleScreen` | 当下 | 当下首页 | 主域入口 |
| `Thoughts` | `ThoughtsScreen` | 想法 | 想法首页 | 主域入口 |
| `Profile` | `ProfileScreen` | 设置 | 设置页 | 从主域进入 |
| `PlanPanorama` | `PlanPanoramaScreen` | 规划全景 | 规划全景页 | 规划总览 |

### 4.2 Warehouse 域

| route 名 | 组件 | 产品短名 | 团队正式名 | 旧叫法禁用 |
|---------|------|---------|-----------|-----------|
| `AddItem` | `AddItemScreen` | 实体 | 实体详情页 | `添加实体详情` |
| `StackDetail` | `StackDetailScreen` | 卡片堆 | 卡片堆详情页 | `Stack` |
| `Museum` | `MuseumScreen` | 旧物博物馆 | 旧物博物馆页 | `Farewell Museum` |
| `MuseumDetail` | `MuseumDetailScreen` | 馆藏详情 | 旧物馆藏详情页 | `Museum Detail` |

说明：

- `AddItemScreen` 虽然代码名历史保留，但产品上它不是“添加页”，而是统一的 **实体页**
- `StackDetail` 产品侧一律叫 **卡片堆详情页**

### 4.3 Thoughts 域

| route 名 | 组件 | 产品短名 | 团队正式名 | 旧叫法禁用 |
|---------|------|---------|-----------|-----------|
| `BioDetail` | `BioDetailScreen` | 想法 | 想法详情页 | `Bio` / `BioDetail` 当产品名 |
| `ActionThoughtDetail` | `BioDetailScreen` | 行动想法 | 行动关联想法页 | `ActionThoughtDetail` 当产品名 |
| `DiaryDetail` | `DiaryEditorScreen` | 日记 | 日记页 | `DiaryDetail` 当产品名 |
| `ThoughtPile` | `ThoughtsScreen` | 想法堆 | 想法堆页 | `Pile Screen` |
| `Whiteboard` | `WhiteboardScreen` | 白板 | 白板页 | `booklet` / `册` |

说明：

- `BioDetail` 的“Bio”只是历史工程名，产品上统一叫 **想法页 / 想法详情页**
- `Whiteboard` 是统一白板入口，具体按上下文叫：
  - `想法白板`
  - `仓库白板`
  - `规划白板`

### 4.4 Profile 域

| route 名 | 组件 | 产品短名 | 团队正式名 | 备注 |
|---------|------|---------|-----------|------|
| `DataCenter` | `DataCenterScreen` | 回望 | 回望页 | 不主打“数据中心”这个词 |
| `ReviewAlbumMuseum` | `ReviewAlbumMuseumScreen` | 相册馆 | 相册馆页 | 想法模板照片时间轴 |
| `ReviewThoughtMuseum` | `ReviewThoughtMuseumScreen` | 想法馆 | 想法馆页 | 迭代想法回望 |
| `ReviewPlanningMuseum` | `ReviewPlanningMuseumScreen` | 规划馆 | 规划馆页 | 逾期规划回望 |
| `RecycleBin` | `RecycleBinScreen` | 回收站 | 回收站页 | 通用回收入口 |

---

## 5. 关键面板命名

下面这些虽然不是 Stack 页面，但已经是用户可感知的“界面”，必须纳入同一套语言。

| 组件 | 产品短名 | 团队正式名 |
|------|---------|-----------|
| `ActionDetailModal` | 行动详情 | 行动详情面板 |
| `VisionDetailModal` | 愿景详情 | 愿景详情面板 |
| `PlanDetailModal` | 规划详情 | 规划详情面板 |
| `ProjectDetailModal` | 项目详情 | 项目详情面板 |
| `FocusTimer` | 专注计时 | 专注计时面板 |
| `ThoughtsSelectionEditBar` | 批量编辑 | 想法批量编辑条 |
| `WarehouseSelectionEditBar` | 批量编辑 | 仓库批量编辑条 |
| `GlassEditBar` | 编辑条 | 浮动编辑条 |

---

## 6. 统一说法词典

### 6.1 可以说

- 仓库首页
- 当下首页
- 想法首页
- 设置页
- 实体页
- 想法页
- 日记页
- 卡片堆详情页
- 想法堆页
- 白板页 / 想法白板 / 规划白板 / 仓库白板
- 回望页
- 回收站页
- 行动详情面板

### 6.2 不要再说

- `Stack`
- `Bio`
- `Schedule 首页`
- `规划首页`（如果指的是 Tab 主入口）
- `booklet / 册`
- `AddItem 页面`
- `DiaryDetail 页面`
- `DataCenter 页面`

---

## 7. 当前代码里的命名不一致点

这些地方目前还能运行，但语言已经不统一，后续改 UI 或重构时应优先收口：

1. `AppNavigator` 里 `Schedule` Tab 的 `options.title` 现在还是 `规划`
   - 正式产品名应是 `当下`
2. `src/features/Warehouse/routes.js` 里 `AddItem` 标题还是 `添加实体详情`
   - 正式产品名应是 `实体`
3. `src/features/Warehouse/routes.js` 里 `StackDetail` 标题还是 `Stack`
   - 正式产品名应是 `卡片堆`
4. `BioDetail` / `ActionThoughtDetail` / `DiaryDetail` 都还是工程名主导
   - 产品沟通里必须切到 `想法页 / 行动想法页 / 日记页`
5. `DataCenter` 代码名与产品语言不一致
   - 产品沟通里统一叫 `回望页`

---

## 8. 命名使用规则

后续所有文档、issue、任务分解、验收记录都按下面规则写：

1. 标题优先写团队正式名
   - 例：`当下首页 - 周日期条切换`
2. 第一次提及时可补 route 名
   - 例：`当下首页（Schedule）`
3. 不要直接用组件名当产品名
   - 例：不要写“BioDetail 有 bug”
   - 应写“想法详情页有 bug”
4. 讨论弹层时明确写“面板”
   - 例：`行动详情面板`
5. 讨论底部批量操作时明确写“编辑条”
   - 例：`仓库批量编辑条`

---

## 9. 下一步建议

这份合同先定义语言，不自动改 UI 文案。

如果后续要真正落到代码，建议按下面顺序做：

1. 收口 `AppNavigator` 与各 `routes.js` 的 `options.title`
2. 收口文档与 smoke checklist 里的旧叫法
3. 最后再考虑是否重命名 route id

顺序不能反。
