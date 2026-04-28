# 当前意识指针

## 责任

当前意识指针负责表达“用户正在看哪一刻”。它可以处于当前时间、拖拽探索两种来源之一，但输出必须合并为唯一的 `effectiveMins`。

## 单一公式

```text
effectiveMins = isDragging ? dayYToTime(dragAbsY, railHeight, timeRange)
              : currentTimeMins
```

`src/features/Schedule/components/breathing-timeline/usePointerSystem.js` 是唯一拥有者。`NowPointerOverlay` 只负责视觉，`useTidalCapsuleState` 只负责胶囊语义。

## 拖拽合同

- 手势开始时冻结 `dragStartY`，拖动中用 `dragStartY + gs.dy` 得到绝对 Y。
- 拖动过程中如果 `effectiveMins` 触发 re-render，只允许用 `pointerDragY = dragAbsY - pointerY` 重基准，不得把实时 `pointerYRef.current` 当新起点。
- PanResponder 必须在 capture 阶段抢占垂直拖动，避免父级 ScrollView 先处理导致“不跟手”。
- release 时通过 ref 读取最新 `nowStr/timeRange`，禁止读初始闭包。
- 指针时间变化只更新指针、标签、胶囊；禁止触发行动投影重排。

## 胶囊语义

| 状态 | 胶囊动作 |
|---|---|
| 今天当前时间 | `记录想法` |
| 靠近 Moment | 查看该 Moment |
| 过去空点 | `记录行动` |
| 未来空点 | `安排行动` |

胶囊点击只打开对应入口，不直接写行动或想法数据。
