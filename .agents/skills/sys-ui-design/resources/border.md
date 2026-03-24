# 边框规范

> **核心原则：边框是呼吸线，不是装饰。高级 UI 用阴影浮起而非边框隔离。**

## 两档边框

| 档位 | borderWidth | 场景 |
|------|------------|------|
| **纱** | `StyleSheet.hairlineWidth` | 一切默认态（胶囊、列表行、毛玻璃反光） |
| **框** | `1.5–2.5` | 仅选中态 / 灵魂色标记 |

> 绝大多数场景只需要**纱**。**框**仅用于用户主动选中的元素。

## borderColor 配方

```
骨架态:    rgba(0, 0, 0, 0.08)         浅色
           rgba(255, 255, 255, 0.08)    深色

毛玻璃:    rgba(255, 255, 255, 0.6)     反光

灵魂色:    soulColor + '60'             用户赋色标签

选中态:    rgba(聚光色, 0.3)            + 同色 shadowColor 聚光灯
```

## 标杆（仓库页胶囊 DraggablePillRow）

```javascript
// 未选中 — 纱档
borderWidth: StyleSheet.hairlineWidth,
borderColor: 'rgba(150, 150, 150, 0.12)',

// 选中 — 聚光灯驱动，border 只是辅助
backgroundColor: '#6C5CE7',
borderColor: 'rgba(108, 92, 231, 0.3)',
shadowColor: '#6C5CE7',
shadowOpacity: 0.35,
```

## ⛔ 禁止

| ❌ | ✅ |
|---|---|
| `borderColor: '#E0E0E0'` 硬编码 | `rgba(0,0,0,0.08)` |
| `borderWidth: 1` 做边框 | `StyleSheet.hairlineWidth` |
| 选中态只改 borderColor | 必须加 shadowColor 聚光灯 |
| 深浅模式同一个 borderColor | rgba 自适应 |
