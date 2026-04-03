# 动画

## 动画铁律（🔴 全局强制）

| 铁律 | 规范 | 错误后果 |
|------|------|----------|
| **exit-faster-than-enter** | 退出动画时长 = 进入的 60~70% | 用户感觉卡顿、界面拖沓 |
| **spring 物理曲线** | 进入动画优先用 `spring({ damping, stiffness, mass })`；退出用 `timing` 更果断 | linear 或 bezier 进入动画没有弹簧感 |
| **可中断** | 每个动画窗口/条界壳必须用 ref 存储，新动画开始前调 `.stop()` | 快速切换时动画叠加 |

### 参考参数（已分隔的实现）

| 组件 | 进入 | 退出 |
|--------|------|------|
| DialogModal | spring(damping 22, stiffness 340, mass 0.8) + fade 180ms | timing 120ms |
| GlassEditBar | spring(damping 28, stiffness 280, mass 1) | timing 280ms |
| 光晕切换迹象 | fade-in 200ms | fade-out 150ms |

---

## 同页切换（🔴 必须）

`setState` 前调 `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)`

适用：日期切换、Tab 切换、筛选/展开/折叠

## 聚光灯切换

淡入 200ms / 淡出 150ms，`useNativeDriver: false`（→ 详见 spotlight.md）

## 空状态

界面必须"活着"：≥ 6s 慢转图标，`Easing.linear`，`useNativeDriver: true`

## 触控

所有可点击元素用 `Bounceable`（弹簧缩放 0.96）替代 `TouchableOpacity`
