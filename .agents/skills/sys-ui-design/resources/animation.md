# 动画规范

## 🔴 同页切换动画（LayoutAnimation 铁律）

**同一页面内切换数据源导致布局变化时，必须在 `setState` 前调用 `LayoutAnimation`。**

```javascript
// ✅ 正确：切换前触发布局动画
const handleSwitch = (newValue) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setState(newValue);
};

// ❌ 错误：直接 setState → 列表硬切，无过渡
```

**适用场景**：日期切换、视角切换、Tab 切换、筛选/展开/折叠

**已有范例**：
- `DaseinView.js` — `setSelectedDate` 包装了 `LayoutAnimation`
- `TidalFlowSection.js` — `toggleDaseinView`

## 空状态氛围动画（Atmospheric Empty States）

**无数据时界面必须"活着"，不能死板。**

```javascript
Animated.loop(
    Animated.timing(spinValue, {
        toValue: 1,
        duration: 8000, // 8秒一圈，平静而非焦虑
        useNativeDriver: true,
        easing: Easing.linear,
    })
).start();
```

| 原则 | 规范 |
|------|------|
| 速度 | ≥ 6000ms 一圈，保持宁静 |
| 缓动 | `Easing.linear`（无卡顿循环） |
| 驱动 | `useNativeDriver: true` |
| 文案 | 诗意/鼓励（"今日无事，好好休息"） |
