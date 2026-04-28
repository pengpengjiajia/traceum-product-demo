# 专注番茄钟与朝向

## 头部合同

头部有三个独立概念：

- `modeLabel`：当下 / 朝向，由 `isDaseinView` 或未来的 `viewMode` 决定。
- `contextTitle`：日期探索、上下文标题，由 `useTidalHeaderState` 决定。
- `focusEntry`：当下标题态的专注番茄钟入口，由 `onStartFocus` 决定。

禁止用 `displayedTitle === "当下"` 或 `displayedTitle === "朝向"` 决定按钮是否可点。标题是文案，模式是状态。

切换动画只能由 `useTidalHeaderState` 的标题 fade 承担；`handleToggleDaseinView` 内禁止调用 `LayoutAnimation.configureNext`，避免与列表/容器布局动画叠加。

## 朝向

- 朝向视图只重组同一批行动，不复制行动数据。
- 切换朝向不应重置日期、指针、记录器草稿或番茄钟。
- 右侧“全景”只在朝向模式且无日期探索标题时出现；左侧模式标题在无日期探索标题时可点击切换。

## 专注番茄钟

- 番茄钟入口必须在当下标题态可达；日期探索标题态不展示番茄钟入口，避免日期上下文和模式工具混排。
- 番茄钟可以从头部、行动或胶囊上下文进入，但保存逻辑只能在 `FocusTimer` / `useDaseinHandlers`。
- 专注计时不应改变行动投影坐标；完成后如果需要写行动完成记录，必须走行动数据层。

## 回归检查

- 当下/朝向切换必须走标题 fade，不走 `LayoutAnimation`。
- 朝向模式下无日期探索标题时能回到当下。
- 番茄钟入口在当下标题态、有无行动时都存在。
