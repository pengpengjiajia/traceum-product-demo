---
name: mod-profile-review
description: 涉及 Profile 回望页、DataCenterScreen、ReviewTimeline、FocusTrendChart、实体回望、旧物博物馆预览或回望聚合数据时必须参照
---

# Profile 回望页

> **定位**：回望是“看的时刻”的时间镜子。它按一段时间回看专注变化、实体、想法、此刻、行动和连接，不是数据中心，不是首页时间河流。

## Owner 范围

| 能力 | 主文件 |
|---|---|
| 回望页入口与范围加载 | `src/features/Profile/screens/DataCenterScreen.js` |
| 回望页面编排 | `src/features/Profile/components/ReviewTimeline.js` |
| 专注变化与日期选择 | `src/features/Profile/components/FocusTrendChart.js` |
| 实体回望与旧物博物馆预览 | `src/features/Profile/components/ReviewEntitySection.js` |
| 当日做过/想过/照面/连接 | `src/features/Profile/components/ReviewDaySections.js` |
| 回望聚合查询 | `src/shared/database/review.js`, `src/shared/database/pomodoro.js` |

## 页面结构合同

固定顺序：

1. 范围选择：近 7 日 / 近 30 日 / 近 90 日。
2. 专注变化：显示范围内专注趋势，并作为唯一日期选择入口。
3. 实体回望：相关实体、新照面、旧物博物馆预览。
4. 选中日期明细：做过 / 想过 / 照面 / 连接。

禁止新增第二套日期选择器。`FocusTrendChart` 已经承担日期选择，不能再恢复 `ReviewDateRail`。

## 数据合同

| 数据 | 来源 |
|---|---|
| 专注趋势与行动记录 | `focus_sessions` + `plans` + `habit_items` |
| 想法 / 日记 / 此刻 | `thoughts` + `moment_meta` |
| 实体触达 | `item_logs` + `items` |
| 显式连接 | `links` |
| 旧物博物馆 | `getFarewellMuseumItems()` |

实体回望必须同时纳入：

- 范围内新创建的实体。
- 范围内被实体日志触达的实体。
- 范围内专注行动通过 `habit_items` 关联的实体。
- 范围内想法 / 日记 / 此刻通过 `links` 显式连接到的实体。

## 禁止回归

- 禁止恢复 `TimeRiver`、`EnergyArc`、`ReviewDateRail`。
- 禁止恢复 `TagWeights`、能量权重设置、灵魂色权重配置入口。
- 禁止恢复「拥有 / 行动 / 创作」三 Tab 统计中心。
- 禁止把专注变化放回当下首页大图形。
- 禁止删除实体维度或旧物博物馆入口。
- 禁止在回望页内修改实体详情或博物馆详情内部逻辑。

## 跨模块边界

- 当下首页只负责今天的行动场；专注变化内部结构归本 skill。
- 实体详情、仓库首页、博物馆详情归 `mod-warehouse`，本 skill 只复用 Museum / MuseumDetail 入口。受保护边界见 `../mod-warehouse/resources/entity-detail.md` 与 `../mod-warehouse/resources/museum.md`。
- 数据命名与表结构速查归 `sys-naming-and-data`，本 skill 只规定回望页如何组合这些数据。

## 验证

修改回望页或回望聚合后至少运行：

- `npm run lint -- --quiet`
- `npx tsc --noEmit --pretty false`
- `npm run validate:skills`（当 `.agents/skills` 有变更时）

涉及数据库聚合、迁移或删除时，加跑：

- `npm run audit:runtime-schema`
- `npm run audit:db-integrity`
- `npm run audit:backup`

## 残留扫描

回望重构后必须确认旧能力没有回流：

```bash
rg -n "TimeRiver|EnergyArc|ReviewDateRail|TagWeights|能量权重|时间河流" src docs .agents/skills -S -g '!**/mod-profile-review/**'
```
