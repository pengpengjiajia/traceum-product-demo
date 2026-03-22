# 🔴 打破边界的聚光灯光晕

**所有按钮和交互元素的选中/激活态，必须使用"打破边界"的同色光晕。**

## 核心技术：两个缺一不可

```javascript
// 1️⃣ 元素自身：同色阴影（shadowColor = backgroundColor）
activeButton: {
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',       // ← 阴影色 = 自身颜色
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 6,
}

// 2️⃣ 所有祖先容器：必须允许溢出！
<View style={{ overflow: 'visible' }}>
    <View style={activeButton} />
</View>
```

> ⚠️ iOS 上 `borderColor` **不参与** shadow 渲染！必须用 `backgroundColor` 作为色源。

## 三档光晕强度

| 档位 | shadowOpacity | shadowRadius | 适用场景 |
|------|-------------|-------------|---------|
| **聚光灯** | `0.50~0.60` | `14~20` | 当前选中日期、主操作按钮 |
| **呼吸光** | `0.30~0.40` | `8~12` | Tab 高亮、能量条 glow |
| **微光** | `0.15~0.25` | `4~6` | 次级按钮、完成状态圆点 |

## 切换动画（聚光灯淡入淡出）

Tab/按钮切换时，聚光灯必须有**淡入淡出**动画，不能硬切：

```javascript
// 每个元素一个 Animated.Value(0~1)
const glowAnim = new Animated.Value(isActive ? 1 : 0);

// 淡入（200ms）
Animated.timing(glowAnim, { toValue: 1, duration: 200, useNativeDriver: false }).start();
// 淡出（150ms，稍快）
Animated.timing(glowAnim, { toValue: 0, duration: 150, useNativeDriver: false }).start();

// 插值驱动
const animatedShadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1], outputRange: [0.04, 0.50],
});
const animatedBgColor = glowAnim.interpolate({
    inputRange: [0, 1], outputRange: ['rgba(255,255,255,0.5)', 'rgba(108,92,231,1)'],
});
```

> `useNativeDriver: false` 因为要动画化 backgroundColor 和 shadow。

## ⛔ 禁止

```
❌ shadowRadius < 4 的"不发光的阴影"用于选中态
❌ shadowColor 和 backgroundColor 不一致
❌ 父容器 overflow: 'hidden' 裁切光晕
❌ 大面积卡片使用聚光灯档（应只用于小元素）
❌ 用 borderColor 做聚光灯（iOS 不渲染 shadow）
```

## 已有范例

- `DraggablePillRow.js` — 分类 Tab 聚光灯淡入淡出动画
- `DaseinView.styles.js` — 意识指针金色聚光灯
- `TidalEnergyRow` — 行动卡片灵魂色竖条聚光灯
