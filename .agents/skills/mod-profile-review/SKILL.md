---
name: mod-profile-review
description: 涉及 Profile 回望页、DataCenterScreen、ReviewTimeline、FocusTrendChart、回望馆入口、回望聚合数据修改，或询问回望/Profile 模块是否可收尾、可发布、可上架时必须参照
---

# Profile 回望页

> **定位**：回望是“看的时刻”的时间镜子。它按一段时间回看专注变化，并把已经沉淀下来的结果交给回望馆；不是数据中心，不是首页时间河流，也不是首页第二套导航。
> **收尾判断**：凡是询问本模块是否“可收尾 / 可发布 / 可上架 / 可提审”，必须先按 `docs/release/release_closure_standard.md` 分层声明，局部 audit 通过只能说明“模块代码可收尾”。

## Owner 范围

| 能力 | 主文件 |
|---|---|
| 回望页入口与范围加载 | `src/features/Profile/screens/DataCenterScreen.js` |
| 回望页面编排 | `src/features/Profile/components/ReviewTimeline.js` |
| 专注变化与日期选择 | `src/features/Profile/components/FocusTrendChart.js` |
| 回望馆入口 | `src/features/Profile/components/ReviewTimeline.js` |
| 回望聚合查询 | `src/shared/database/review.js`, `src/shared/database/pomodoro.js` |
| 设置页语言偏好入口 | `src/features/Profile/screens/ProfileScreen.js`, `src/shared/i18n/*` |

## 设置页语言合同

设置页允许承载全局语言偏好，但它只负责“选择偏好”和“解释当前接入范围”，不复制各业务页的本地化逻辑。语言偏好必须存储在共享 i18n context 中，页面通过 `t(key, fallback)` 读取文案；禁止在 Profile 内维护第二套翻译表，也禁止因为英文模式改变导航结构、数据库字段、删除/导入/导出语义。

当前语言切换是分阶段能力：Profile 设置页、主导航标题和已接入弹窗可以立即切换；未接入页面继续使用原中文文案。任何对外说明只能写“已接入语言系统的界面会立即更新”，不能宣称全 App 已完整英文版。

## 页面结构合同

回望页必须是“时间游记”，不是指标中心，也不是首页第二套导航。当前收敛为两部分：时间镜头 + 回望馆入口。禁止把规划 / 实体 / 想法拆成三个并列统计中心，也禁止把首页已有一级入口搬到回望页重复跳转。

1. 时间镜头：按近 7 日 / 近 30 日 / 近 90 日回看这段时间真实发生的专注变化。时间范围选择必须和专注趋势放在同一张图里，并复用系统胶囊选中态。时间镜头主指标显示“日均专注”，本段总专注只作为图轴辅助信息，文案用“总计”，不写“本段”。
2. 回望馆：只保留 `想法馆`、`规划馆`、`实体价值馆`、`旧物博物馆` 四个入口。卡内标题固定为“回望馆”；入口行使用标题内联小图标 + 左侧短归属名 + 右侧轻量指标胶囊，不使用大圆形图标列，不做 2x2 网格。想法馆只承接有迭代历史的想法；规划馆只承接已经超过结束日期且仍未完成 / 未告别的规划；实体价值馆展示同时具备日期和价格的实体数量与日均持有总价；旧物博物馆展示馆藏数量 / 告别档案。规划、实体仓库、想法首页仍是首页一级入口，回望页不得再提供“全部信息”网格或完整空间导航。
3. 最近新建对象不展示也不预加载：当前回望页不渲染、不查询范围内新建想法、想法堆、实体列表；页面只加载专注趋势、回望馆四个入口所需统计。

禁止新增第二套日期选择器或第二套范围选择器。`FocusTrendChart` 已经承担范围选择与日期选择，不能再恢复 `ReviewDateRail`，也不能把 `ReviewRangeSelector` 单独放在页面顶部。范围选择、专注趋势和本段总专注必须收在同一张时间镜头卡里，不拆成上下两张解释卡，也不在图表底部再放 KPI / 关键词摘要 rail。
空数据直接沉默，不显示“暂无”“这一天很安静”等压力空态。

## 展示标准

### 最近回望

最近回望只展示当前时间范围内真实发生过的痕迹，禁止展示全量资料或计划但未发生的内容。

| 区块 | 必须展示 | 禁止展示 |
|---|---|---|
| 时间镜头 | 近 7 日 / 近 30 日 / 近 90 日 + 系统胶囊范围切换 + 专注趋势 + 日均专注时长；总专注只允许作为辅助轴文案；图表必须按自然日补齐等分日期槽，零专注日也要保留轻标记 | 图外第二个范围选择器、首页时间河流、能量河流宽度、选中日 chip、底部 KPI / 关键词摘要 rail |
| 每日证据 | 不展示；选中日期只影响趋势图选中态 | 第二张趋势图、第二个日期选择器、做过 / 想过 / 照面 / 连接明细卡、空态文案 |

### 回望馆入口

回望馆是回望页底部唯一允许的沉淀入口区。它不复制首页，只承接已经跨过“当下发生”的结果。只允许四个轻量入口行：

- 想法馆：只收录 `thought_logs` 中有迭代记录的普通想法，指标显示 `N 条想法 · M 次迭代`，否则显示 `迭代档案`；左侧短归属名为“迭代沉淀”；行为进入 `ReviewThoughtMuseum` 路由。想法馆页面只展示迭代想法标题、迭代次数和最近迭代时间，禁止复刻想法首页分类胶囊、瀑布流或完整搜索。
- 规划馆：只收录 `plans.end_date < today` 且 `status NOT IN ('done','farewell','completed')` 的 goal / project / habit，指标显示 `N 个逾期规划`，否则显示 `时间档案`；左侧短归属名为“逾期未结”；行为进入 `ReviewPlanningMuseum` 路由。规划馆页面必须复用 `PlanPanoramaScreen` 的层级视觉与详情跳转，只把 scope 锁定为 `overdue`，禁止另做一套列表页、指标页或创建能力。
- 实体价值馆：同时有有效日期和有效价格时指标显示 `N 件记录 · ¥X/天`，否则显示 `价值档案`；左侧短归属名为“持有价值”；行为进入 `EntityValueMuseum` 路由。实体价值馆页面本体必须是价值查看列表，单个实体口径是 `价格 / 持有天数`，顶部主指标必须是所有实体日均持有价的加总，不是平均值。
- 旧物博物馆：有馆藏时指标显示 `N 件馆藏`，否则显示 `告别档案`；左侧短归属名为“告别馆藏”；行为进入 `Museum` 路由。
- 禁止：大圆形图标列、2x2 入口卡网格、铺馆藏卡片、铺价值实体卡片、恢复“全部信息”、恢复规划 / 实体 / 想法 / 图谱入口网格，或把首页一级空间作为回望页的第二套导航。

### 不重复标准

- 时间镜头只展示专注趋势，不展示首页已有空间入口。
- 最近新建实体不等于实体仓库；最近新建想法不等于全部想法；最近新建想法堆不等于分类管理。当前这些最近新建对象不在回望页铺开，也不作为页面预加载数据。
- 回望馆只作为入口，不作为最近回望内容流。
- 同一类信息不得同时以“最近新建列表”和“底部入口”两种形式铺在页面上。

## 数据合同

| 数据 | 来源 |
|---|---|
| 专注趋势与行动记录 | `focus_sessions` + `plans` + `habit_items` |
| 想法馆 | `thoughts.type='thought'` + `thought_logs` 聚合；排除日记分类、此刻胶囊、白板私有想法和无意义标题 |
| 规划馆 | `plans.type IN ('goal','project','habit')` + `end_date < today` + 未完成 / 未告别状态；`ReviewPlanningMuseum` 复用 `PlanPanoramaScreen` 的 `overdue` scope，点击回到 `SchedulePlanDetail` |
| 实体价值馆 | `items.date` 有效 + `items.price` 有效（兼容 basicProperties 日期/价格），排除待购买；告别实体按告别日期截止，未告别截止今天；价格解析必须拒绝负数和无效文本，并支持 `¥1,200` / `1.2万` 等常见输入；计数、总值、日均持有总价 + EntityValueMuseum 路由 |
| 旧物博物馆 | `items.status='告别'` 计数 + Museum 路由 |

最近新建对象不在回望页展示；后续若重新设计，仍不得读取或展示日记、此刻、实体触达、行动关联实体、想法连接实体，这些关系属于图谱和各自首页，不在回望页重复铺开。

## 禁止回归

- 禁止恢复 `TimeRiver`、`EnergyArc`、`ReviewDateRail`。
- 禁止恢复 `TagWeights`、能量权重设置、灵魂色权重配置入口。
- 禁止恢复「拥有 / 行动 / 创作」三 Tab 统计中心。
- 禁止把专注变化放回当下首页大图形。
- 禁止恢复“本段线索 / 这段痕迹 / 全部信息”作为回望页 UI 命名。
- 禁止恢复最近新建对象卡，或把最近新建想法 / 想法堆 / 实体直接铺回回望页。
- 禁止删除想法馆入口、规划馆入口、实体价值馆入口或旧物博物馆入口。
- 禁止在回望页内修改实体详情、实体价值馆详情或博物馆详情内部逻辑。

## 跨模块边界

- 当下首页只负责今天的行动场；专注变化内部结构归本 skill。
- 想法详情归 `mod-thought-editor`；规划详情归 `mod-goal-system`；实体详情、仓库首页、实体价值馆、博物馆详情归 `mod-warehouse`。本 skill 只复用 BioDetail / SchedulePlanDetail / EntityValueMuseum / Museum / MuseumDetail 入口。受保护边界见对应模块 skill。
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
