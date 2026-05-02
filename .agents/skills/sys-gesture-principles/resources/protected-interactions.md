# 已保护的交互清单

> ⚠️ 以下交互行为已经过反复调试和用户验证。修改前必须完整阅读。

## 1. 关系图谱下拉（useOverlayGesture.js）
- 阈值 120px，跟手 1:1，spring 14/2 打开，spring 20/0 弹回
- 松手才提交：move/scroll 阶段只允许跟手和阈值振动；曾经滑过阈值、速度足够、或历史 track 值都不能直接打开。松手时必须按 `lastDirection` 单向决策，只能处理 graph 或 settings 之一，并用最终拉动距离重新判断是否仍超过 120px。
- 阈值振动是双向边界反馈：从阈值内上穿到阈值外震一次，从阈值外退回阈值内再震一次；不能在同一侧连续重复震动。
- 设置页底部越界距离必须以 `maxScrollY = max(0, contentHeight - viewportHeight)` 为基准，不能用 `offsetY + viewportHeight - contentHeight`；短内容页面在静止时不能天然触发设置页。
- 短内容页面仍必须整屏可上下拖动：外层 ScrollView 的 `contentContainerStyle` 必须覆盖整屏（如 `flexGrow: 1`），iOS 必须启用 `alwaysBounceVertical`，否则空白区不会稳定参与下拉图谱/上滑设置手势。
- 关键：`handleScroll` / `handleScrollEndDrag` / `graphPeekAnim` / `graphAnimating`
- 节点点击导航：`handleGraphNodePress` → type-based 路由（thought→BioDetail, item→AddItem, plan→PlanDetail）

## 2. 最近实体面板下拉（HomeScreen.js）
- 阈值 100px，速度阈值 1.5，防误触 `scrollDragStartY ≤ 10`
- 关键：`recentPanelAnim` / `openRecentPanel` / `closeRecentPanel`

## 3. 日历事件拖动（ActionCalendarView.js）
- 长按 400ms，移动 >10px 取消长按
- 关键：`EventBlock` PanResponder + `Gesture.Native()` 包裹

## Gesture.Pinch 实现模板

> ⚠️ **绝不使用 Responder 系统做多指手势**。必须用 `Gesture.Pinch()`。

```javascript
const pinchGesture = useMemo(() =>
    Gesture.Pinch()
        .onStart(() => {
            pinchRef.current.baseValue = valueRef.current;
        })
        .onUpdate((e) => {
            const newVal = clamp(pinchRef.current.baseValue * e.scale, MIN, MAX);
            if (pinchRafId.current) cancelAnimationFrame(pinchRafId.current);
            pinchRafId.current = requestAnimationFrame(() => {
                setValue(newVal);
            });
        })
        .onEnd(() => {
            if (pinchRafId.current) cancelAnimationFrame(pinchRafId.current);
        }),
[]);
```

## 轴锁定：水平手势 vs 纵向滚动

> **铁律：水平 PanResponder 激活时，必须锁定父级 ScrollView 纵向滚动。**

```javascript
// 父组件
const [scrollLocked, setScrollLocked] = useState(false);
<ScrollView scrollEnabled={!scrollLocked}>
  <HorizontalSlider onScrollLock={setScrollLocked} />
</ScrollView>

// 子组件 PanResponder
onPanResponderGrant: () => { onScrollLock?.(true); },
onPanResponderRelease: () => { onScrollLock?.(false); },
onPanResponderTerminate: () => { onScrollLock?.(false); }, // 别忘了！
```

## ⛔ 常见错误

| ❌ 错误 | ✅ 正确 |
|--------|--------|
| Responder 做多指 | `Gesture.Pinch()` |
| `onUpdate` 直接 `setState` | `requestAnimationFrame` 包一层 |
| 闭包读 state | `xxxRef.current`（Ref-Sync） |
| 忘记 `onEnd` 清理 rAF | `cancelAnimationFrame()` |
| 水平拖拽不锁 ScrollView | `onScrollLock` 模式 |
| 只在 `Release` 解锁 | `Terminate` 也必须解锁 |
