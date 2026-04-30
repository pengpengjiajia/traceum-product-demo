# 当下行动模块 — 后续路线

> 后续路线只能建立在当前主链路上：`TidalNowStripPane -> ActionRow`。不恢复旧时间河床。

## 行动列表细化

- 优化行动锚点密度：保证多行动时标题、时间、地点不重叠。
- 为长正文行动提供可控折叠，不让单个行动吞掉整屏。
- 保持未定时行动进入同一列表，不新增第二套面板。

## 记录与专注

- 当下记录继续只写当日日记，不回到“想法 Tab”。
- 番茄钟完成后只走行动数据层，不直接改行动布局。

## 朝向视图

- 朝向只重组同一批行动，不复制数据源。
- 如需展示目标/项目上下文，先扩展 `renderAction` 或 `ActionRow` 元信息，不新增并行卡片体系。

## 禁止路线

- 不恢复 `QuietTimelinePane` / `TimedTimelinePane`。
- 不恢复 `NowPointerOverlay` / `usePointerSystem`。
- 不恢复 `ProjectedTimelineAction` 绝对定位投影。
- 不把自然标记、MomentBubble、河床长按作为当前发布前功能。
