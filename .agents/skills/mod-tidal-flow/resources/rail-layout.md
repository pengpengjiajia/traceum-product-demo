# Rail 与行动投影

## Rail 是历史坐标真相源

历史呼吸轴、自然标记、Moment、当前意识指针仍必须通过 `dayTimeToY` 投影到同一条 Rail。首页当下主视图不再用 Rail 撑开当天行动，而是用 `TidalNowStripPane -> ActionRow` 的行动锚点列表承载当天具体行动。

## 高度策略

- 首页当下主视图没有行动时保持安静空白，禁止显示居中空态、CTA 或压力文案。
- 定时行动按开始时间排序；未定时行动跟随其后进入同一个 `ActionRow` 列表，不能再开独立面板。
- 行动之间使用固定呼吸 gap，时间差只在开始时间/时长锚点中表达，不再用 Rail 高度撑开列表。
- 行动越多，列表自然增长并交给页面纵向滚动。

## 投影层规则

- `TidalNowStripPane` 只能排序并渲染 `ActionRow`，禁止恢复独立时间河床、当前指针胶囊、旧未定时行动面板或第二套行动卡。
- `ActionRow` 是当下、朝向、未定时行动的唯一行动行视觉合同。
- 历史/旧投影工具若仍存在，只能服务非首页主行动列表；不得被 `TidalTimelinePane` 重新接回主链路。

## 路由结构

`TidalTimelinePane` 只能做分支路由：

- `TidalNowStripPane`：当下主视图，统一承载定时与未定时行动。
- `TidalDaseinGroupsView`：朝向分组。

禁止在 `TidalTimelinePane` 里直接渲染 Rail、指针、投影行动或行动卡；禁止恢复 `UntimedActionsPanel`。
