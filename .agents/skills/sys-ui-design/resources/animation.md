# 动画

## 同页切换（🔴 必须）

`setState` 前调 `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)`

适用：日期切换、Tab 切换、筛选/展开/折叠

## 聚光灯切换

淡入 200ms / 淡出 150ms，`useNativeDriver: false`（→ 详见 spotlight.md）

## 空状态

界面必须"活着"：≥ 6s 慢转图标，`Easing.linear`，`useNativeDriver: true`

## 触控

所有可点击元素用 `Bounceable`（弹簧缩放 0.96）替代 `TouchableOpacity`
