# Rail 与行动投影

## Rail 是坐标真相源

所有定时行动、自然标记、Moment、当前意识指针都必须通过 `dayTimeToY` 投影到同一条 Rail。行动列表 layout 只能服务于触感或文字避让，不能反推时间坐标。

## 高度策略

- 当下卡片有基础高度下限，保证无行动时仍有完整日内河床。
- 定时行动越多，Rail 根据行动密度增高；如果超过首屏，交给页面纵向滚动。
- 行动之间的真实时间间隔必须有高度，禁止把定时行动压成普通列表。
- 完全没有行动时只显示 Rail、自然标记、当前指针；禁止显示居中空态、CTA 或压力文案。
- 有行动但没有定时行动时，显示空河床 + 未定时行动面板；这不是“没有行动”。

## 投影层规则

- 行动圆点是真实时间点，标题/标签是可读文字层。
- 密集行动只允许文字层避让，圆点不得被移动。
- `packProjectedActionRows` 禁止接收 `pointerY/effectiveMins`。
- 指针遮挡行动时只能调整指针视觉层，不能让指针推动行动排版。

## 路由结构

`TidalTimelinePane` 只能做分支路由：

- `QuietTimelinePane`：无定时行动或空河床。
- `TimedTimelinePane`：定时行动投影 + 指针 overlay。
- `UntimedActionsPanel`：未定时行动列表。
- `TidalDaseinGroupsView`：朝向分组。

禁止在 `TidalTimelinePane` 里直接渲染 Rail、指针、投影行动或行动卡。
