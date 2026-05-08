# 当下行动列表与旧河床删除合同

## 当前真相

首页当下模块已经收敛为 `TidalNowStripPane -> ActionRow`：

- 行动按开始时间排序，未定时行动跟随其后进入同一列表。
- 时间只在行动锚点里表达，不再用独立河床、指针或自然标记撑开页面。
- 没有行动时保持安静空白，不展示 CTA、居中文案或“时间河床”。

## 已删除且禁止恢复

这些文件不再属于首页主链路，`npm run audit:tidal-pointer-layout` 会阻止它们回流：

- `QuietTimelinePane.js`
- `TimedTimelinePane.js`
- `TimelineRailMarkers.js`
- `NowPointerOverlay.js`
- `usePointerSystem.js`
- `useTidalCapsuleState.js`
- `useTidalMomentState.js`
- `ProjectedTimelineAction.js`
- `DaseinGlassCard.js`

如果未来重新设计旧河床形态，必须先重新定义产品语义和数据真相源，不能把这些旧实现恢复回来。

## 行动区高度

- `timelineLayout.js` 只保留行动区基础高度估算，不再保留投影行动排版算法。
- 行动列表自然增长并交给页面纵向滚动。
- 行动之间使用固定呼吸 gap；时间差只在开始时间/时长锚点中表达。
- 行动卡片里的图片预览跟随内容自然撑高：只在行动自身模板或行动关联想法确实有图片时显示紧凑缩略图，点击缩略图打开图片预览，不新增卡片外图片区。

## 横向时长 Scrubber

- 横向滑动行动只表示“本次投入了多少分钟”，不表示完成、取消或打开详情。
- 定时、未定时、无开始时间行动都走同一 `5m` 分钟步进；拖动反馈只能是 `Nm` 分钟胶囊。
- 每次横滑都从手指按下位置映射初始分钟：左侧约等于 `0m`，右侧约等于该行动最大时长，禁止已完成/已提交状态让下一次横滑默认从最大值开始。
- 禁止按 50%/过半阈值把无开始时间行动判完成，禁止在横滑链路里出现“已完成”、确认勾、`onCheckIn`/完成处理。
- 松手只提交分钟并做卡内涟漪淡出；完成态只能来自数据刷新或显式非横滑完成操作。

## 路由结构

`TidalTimelinePane` 只能做分支路由：

- `TidalNowStripPane`：当下主视图，统一承载定时与未定时行动。
- `TidalDaseinGroupsView`：朝向分组。

禁止在 `TidalTimelinePane` 里直接渲染旧河床、指针、投影行动或行动卡；禁止恢复 `UntimedActionsPanel`。
