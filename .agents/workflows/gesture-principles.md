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
- 跟手阶段：`peekAnim.setValue()` 直接设值（JS 端，不用动画）
- 松手决策：`Animated.spring` + `useNativeDriver: true`
  - 打开：`speed: 14, bounciness: 2`
  - 弹回/关闭：`speed: 16∼20, bounciness: 0`
- **驱动规则**：`onScroll` 中的 `setValue()` 是 JS 端操作，但松手后的动画可以用 `useNativeDriver: true`，因为松手后不再调用 `setValue()`

### 5. 动画锁（graphAnimating）
- 松手后 iOS ScrollView 会自动弹回 offset=0，触发 `onScroll` 的 else 分支
- **必须** 在 `onScrollEndDrag` 中设置动画锁 `ref`，阻止弹回期间 scroll 事件重置动画值
- 动画的 `.start(() => { lock.current = false })` 回调中释放锁

### 6. 防误触：dragFromTop 检查
- 对于 ScrollView 内容较多的场景（如 HomeScreen），必须记录 `onScrollBeginDrag` 的起始 offset
- 只有从顶部（offset ≤ 10）开始的拖拽才允许触发面板
- 防止从页面中间快速滑到顶部时惯性 overscroll 误触

---

## 微交互与触觉反馈 (Micro-interactions & Tactile Motion)

不再使用廉价的透明度变化 (`TouchableOpacity`)，全面拥抱基于真实物理规律的弹簧缩放。

### 1. 核心组件 `Bounceable`
所有可点击元素必须使用 `@shared/components/ui/Bounceable` 包裹。
- **按下 (Press In)**：快速物理收缩（`speed: 40, bounciness: 0`），传达干脆有力的点击收紧感。
- **松开 (Press Out)**：弹性释放（`speed: 24, bounciness: 4`），传达轻微的阻尼与物理复原感。
- **驱动方式**：全程 `useNativeDriver: true` 保障 60fps。

### 2. 缩放尺度 (Scale) 规范
根据组件的视觉质量（Visual Mass）决定缩放极值：
- **`scaleTo={0.97}`**：用于大面积元素（如完整的行动条目、目标卡片、时间河流卡片、日记卡片）。面积大，微小的缩放即有明显反馈。
- **`scaleTo={0.94}`**：用于中等卡片（如 Dashboard 的 4 个指标小方框）。
- **`scaleTo={0.88}`**：用于小而独立的按钮（如打卡圆圈 `Ionicons name="checkmark-circle"`）。面积小，需要更深的形变才能产生足够的触觉沉浸感。

---

## 已保护的交互清单

### 1. 关系图谱下拉（DaseinView.js）
| 参数 | 值 | 说明 |
|------|------|------|
| 阈值 | 120px | 需要拉 120px 才振动并可触发 |
| 跟手 | 1:1 | `graphPeekAnim.setValue(Math.abs(offsetY))` |
| 打开动画 | spring 14/2 | `useNativeDriver: true`, `toValue: SCREEN_HEIGHT` |
| 弹回动画 | spring 20/0 | `useNativeDriver: true`, `toValue: 0` |
| 关闭动画 | spring 16/0 | 按钮关闭时，稳定回调 `handleCloseGraph` |
| 动画锁 | `graphAnimating` ref | 防止弹回重置 |
| 驱动 | 混合 | 跟手 `setValue()` JS端 / 松手 `spring` 原生端 |

**关键文件和行为 — ⚠️ 勿修改：**
- `DaseinView.js` 的 `handleScroll` / `handleScrollEndDrag` / `graphPeekAnim` / `graphAnimating`
- `DaseinView.js` 的 `handleCloseGraph` / `handleGraphNodePress` / `handleCloseSettings`（稳定 useCallback 回调）
- `GraphOverlay.js` 的 `peekAnim.interpolate` transform 和 `visible` 条件渲染 GraphView

> **模块注意**：手势逻辑仍在 `DaseinView.js`，数据加载在 `useDaseinData.js`，
> 子组件 `GoalHierarchyTabs.js` / `LinkedThoughtsSection.js` / `TimeRiver` 不涉及手势。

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
        Animated.spring(peekAnim, {
            toValue: TARGET, useNativeDriver: true,
            speed: 14, bounciness: 2,
        }).start(() => { animating.current = false; }); // ⚠️ 解锁
    } else if (offsetY < 0) {
        animating.current = true;
        Animated.spring(peekAnim, {
            toValue: 0, useNativeDriver: true,
            speed: 20, bounciness: 0,
        }).start(() => { animating.current = false; });
    }
};
```

### 4. 时间河流捏合缩放（TimeRiver.js）
| 参数 | 值 | 说明 |
|------|------|------|
| 手势 | `Gesture.Pinch()` | RNGH 原生线程，非 Responder |
| 范围 | 7–90 天 | 连续线性，非离散跳档 |
| 节流 | `requestAnimationFrame` | 每帧最多一次 setState |
| 状态同步 | `activeDaysRef` | ref 镜像避免闭包陷阱 |
| Haptic | 跨过 14/30/90 时 Light | 快捷档位触觉提示 |

**关键文件和行为 — ⚠️ 勿修改：**
- `TimeRiver.js` 的 `pinchGesture` / `pinchRef` / `activeDaysRef` / `GestureDetector`

---

## Gesture.Pinch 缩放实现模板

> ⚠️ **绝不使用 Responder 系统做多指手势**。Responder 的 `onMoveShouldSetResponder` 在多指场景下会导致抽搐（每帧 setState → 完整组件重渲染）。必须使用 `react-native-gesture-handler` 的 `Gesture.Pinch()`。

### 核心原则
1. **RNGH 原生线程**：`Gesture.Pinch()` 在原生线程识别手势，不阻塞 JS
2. **rAF 节流**：`onUpdate` 中用 `requestAnimationFrame` 批量合并，避免 60fps 全量重渲染
3. **Ref-Sync 模式**：用 `useRef` 镜像 state（如 `activeDaysRef.current = days`），在手势回调中读 ref 而非闭包中的 state
4. **基线快照**：`onStart` 中记录初始值到 `ref`，`onUpdate` 中基于 `基线 × scale` 计算

```javascript
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

// ── 状态 ──
const [value, setValue] = useState(initialValue);
const valueRef = useRef(value);
valueRef.current = value; // Ref-Sync：始终同步最新 state

const pinchRef = useRef({ baseValue: value });
const pinchRafId = useRef(null);

// ── 手势 ──
const pinchGesture = useMemo(() =>
    Gesture.Pinch()
        .onStart(() => {
            pinchRef.current.baseValue = valueRef.current; // 快照当前值
        })
        .onUpdate((e) => {
            const newVal = clamp(pinchRef.current.baseValue * e.scale, MIN, MAX);
            if (newVal !== valueRef.current) {
                if (pinchRafId.current) cancelAnimationFrame(pinchRafId.current);
                pinchRafId.current = requestAnimationFrame(() => {
                    setValue(newVal); // 每帧最多一次
                });
            }
        })
        .onEnd(() => {
            if (pinchRafId.current) cancelAnimationFrame(pinchRafId.current);
        }),
[]);

// ── JSX ──
<GestureDetector gesture={pinchGesture}>
    <View collapsable={false}>
        {/* collapsable={false} 必须！否则 Android 可能合并 View 导致手势失效 */}
    </View>
</GestureDetector>
```

### 常见错误

| ❌ 错误做法 | ✅ 正确做法 |
|------------|------------|
| Responder `onMoveShouldSetResponder` 做多指 | `Gesture.Pinch()` |
| `onUpdate` 直接 `setState` | `requestAnimationFrame` 包一层 |
| 闭包读 `days` state | `activeDaysRef.current` |
| `useMemo` 依赖 `[days]` | 依赖 `[]`，通过 ref 读最新值 |
| 忘记 `onEnd` 清理 rAF | `cancelAnimationFrame(pinchRafId.current)` |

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