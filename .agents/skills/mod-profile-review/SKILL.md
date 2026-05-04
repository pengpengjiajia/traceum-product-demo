---
name: mod-profile-review
description: 涉及 Profile 回望页、DataCenterScreen、ReviewTimeline、FocusTrendChart、本段实体回望、完整空间入口或回望聚合数据时必须参照
---

# Profile 回望页

> **定位**：回望是“看的时刻”的时间镜子。它按一段时间回看专注变化、实体、想法、此刻、行动和连接，不是数据中心，不是首页时间河流。

## Owner 范围

| 能力 | 主文件 |
|---|---|
| 回望页入口与范围加载 | `src/features/Profile/screens/DataCenterScreen.js` |
| 回望页面编排与游记模型 | `src/features/Profile/components/ReviewTimeline.js`, `src/features/Profile/components/ReviewTimeline.model.js` |
| 专注变化与日期选择 | `src/features/Profile/components/FocusTrendChart.js` |
| 本段实体回望与完整空间入口 | `src/features/Profile/components/ReviewEntitySection.js`, `src/features/Profile/components/ReviewTimeline.js` |
| 当日做过/想过/照面/连接 | `src/features/Profile/components/ReviewDaySections.js` |
| 回望聚合查询 | `src/shared/database/review.js`, `src/shared/database/pomodoro.js` |

## 页面结构合同

回望页必须是“时间游记”，不是指标中心。默认收敛为两部分：最近回望 + 完整空间。禁止把规划 / 实体 / 想法拆成三个并列统计中心，也禁止把完整空间做成第二套内容流。

1. 最近回望：按近 7 日 / 近 30 日 / 近 90 日回看这段时间真实发生的行动、实体、想法、此刻和连接。时间范围选择必须和专注趋势放在同一张图里；这一段、本段线索、每日证据都服务同一个时间片段。
2. 完整空间：只提供长期空间入口，不展示列表内容。允许入口为规划全景、实体仓库、旧物博物馆、想法；关系图谱只有在稳定路由存在时才加入。完整空间不受当前时间范围影响。

最近回望内部只允许一个“本段线索”区块承接推进、照面、浮现三类证据；推进 / 照面 / 浮现只能作为本段线索里的小标题，不能作为三个并列顶层区块。每日证据是选中日期的细节，不是第二套趋势或第二套范围。旧物博物馆不得出现在最近回望内容流里，只能作为完整空间入口。

禁止新增第二套日期选择器或第二套范围选择器。`FocusTrendChart` 已经承担范围选择与日期选择，不能再恢复 `ReviewDateRail`，也不能把 `ReviewRangeSelector` 单独放在页面顶部。范围选择、专注趋势、本段总专注和短证据片必须收在同一张时间镜头卡里，不拆成上下两张解释卡。
空数据直接沉默，不显示“暂无”“这一天很安静”等压力空态。

## 展示标准

### 最近回望

最近回望只展示当前时间范围内真实发生过的痕迹，禁止展示全量资料或计划但未发生的内容。

| 区块 | 必须展示 | 禁止展示 |
|---|---|---|
| 时间镜头 | 近 7 日 / 近 30 日 / 近 90 日 + 专注趋势 + 本段总专注时长 | 图外第二个范围选择器、首页时间河流、能量河流宽度 |
| 这一段 | 时间镜头卡内的短证据片；只保留 2-4 个关键词 / 数字组合 | 长段自然语言总结、KPI 面板、完成率、评分、排行榜、低谷提示 |
| 本段线索 / 推进 | 范围内实际发生过的行动 / 项目，来源必须是专注或行动记录；最多展示 3 条 | 只计划未执行的项目、完整规划树、全量行动列表、独立顶层推进区块 |
| 本段线索 / 照面 | 范围内新建、触达、行动关联、想法关联的实体；最多展示 12 个 | 旧物博物馆馆藏大卡片、全量实体仓库、独立顶层实体区块 |
| 本段线索 / 浮现 | 范围内代表性的想法 / 日记 / 此刻；最多展示 3 条 | 全量想法列表、独立情绪统计、日记流水账、独立顶层想法区块 |
| 每日证据 | 由专注趋势选中的某一天：做过 / 想过 / 照面 / 连接 | 第二张趋势图、第二个日期选择器、空态文案 |

### 完整空间

完整空间只做长期入口，不展示内容流。默认入口只允许：

- 规划全景：进入完整目标 / 项目 / 行动空间。
- 实体仓库：进入所有仍在照面的实体。
- 旧物博物馆：进入告别档案；可以显示馆藏数量，但不得铺馆藏卡片。
- 想法：进入全部想法 / 日记 / 此刻。

关系图谱只有在存在稳定路由时才允许加入完整空间；如果只能通过手势 overlay 打开，不在回望页制造入口。

### 不重复标准

- 最近回望可以出现某个实体 / 想法 / 行动的“时间片段证据”，完整空间只能提供它所属长期空间的入口。
- 旧物博物馆只属于完整空间，不属于最近回望内容流。
- 本段线索里的照面不等于实体仓库；浮现不等于全部想法；推进不等于规划全景。
- 同一类信息不得同时以“最近卡片”和“完整卡片”两种形式铺在页面上。

## 数据合同

| 数据 | 来源 |
|---|---|
| 专注趋势与行动记录 | `focus_sessions` + `plans` + `habit_items` |
| 想法 / 日记 / 此刻 | `thoughts` + `moment_meta` |
| 实体触达 | `item_logs` + `items` |
| 实体持有成本 / 日均持有成本 | `items.price` + canonical `items.date`（来自实体详情唯一 `日期`）；已告别实体截止 `告别日期`，未告别实体截止今天 |
| 显式连接 | `links` |
| 旧物博物馆 | `getFarewellMuseumItems()` |

`moment_meta.mood` 是“此刻”的轻量情绪标记：回望页只在“想过”列表的此刻行里以内联 emoji 附在时间后，例如 `18:27 · 😊`。禁止为它新增独立情绪统计卡、排行榜、低谷提醒或情绪总结弹窗。

实体回望必须同时纳入：

- 范围内新创建的实体。
- 范围内被实体日志触达的实体。
- 范围内专注行动通过 `habit_items` 关联的实体。
- 范围内想法 / 日记 / 此刻通过 `links` 显式连接到的实体。

实体持有成本口径：

- 只统计同时具备有效 `items.price` 和 canonical `items.date` 的实体；缺任一项时沉默，不按 0 参与排名或均值。
- `items.date` 只能来自实体详情的唯一 `日期`；`开始落灰`、`告别日期`、冷静期日期不得作为持有成本起算日期。
- 持有天数：未告别实体 = 今天 - 日期 + 1；已告别实体 = 告别日期 - 日期 + 1。天数最小为 1。
- 持有成本 = `price`；日均持有成本 = `price / 持有天数`。

## 禁止回归

- 禁止恢复 `TimeRiver`、`EnergyArc`、`ReviewDateRail`。
- 禁止恢复 `TagWeights`、能量权重设置、灵魂色权重配置入口。
- 禁止恢复「拥有 / 行动 / 创作」三 Tab 统计中心。
- 禁止把专注变化放回当下首页大图形。
- 禁止删除本段实体维度或完整空间里的旧物博物馆入口。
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
