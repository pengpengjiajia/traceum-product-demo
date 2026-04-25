# 减熵 App — 当前真相地图

> 更新时间：2026-04-20
> 作用：当代码、skill、文档出现分歧时，先用这份地图判断“谁才是当前真相源”。

---

## 1. 真相源优先级

当仓库里出现两种说法时，按下面顺序裁决：

1. **运行时代码**
   - 导航：`src/navigation/AppNavigator.js` + `src/features/*/routes.js`
   - 数据：`src/shared/database/*`
   - 全局上下文：`src/shared/context/*`
2. **共享参数真相源**
   - UI 参数：`src/shared/theme/designTokens.js`
   - 壁纸/明暗派生：`src/shared/context/WallpaperContext.js`
3. **活跃 skill**
   - `sys-*`：全局约束
   - `eng-*`：共享组件与引擎合同
   - `mod-*`：模块流程与入口
4. **当前真相文档**
   - [ios_release_master_plan.md](./ios_release_master_plan.md)
   - [ios_release_gate_checklist.md](./ios_release_gate_checklist.md)
   - [ios_master_surface_contract.md](./ios_master_surface_contract.md)
   - [active_feature_map.md](./active_feature_map.md)
   - [legacy_whitelist.md](./legacy_whitelist.md)
   - 本文档
5. **历史快照 / 审计档案**
   - `legacy_feature_audit_2026-04-19.md`
   - `legacy_feature_status_2026-04-19.md`
   - `health_execution_plan.md`
   - `current-code-health-checklist-2026-04-18.md`

> 结论：旧审计和旧健康计划可以保留，但**不能覆盖当前运行时真相**。

---

## 2. 当前产品外壳

### 2.1 主 Tab

| Tab | 真正入口 | 当前定位 |
|-----|----------|----------|
| Warehouse | `HomeScreen` | 仓库首页：分类胶囊、实体卡片、卡片堆、仓库白板入口 |
| Schedule | `ScheduleScreen` | 规划首页：当下、时间河流、行动流、DayRecord、规划详情弹窗 |
| Thoughts | `ThoughtsScreen` | 想法首页：分类胶囊、瀑布流卡片、卡片堆、想法白板入口 |

### 2.2 二级 Stack 页面

| 页面 | 路由名 | 当前状态 |
|------|--------|----------|
| 设置页 | `Profile` | 活跃 |
| 规划全景 | `PlanPanorama` | 活跃 |
| 能量弧线详情 | `EnergyArcDetail` | 活跃 |
| 实体详情 | `AddItem` | 活跃 |
| 卡片堆详情 | `StackDetail` | 活跃 |
| 旧物博物馆 | `Museum` / `MuseumDetail` | 活跃 |
| 想法详情 | `BioDetail` | 活跃 |
| 行动想法详情 | `ActionThoughtDetail` | 活跃 |
| 日记详情 | `DiaryDetail` | 活跃 |
| 想法堆内页 | `ThoughtPile` | 活跃 |
| 白板 | `Whiteboard` | 活跃 |
| 回望 | `DataCenter` | 活跃 |
| 能量权重 | `TagWeights` | 活跃 |
| 回收站 | `RecycleBin` | 活跃 |

> `SedimentedItems` 已删除，不再是活跃路由。

---

## 3. 当前运行时真相

### 3.1 设置页真相

当前设置页只包含这些能力：

- 数据导出 / 恢复
- 回收站入口
- 回望
- 能量权重设置
- 仓库未分类实体回收周期
- Apple 日历 / 提醒事项同步

**当前不存在的设置能力：**

- 外观区 / 深色模式开关（底层主题能力保留，Profile 暂不挂载入口）
- 页面级壁纸设置
- 毛玻璃强度设置
- 独立 thoughts / schedule / warehouse / graph 壁纸设置页入口

对应代码：

- `src/features/Profile/screens/ProfileScreen.js`
- `src/features/Profile/components/ProfileAppearanceSection.js`（暂保留但不挂载）
- `src/features/Profile/hooks/useProfileSettings.js`

### 3.2 壁纸与毛玻璃真相

- 壁纸仍是**全局上下文能力**，由 `WallpaperContext` 维护
- 页面级图片壁纸状态已移除，`isPageDark()` 只是兼容旧调用，结果统一回落到全局壁纸明暗
- `schedule_wallpaper_uri / warehouse_wallpaper_uri / thoughts_wallpaper_uri / graph_wallpaper_uri / user_glass_intensity` 都已降级为**启动时清理的旧 key**
- 毛玻璃参数当前以 `designTokens.js` 为准，不再有用户可调 `glassIntensity` 真相源

对应代码：

- `src/shared/context/WallpaperContext.js`
- `src/shared/theme/designTokens.js`
- `src/shared/components/ui/GlassAddButton.js`
- `src/shared/components/ui/FloatingGlassPill.js`
- `src/shared/components/ui/GlassEditBar.js`

### 3.3 想法模型真相

想法系统当前活跃语义是：

- `thought`：想法卡片
- `pile`：卡片堆
- `board`：白板

旧 `book / booklet / 册` 不再是活跃产品类型，只允许存在于迁移或统计归一语义中。

分类真相：

- `cat_thought_uncategorized`：未分类，顶层不可删除、不可改名
- `cat_thought_diary`：日记本，顶层不可删除、但可改名和继续长子分类

对应代码：

- `src/features/Thought/hooks/useThoughtCategories.js`
- `src/shared/database/categories.js`
- `src/shared/database/migrations/runCoreMigrations.js`
- `src/shared/database/thoughts/thoughtStats.js`

### 3.4 白板真相

白板当前只有 3 种活跃类型：

- `thought`
- `warehouse`
- `panorama`

`legacy_goal` 仅用于旧目标白板迁移占位和重定向，不属于活跃产品类型。

对应代码：

- `src/features/Thought/screens/WhiteboardScreen.js`
- `src/features/Thought/hooks/useBoardType.ts`
- `src/shared/database/legacyPlanningCompat.ts`

### 3.5 沉淀 / 回收真相

- 当前“沉淀周期”只作用于**仓库未分类实体**
- 使用的持久化 key 是 `uncategorized_sediment_days`
- 超过周期的未分类实体会进入回收站
- 不存在独立 `SedimentedItems` 页面壳

对应代码：

- `src/features/Profile/hooks/useProfileSettings.js`
- `src/shared/database/items/itemLifecycle.js`
- `src/shared/database/graphData.js`

---

## 4. 当前应该信哪份文档

### 活跃真相文档

- [active_feature_map.md](./active_feature_map.md)
- [legacy_whitelist.md](./legacy_whitelist.md)
- [product_philosophy.md](./product_philosophy.md)
- `sys-* / eng-* / mod-*` skills

### 历史快照文档

下面这些文档是历史快照，不应直接拿来当运行时真相：

- `health_execution_plan.md`
- `current-code-health-checklist-2026-04-18.md`
- `legacy_feature_audit_2026-04-19.md`
- `legacy_feature_status_2026-04-19.md`

它们仍然有价值，但用途是：

- 复盘当时发现过什么问题
- 判断哪些旧功能已经处理过
- 追踪兼容层为什么还保留

---

## 5. 使用方式

以后任何“这功能现在到底有没有”“这个按钮为什么长这样”“这个旧词还能不能删”的问题，先按这个顺序查：

1. 运行时代码
2. 本文档
3. `active_feature_map`
4. `legacy_whitelist`
5. 对应 skill
6. 历史审计档案

如果一个结论在第 1 层和第 5 层冲突，**以第 1 层为准，并回写第 5 层**。
