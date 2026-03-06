---
description: 减熵 App 手势交互原则 — 涉及拉动/滑动手势必须遵守的准则
---

# 手势交互原则

> ⚠️ 本文件定义的交互行为已经过反复调试和用户验证。
> 修改前必须完整阅读本文件，确认不会破坏已有行为。

## 核心准则：跟手（Follow-Finger）

所有拉动/滑动触发的面板、覆盖层、抽屉交互 **必须** 遵循以下原则：

### 1. 跟手移动
- 面板/覆盖层的位置必须实时跟随手指移动，不能在滑动过程中直接触发动画
- 使用 `Animated.Value` 追踪手指位移，覆盖层的 `translateY`/`translateX` 直接绑定该值
- **所有 `setValue()` + `Animated.timing` 混用场景必须使用 `useNativeDriver: false`**

### 2. 松手决策
- **只有在用户松手（手指离开屏幕）时** 才判断是否超过阈值：
  - 超过阈值 → 动画完成打开
  - 未超过阈值 → 动画弹回原位
- 绝对不能在滑动过程中自动触发打开

### 3. 阈值振动
- 在拉动过程中越过阈值点时，给一次 `Haptics.impactAsync(Heavy)` 振动反馈
- 这个振动是"门槛提示"，告诉用户"松手就会打开"
- 如果用户把手指拉回阈值以内，不应该触发打开

### 4. 动画参数
- 打开动画：`Animated.timing`, `duration: 350-450ms`
- 关闭/弹回动画：`Animated.timing`, `duration: 200-300ms`（打开和关闭速度应一致或接近）
- 避免使用 `Animated.spring` 做此类交互，因为弹簧的不可预测性会削弱跟手感

### 5. 动画锁（graphAnimating）
- 松手后 iOS ScrollView 会自动弹回 offset=0，触发 `onScroll` 的 else 分支
- **必须** 在 `onScrollEndDrag` 中设置动画锁 `ref`，阻止弹回期间 scroll 事件重置动画值
- 动画的 `.start(() => { lock.current = false })` 回调中释放锁

### 6. 防误触：dragFromTop 检查
- 对于 ScrollView 内容较多的场景（如 HomeScreen），必须记录 `onScrollBeginDrag` 的起始 offset
- 只有从顶部（offset ≤ 10）开始的拖拽才允许触发面板
- 防止从页面中间快速滑到顶部时惯性 overscroll 误触

---

## 已保护的交互清单

### 1. 关系图谱下拉（DaseinView.js）
| 参数 | 值 | 说明 |
|------|------|------|
| 阈值 | 120px | 需要拉 120px 才振动并可触发 |
| 跟手 | 1:1 | `graphPeekAnim.setValue(Math.abs(offsetY))` |
| 打开动画 | 400ms | `toValue: SCREEN_HEIGHT` |
| 弹回动画 | 200ms | `toValue: 0` |
| 关闭动画 | 250ms | 按钮关闭时 |
| 动画锁 | `graphAnimating` ref | 防止弹回重置 |
| 驱动 | `useNativeDriver: false` | 因为 `setValue()` 是 JS 端 |

**关键文件和行为 — ⚠️ 勿修改：**
- `DaseinView.js` 的 `handleScroll` / `handleScrollEndDrag` / `graphPeekAnim` / `graphAnimating`
- `GraphOverlay.js` 的 `peekAnim.interpolate` transform 和 `visible` 条件渲染 GraphView

### 2. 最近实体面板下拉（HomeScreen.js）
| 参数 | 值 | 说明 |
|------|------|------|
| 阈值 | 100px | 需要拉 100px 才振动并可触发 |
| 跟手 | 1:1 | `recentPanelAnim.setValue(Math.abs(y) * 1.0)` |
| 速度阈值 | 1.5 | 快速轻扫不触发 |
| 打开动画 | 300ms | `toValue: RECENT_PANEL_MAX (200)` |
| 关闭动画 | 300ms | 与打开速度一致 |
| 防误触 | `scrollDragStartY ≤ 10` | 只有从顶部开始拖才允许 |
| 驱动 | `useNativeDriver: false` | 因为控制 `maxHeight` |

**关键文件和行为 — ⚠️ 勿修改：**
- `HomeScreen.js` 的 `onScrollBeginDrag` / `onScroll` listener / `onScrollEndDrag`
- `useHomeData.js` 的 `recentPanelAnim` / `openRecentPanel` / `closeRecentPanel`
- `RecentItemsPanel.js` 的 `maxHeight` / `opacity` 插值（inputRange `[0, 200]`）

### 3. 日历事件拖动（ActionCalendarView.js）
| 参数 | 值 | 说明 |
|------|------|------|
| 长按触发 | 400ms | PanResponder + setTimeout |
| 移动取消阈值 | 10px | 移动超过 10px 取消长按 |
| ScrollView 协商 | `onPanResponderTerminationRequest` | 长按前 true，长按后 false |
| RNGH 隔离 | `Gesture.Native().disallowInterruption(true)` | 防止 GestureDetector 抢夺 |

**关键文件和行为 — ⚠️ 勿修改：**
- `ActionCalendarView.js` 的 `EventBlock` PanResponder + `Gesture.Native()` 包裹
- `ActionWeekView.js` 的 `WeekEventBlock` PanResponder（相同架构）
- `GraphOverlay.js` 的 `visible && <GraphView>` 条件渲染（防 WebView 拦截触摸）

---

## ScrollView 场景的实现模板

```javascript
// 状态
const peekAnim = useRef(new Animated.Value(0)).current;
const hasPassedThreshold = useRef(false);
const animating = useRef(false); // ⚠️ 动画锁必须有

// onScroll — 跟手
const handleScroll = (e) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    if (isOpen || animating.current) return; // ⚠️ 动画锁检查
    if (offsetY < 0) {
        peekAnim.setValue(Math.abs(offsetY)); // 实时跟手
        if (Math.abs(offsetY) > THRESHOLD && !hasPassedThreshold.current) {
            hasPassedThreshold.current = true;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        }
        if (Math.abs(offsetY) <= THRESHOLD) {
            hasPassedThreshold.current = false;
        }
    } else {
        peekAnim.setValue(0);
        hasPassedThreshold.current = false;
    }
};

// onScrollEndDrag — 松手决策
const handleScrollEndDrag = (e) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    if (offsetY < -THRESHOLD) {
        animating.current = true; // ⚠️ 加锁
        Animated.timing(peekAnim, {
            toValue: TARGET, duration: 400, useNativeDriver: false,
        }).start(() => { animating.current = false; }); // ⚠️ 解锁
    } else if (offsetY < 0) {
        animating.current = true;
        Animated.timing(peekAnim, {
            toValue: 0, duration: 200, useNativeDriver: false,
        }).start(() => { animating.current = false; });
    }
};
```

## 覆盖层样式

```javascript
// 覆盖层使用 peekAnim 控制位置
<Animated.View style={{
    transform: [{
        translateY: peekAnim.interpolate({
            inputRange: [0, SCREEN_HEIGHT],
            outputRange: [-SCREEN_HEIGHT, 0],
        }),
    }],
    pointerEvents: visible ? 'auto' : 'none', // ⚠️ 必须有
}} />
```
