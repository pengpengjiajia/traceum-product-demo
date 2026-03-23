# 聚光灯光晕

> 有颜色 → 必有同色 `shadowColor` = `backgroundColor` + 祖先 `overflow: 'visible'`

## 三档

| 档 | shadowOpacity | shadowRadius | 场景 |
|---|---|---|---|
| 聚光灯 | 0.50–0.60 | 14–20 | 选中日期、主按钮 |
| 呼吸光 | 0.30–0.40 | 8–12 | Tab 高亮、能量 glow |
| 微光 | 0.15–0.25 | 4–6 | 次按钮、完成圆点 |

## 切换动画

```javascript
// 淡入 200ms / 淡出 150ms，useNativeDriver: false
Animated.timing(glowAnim, { toValue: 1, duration: 200, useNativeDriver: false });
Animated.timing(glowAnim, { toValue: 0, duration: 150, useNativeDriver: false });
```

## ⛔ 禁止

- shadowColor ≠ backgroundColor
- 父容器 `overflow: 'hidden'` 裁切光晕
- 用 `borderColor` 做聚光灯（iOS 不渲染）
- 大面积卡片上用聚光灯档

## 范例

`DraggablePillRow.js` — 双层 overflow + 聚光灯淡入淡出标杆
