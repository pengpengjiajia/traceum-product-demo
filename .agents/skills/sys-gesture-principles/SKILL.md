---
name: sys-gesture-principles
description: Traceum 手势交互原则 — 涉及拉动/滑动/捏合手势时必须自动遵守
depends: [sys-dev-principles]
---

# 手势交互原则

> 适用场景：**涉及任何拖拽、滑动、捏合、PanResponder 手势**。AI 必须自动加载此 Skill。

## 铁律速查

| # | 铁律 | 一句话 |
|---|------|-------|
| 1 | **跟手移动** | 面板位置实时跟随手指，`setValue()` 直接设值 |
| 2 | **松手决策** | 只有松手时判断是否超过阈值，滑动过程中不自动触发 |
| 3 | **阈值振动** | 上穿阈值 `Haptics.impactAsync(Heavy)`，退回阈值内再触发一次，边界两侧各只触发一次 |
| 4 | **动画锁** | 松手后用 `graphAnimating` ref 阻止 iOS ScrollView 弹回触发 onScroll |
| 5 | **防误触** | `onScrollBeginDrag` 起始 offset ≤ 10 才允许触发面板 |
| 6 | **轴锁定** | 水平 PanResponder 激活 → 锁父级 ScrollView 纵向滚动 |
| 7 | **滑动 vs 点击隔离** | 包含 TextInput/编辑器的 ScrollView 必须设 `keyboardDismissMode="on-drag"`，严禁 `"none"`。滑动时只执行滑动，绝不可触发点击呼出键盘 |
| 8 | **Responder tap 守卫** | 用 `onStartShouldSetResponder` 做点击检测时，**必须**在 `onResponderGrant` 记录起始坐标、`onResponderMove` 中检测移动距离（>5px 标记为滑动），`onResponderRelease` 中只在非滑动时才执行动作。严禁 `onResponderRelease` 直接触发操作 |
| 9 | **优先原生导航手势** | 详情页若需要 iOS 右滑返回露出上一页，必须优先使用 native stack `presentation: "card"`，不要用 RN `Modal` + PanResponder 模拟主导航返回 |
| 10 | **短内容整屏命中** | 依赖 ScrollView 上下拉/回弹的页面，短内容也必须让 `contentContainerStyle` 覆盖整屏（如 `flexGrow: 1`），iOS 必须启用 `alwaysBounceVertical`，禁止只有卡片/文本附近能拖动 |

## 动画参数

| 场景 | 方式 |
|------|------|
| 跟手 | `anim.setValue()` 直接设值 |
| 打开 | `spring speed: 14, bounciness: 2` |
| 弹回/关闭 | `spring speed: 16~20, bounciness: 0` |

## Bounceable 缩放规范

| `scaleTo` | 适用 |
|-----------|------|
| `0.97` | 大面积（行动条目、目标卡片） |
| `0.94` | 中等卡片（Dashboard 指标方框） |
| `0.88` | 小按钮（打卡圆圈） |

## 深入资源（按需加载）

| 关键词 | 资源文件 | 内容 |
|--------|---------|------|
| 具体参数、已保护交互、Pinch模板、轴锁定模板 | `resources/protected-interactions.md` | 4 个已保护交互的精确参数 + 代码模板 + 错误对照表 |

## 核查清单

- [ ] 🔴 面板位置实时跟手 `setValue()` 直接设值？
- [ ] 🔴 松手时才判断阈值，滑动中不自动触发？
- [ ] 🔴 短内容页面的 ScrollView 是否整屏命中，并保持 iOS 纵向 bounce？
- [ ] 🔴 包含编辑器的 ScrollView 使用了 `keyboardDismissMode="on-drag"`？
- [ ] 🟡 水平 Pan 激活时锁定父级纵向滚动？
- [ ] 🟡 可点击元素用了 Bounceable？
