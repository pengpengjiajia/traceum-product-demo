# 减熵 App — Legacy 白名单

> 更新时间：2026-04-20
> 作用：把“为什么这些旧东西还能存在”说清楚。
> 原则：**不在白名单里的 legacy 残留，都应该继续清理。**

---

## 1. 允许保留的 legacy 残留

| 残留项 | 位置 | 当前用途 | 是否是活跃产品功能 | 删除条件 |
|--------|------|----------|--------------------|----------|
| `legacy_goal` | `src/features/Thought/hooks/useBoardType.ts`、`useWhiteboardData.ts`、`useWhiteboardLifecycle.ts`、`WhiteboardScreen.js` | 把旧目标白板入口重定向到统一规划白板 / 全景 | 否 | 当旧 `goalId/board_id` 白板入口不再需要兼容时删除 |
| `legacyPlanningCompat.ts` | `src/shared/database/legacyPlanningCompat.ts` | 通过旧 `board_id` 反查 goal，服务上面的重定向 | 否 | 与 `legacy_goal` 同步删除 |
| `type='booklet'` 归一 | `src/shared/database/migrations/runCoreMigrations.js`、`src/shared/database/thoughts/thoughtStats.js` | 迁移时把旧 `booklet` 归一到 `pile`，统计时避免把历史数据单独算成新类型 | 否 | 当不再支持读取历史旧库 / 历史备份时删除 |
| `status='__diary_pile__'` 迁移 | `src/shared/database/migrations/runCoreMigrations.js` | 把旧日记堆升级到 `cat_thought_diary` 分类体系 | 否 | 当不再支持从旧库 / 旧备份升级时删除 |
| 旧页面级壁纸 / 玻璃 key 清理 | `src/shared/context/WallpaperContext.js` 中 `LEGACY_REMOVED_KEYS` | 应用启动时清掉历史 AsyncStorage key，避免旧设置污染新模型 | 否 | 当确认已不再需要兼容旧本地存储版本时删除 |

---

## 2. 明确已经退出活跃运行时的旧功能

下面这些旧能力已经不该再出现在活跃代码路径判断里：

| 旧能力 | 当前状态 |
|--------|----------|
| `SedimentedItems` 页面壳 | 已删除 |
| `getSedimentedItems / restoreSedimentedItem` 死查询 | 已删除 |
| `booklet / 册` 用户入口 | 已删除 |
| `__diary_pile__` 作为运行时容器 | 已退出，只剩 migration 升级 |
| 页面独立壁纸设置 | 已退出，只剩旧 key 清理 |
| 用户可调 `glassIntensity` | 已退出，只剩旧 key 清理 |

---

## 3. 白名单使用纪律

### 可以保留的前提

一个 legacy 残留只有同时满足这 3 条才允许保留：

1. 它服务历史数据兼容或启动清理
2. 用户已经不能直接把它当成功能使用
3. 它的删除条件已经写明

### 不允许保留的情况

下面这些情况不在白名单保护范围内：

- 活跃 skill 还把旧功能写成当前能力
- 活跃页面还保留旧入口按钮
- 共享组件还引用旧接口名当真相源
- 文档把历史快照误写成当前运行时事实

---

## 4. 后续清理优先级

### P0

- 收缩 `legacy_goal` 暴露范围
- 让 `legacyPlanningCompat.ts` 只被白板重定向链可见

### P1

- 评估 `booklet` 统计归一是否可以从运行时剥离到导入/迁移期
- 评估 `__diary_pile__` 迁移逻辑是否可以改成“仅备份导入时执行”

### P2

- 删除 `WallpaperContext` 中不再需要的旧 key 清理逻辑

---

## 5. 结论

当前仓库允许存在的 legacy 点已经被压缩到少数几条兼容链：

- 旧目标白板 → 新规划白板
- 旧 booklet 类型 → pile 归一
- 旧 diary pile → categories 日记本
- 旧页面级壁纸 / 玻璃 key → 启动时清理

除了这几类，其他 legacy 词汇如果继续出现在活跃代码、活跃 skill、活跃产品文档里，都视为后续治理目标。
