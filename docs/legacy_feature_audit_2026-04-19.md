# 减熵 App 全仓旧功能残留审计报告

> 审计时间：2026-04-19  
> 审计范围：`src/` + `docs/` + `.agents/skills/` 中与产品模型、路由、数据库、兼容层相关的代码  
> 目的：判断“整个软件是否还残留旧功能 / 旧数据模型 / 旧入口壳”

> 注：本文记录的是一次“发现残留点”的审计快照；若本次审计后已有针对性清理提交，应以最新代码状态重新复核。

---

## 1. 结论先看

当前仓库的旧功能残留，不是平均分布的。

结论分三类：

| 类别 | 判断 | 结论 |
|------|------|------|
| **旧概念已基本清掉** | `booklet/册`、`__all__` 顶层想法父级、`__diary_pile__` 旧日记堆 | **基本已收口**，只剩迁移/统计归一用途 |
| **旧兼容链仍保留但范围受控** | `legacy_goal` 旧目标白板入口、`legacyPlanningCompat.ts` | **仍存在**，但已是兼容跳转，不是活跃产品功能 |
| **旧数据模型仍在真实运行** | `diaries` / `diary_mentions` 旧日记表链 | **仍然在线**，这是当前最重要的旧功能残留 |

所以，如果问题是：

- “`册/booklet` 这种旧功能还在不在？”  
  结论：**基本不在了**，只剩历史数据归一。
- “整个软件是不是已经完全没有旧功能残留？”  
  结论：**还不能这样说**。最明显的残留是 **旧日记表链仍与新想法分类链并存**。

---

## 2. 这次审计怎么判

本报告不把所有带 `legacy`、`deprecated`、`compat` 字样的代码都视为问题，而是分成 4 种状态：

### A. 已清理，仅保留迁移语义

满足以下任一情况：

- 仅出现在 migration 中
- 仅用于统计归一
- 用户已经无法直接走到该功能

### B. 兼容层，仍保留但不再是产品路径

满足以下条件：

- 仍会在运行时触发
- 但作用只是把旧入口重定向到新模型
- 不再允许用户主动创建这种旧对象

### C. 活跃双轨

满足以下条件：

- 旧模型仍被真实读写
- 新模型也已存在
- 两套结果会在 UI 或数据层合并

这是最需要治理的状态。

### D. 僵尸壳

满足以下条件：

- 页面 / 查询 / route 还在
- 但主流程已经不再进入
- 只剩解释、跳转、或历史占位

---

## 3. 当前软件的活跃功能地图

为了判断什么是“旧功能”，先明确现在真正活跃的产品面：

### 3.1 主 Tab

- `Warehouse`：仓库 / 分类 / 实体 / 卡片堆 / 旧物博物馆
- `Thoughts`：想法卡片 / 卡片堆 / 分类胶囊 / 白板
- `Schedule`：规划 / 行动 / 目标 / 项目 / 当下 / 日记入口 / 时间纹理

### 3.2 Stack 页面

- `AddItem`
- `StackDetail`
- `Museum`
- `MuseumDetail`
- `BioDetail`
- `DiaryDetail`
- `ThoughtPile`
- `Whiteboard`
- `DataCenter`
- `TagWeights`
- `SedimentedItems`
- `RecycleBin`
- `PlanPanorama`
- `EnergyArcDetail`

判定原则：

- 这些页面里，**不是所有“旧风格名字”都是旧功能**。
- 例如 `MuseumScreen` 是当前活跃产品功能，不应误判为遗留垃圾。

---

## 4. 旧功能残留总表

| 主题 | 当前状态 | 风险级别 | 结论 |
|------|----------|----------|------|
| `booklet/册` | 仅 migration + stats 归一 | 低 | 已基本清理 |
| `legacy_goal` 旧目标白板 | 兼容重定向 | 低 | 可保留，继续收缩范围 |
| `__all__` 顶层父级 | 仅 migration 修复 | 低 | 已退出运行时 |
| `__diary_pile__` 旧日记堆 | 仅 migration 升级到 category | 低 | 已退出运行时 |
| `diaries` / `diary_mentions` 旧表 | 仍在线读写 | **高** | 当前最主要旧功能残留 |
| `SedimentedItems` 页面壳 | route 仍在，但无入口 | 中 | 可删壳 |
| `getSedimentedItems` / `restoreSedimentedItem` | 查询函数仍在，但未使用 | 中 | 可删壳 |
| `links_new` | 迁移过渡名残留在 backup schema | 低 | 不是产品功能残留 |
| `Museum` / `MuseumDetail` | 当前活跃功能 | 无 | 不应视为旧功能 |

---

## 5. 已基本清掉的旧功能

### 5.1 `booklet / 册`

当前代码中与 `booklet` 相关的运行时代码，只剩两处：

- `src/shared/database/migrations/runCoreMigrations.js`
  - `UPDATE thoughts SET type = 'pile' WHERE type = 'booklet'`
- `src/shared/database/thoughts/thoughtStats.js`
  - 统计时把 `booklet` 归一为 `pile`

这说明：

- 新代码已经不再创建 `booklet`
- 新 UI 已不再以 `booklet` 作为活跃类型
- 旧数据库中若残留 `booklet`，会在 migration / 统计层被吞并成 `pile`

**判断：**

- `booklet` 作为产品功能，已经基本退出运行时。
- 当前不构成“用户还能继续走到旧册功能”的问题。

### 5.2 `__all__` 顶层父级

当前只在 migration 中保留：

- `src/shared/database/migrations/runCoreMigrations.js`
  - 把 `categories.parent_id = '__all__'`
  - 把 `thoughts.parent_id = '__all__'`
  - 统一迁移到 `cat_thought_uncategorized`

**判断：**

- 这是标准历史数据修复，不是活跃功能残留。

### 5.3 `__diary_pile__` 旧日记堆

当前只在 migration 中保留升级逻辑：

- `src/shared/database/migrations/runCoreMigrations.js`
  - 从旧 `thoughts.type='pile' + status='__diary_pile__'`
  - 升级到 `categories.id='cat_thought_diary'`

**判断：**

- 旧“日记堆”功能已经退出新模型。
- 但它的更早一代数据表残留，还没有完全退出，问题见第 6 节。

---

## 6. 当前最重要的旧功能残留：旧日记表链仍在线

这部分是本次审计最关键的发现。

### 6.1 为什么这是“活跃旧功能”而不是普通兼容

仓库里已经存在新的日记真相源：

- 日记内容写入 `thoughts`
- 日记分类挂在 `categories.id = 'cat_thought_diary'`
- `saveDiaryToThoughtsPile`、`getTodayDiaryFromPile` 等已经围绕新模型工作

但与此同时，旧表仍被真实读取：

- `diaries`
- `diary_mentions`

而且不是只在 migration 里读一次，而是在多个用户可见链路中持续参与结果合并。

这就是典型的 **活跃双轨**。

### 6.2 旧日记表仍在线的运行链路

#### A. 想法首页链路

- `src/features/Thought/hooks/useThoughtsScreenData.js`
  - 仍然调用 `getDiaries()`
- `src/shared/database/graphNodes.js`
  - `getAllNodes(null)` 时仍把 `diaries` 表记录拼成 `type: "diary"` 节点
- `src/features/Thought/hooks/useThoughtsScreenActions.js`
  - 批量删除时若 `item.type === 'diary'`，仍走 `deleteDiary`

这意味着：

- 想法域首页逻辑仍承认“旧 diary 节点”是一个独立运行对象
- 这不是单纯迁移，而是当前 UI 仍在兜底处理旧对象

#### B. `@` 提及跳转链路

- `src/shared/hooks/usePlanNavigation.ts`
  - `handleMentionClick` 先找实体，再找 `diaries.find(...)`，再找 thought

这意味着：

- 提及导航仍把“旧日记对象”当成第一类候选对象之一
- 对用户而言，这条旧模型仍是可触发的

#### C. 规划 / 当下 / 时间纹理链路

- `src/features/Schedule/hooks/useDaseinData.js`
  - `loadSelectedDiary()`：先读新日记 thought，找不到再 `getDiaries()`
  - `loadLifeTexture()`：调用 `getLifeTextureDailyData` / `getLifeTextureDetailedData`
- `src/shared/database/thoughts/thoughtDiary.js`
  - `getLifeTextureDailyData()`：按日期同时统计 `diaries` + diary category thoughts
  - `getLifeTextureDetailedData()`：把 `diaries` 与 `thoughts` 合并
  - `getThoughtsAndDiariesByDate()`：同一天返回 `thoughts + diaries`

这意味着：

- 时间纹理视图仍把旧表数据与新表数据拼在一起展示
- 用户看到的不是“新模型”，而是“新旧合并后的结果”

#### D. 实体详情 / 博物馆时间线链路

- `src/shared/database/items/itemLogs.js`
  - `getMentionsByItemId()` 仍通过 `diaries + diary_mentions` 查实体被提及记录
- `src/features/Warehouse/screens/MuseumDetailScreen.js`
  - 仍把 `linkedDiaries` 合并进时间线

这意味着：

- 实体历史叙事仍部分依赖旧 diary 表
- 即使新 links 已经存在，旧 `diary_mentions` 仍未完全退出

#### E. 图谱 / 备份 / 清理链路

- `src/shared/database/graphNodes.js`
  - 仍生成 diary nodes
- `src/shared/database/backupSchema.js`
  - 仍把 `diaries` / `diary_mentions` 纳入持久化备份
- `src/shared/database/recycleBin.js`
  - 永久删除 item 时仍删 `diary_mentions`
- `src/shared/database/categories.js`
  - 删除分类时仍清理 `diary_mentions`
- `src/shared/database/maintenance/runRecycleCleanup.js`
  - 自动清理时仍处理 `diary_mentions`

这意味着：

- 旧日记表链已经渗透到“图谱、备份、删除级联、清理”这些基础设施层
- 它已不是一个孤立的小兼容点，而是一整条仍在运行的旧数据模型

### 6.3 对整体健康度的影响

这条链的问题不在于“马上崩”，而在于：

1. 你现在已经有新日记模型，但底层仍保留旧日记模型读写
2. 任何新功能若继续写日记，都必须考虑两套来源
3. 备份、图谱、实体时间线、想法首页、时间纹理都被迫兼容旧表
4. 将来如果想彻底统一日记体验，这条链会成为系统性阻力

**判断：**

- 这是当前仓库里最主要、最真实的旧功能残留。
- 如果你要追求“软件已经没有旧功能残留”，这条链必须收掉。

---

## 7. 仍保留但已受控的旧兼容链

### 7.1 `legacy_goal` 旧目标白板入口

相关文件：

- `src/shared/database/legacyPlanningCompat.ts`
- `src/features/Thought/hooks/useBoardType.ts`
- `src/features/Thought/screens/WhiteboardScreen.js`
- `src/features/Thought/hooks/useWhiteboardData.ts`
- `src/features/Thought/hooks/useWhiteboardLifecycle.ts`

当前行为：

1. 若传入旧 `goalId / board_id` 入口
2. `useBoardType` 会识别为 `legacy_goal`
3. `WhiteboardScreen` 不渲染旧目标白板内容
4. 直接重定向到统一 `planning board / panorama`

这说明：

- 它仍在运行
- 但功能语义已经不是“继续支持旧目标白板”
- 而是“把旧入口导到新入口”

**判断：**

- 这是一个 **受控兼容层**，不是活跃旧功能。
- 可以继续保留，但应该继续缩小暴露范围。

### 7.2 `links_new`

相关位置：

- `src/shared/database/migrations/runCoreMigrations.js`
- `src/shared/database/backupSchema.js`

判断：

- 这是表重建迁移过程中的过渡名
- 不是用户可见功能
- 也不是活跃双轨

**结论：**

- 不算产品旧功能残留。

---

## 8. 僵尸壳：还在仓库里，但主流程基本不再进入

### 8.1 `SedimentedItemsScreen`

相关文件：

- `src/features/Profile/routes.js`
- `src/features/Profile/screens/SedimentedItemsScreen.js`

当前状态：

- route 仍注册了 `SedimentedItems`
- 但仓库中没有任何 `navigate("SedimentedItems")`
- 当前 `ProfileScreen` 已直接引导用户去 `RecycleBin`

这个页面现在的作用只是：

- 解释“已沉淀实体不再单列展示，而是直接进入回收站”
- 再跳去 `RecycleBin`

**判断：**

- 这是典型的 **僵尸壳页面**
- 主流程已经不需要它
- 可以删掉 route 和页面文件，改为文案直接放在设置页或回收站说明中

### 8.2 `getSedimentedItems` / `restoreSedimentedItem`

相关文件：

- `src/shared/database/items/itemLifecycle.js`

当前状态：

- 函数仍存在
- 审计中未发现运行时调用

而当前真实生命周期已经改成：

- 未分类实体到期后直接软删进入回收站
- 用户从 `RecycleBin` 恢复

**判断：**

- 这是与旧“沉淀列表”模型绑定的残留查询
- 已经不应继续保留

---

## 9. 不应误删的“旧名字”或“历史感功能”

### 9.1 `MuseumScreen` / `MuseumDetailScreen`

虽然名字带有“档案 / 博物馆 / 回望”的历史感，但它们不是旧功能残留。

证据：

- `src/features/Warehouse/routes.js` 正式注册
- `src/features/Profile/components/DataCenterTabSections.js` 可直接进入
- `src/shared/database/items/itemQueries.js`、`itemStats.js` 正在为它提供数据

**判断：**

- 这是当前活跃产品功能，不是遗留功能。

### 9.2 `__planning_board__`、`__uncategorized_board__`

相关文件：

- `src/shared/database/board/boardRegistry.js`

这两个是当前系统的内部哨兵 ID，用来表达：

- 统一规划空间
- 仓库未分类白板

**判断：**

- 这是当前活跃架构的一部分
- 不应与 `__all__` 这类旧父级占位混为一谈

---

## 10. 最终判断：软件里到底还有没有旧功能残留

### 10.1 可以明确说“已清掉”的

- `booklet / 册`
- `__all__` 顶层父级
- `__diary_pile__` 旧日记堆

这些都已不再是活跃产品路径。

### 10.2 还不能说“彻底干净”的

- `diaries` / `diary_mentions` 旧日记表链仍在线
- `SedimentedItemsScreen` 仍有 route 壳
- `getSedimentedItems` / `restoreSedimentedItem` 仍有死查询残留

### 10.3 可以保留但应继续压缩的

- `legacy_goal` / `legacyPlanningCompat.ts`

---

## 11. 清理优先级建议

### P0：真正完成“旧功能出清”

#### 目标

把旧日记表链彻底从运行时移除，统一到 `thoughts + cat_thought_diary + links`。

#### 涉及面

- `src/shared/database/thoughts/thoughtDiary.js`
- `src/shared/database/graphNodes.js`
- `src/shared/database/items/itemLogs.js`
- `src/shared/hooks/usePlanNavigation.ts`
- `src/features/Thought/hooks/useThoughtsScreenData.js`
- `src/features/Schedule/hooks/useDaseinData.js`
- `src/shared/database/backupSchema.js`
- `src/shared/database/recycleBin.js`
- `src/shared/database/categories.js`
- `src/shared/database/maintenance/runRecycleCleanup.js`
- `src/shared/database/schema/databaseDdl.js`

#### 完成标准

- 运行时不再读取 `diaries`
- 运行时不再读取 `diary_mentions`
- 时间纹理、实体提及、想法首页、提及跳转全部只走新模型
- 旧表仅允许存在于 migration 脚本里，且最终可删 DDL

### P1：删掉僵尸壳

- 删除 `SedimentedItemsScreen`
- 删除 `Profile` 中对应 route
- 删除 `getSedimentedItems`
- 删除 `restoreSedimentedItem`

### P2：继续收缩兼容边界

- 把 `legacyPlanningCompat.ts` 继续收缩为仅白板重定向入口可见
- 避免它继续从 barrel 向整个数据库出口扩散

---

## 12. 审计结论

如果你的判断标准是：

> “软件里是否还残留旧功能，尤其是会影响后续继续开发、继续统一数据模型的那种旧东西？”

那么结论是：

**有，而且核心残留非常明确：旧日记表链仍在线。**

更精确地说：

1. `booklet` 这类旧概念已经基本退出。
2. `legacy_goal` 只是受控兼容跳转，不是主要问题。
3. 真正影响后续开发稳定性的旧功能残留，是 `diaries / diary_mentions` 与新日记 category 模型并存。
4. 另外还有一层较轻的僵尸壳：`SedimentedItemsScreen` 与对应未使用查询。

所以，当前仓库的判断不应是：

- “完全没有旧功能残留”

而应是：

- “大部分旧概念已收口，但旧日记表链尚未退场，仍是下一轮最重要的模型清理目标。”
