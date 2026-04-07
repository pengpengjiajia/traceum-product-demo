# 材质体系

> 阴影、毛玻璃、边框、动画 — 一切「物理感」的统一规范。

## 一、三层弥散阴影（L2·悬浮专用）

用 3 个嵌套 View 模拟现实光照：

| 层 | 职责 | opacity 系数 | radius 系数 |
|----|------|------------|------------|
| 第3层（最外） | 氛围光 | × 0.3 | × 2.5 |
| 第2层（中间） | 弥散光 | × 0.4 | × 1.2 |
| 第1层（最内） | 本影 | × 1.0 | × 1.0 |

> `shadowOffset` 一律 `{0, 0}`。

### 两种状态（同一套 shadow 层，只变颜色和强度）

| 参数 | 纯粹悬浮（未选中） | 颜色悬浮（选中） |
|------|------------------|----------------|
| `shadowColor` | `#000000` | 灵魂色 |
| `shadowOpacity` 基础值 | **`0.06`（上限）** | **`0.35`** |
| `shadowRadius` 基础值 | **`3`** | **`10`** |

```javascript
// 插值过渡
const opacity = glowAnim.interpolate({ inputRange: [0,1], outputRange: [0.06, 0.35] });
const radius  = glowAnim.interpolate({ inputRange: [0,1], outputRange: [3, 10] });
const color   = glowAnim.interpolate({ inputRange: [0,1], outputRange: ['#000', pillColor] });
```

## 二、毛玻璃三层（从底到顶）

```jsx
{/* 1. 毛玻璃 */}
<BlurView intensity={isActive ? 0 : 25} tint="default" style={StyleSheet.absoluteFill} />

{/* 2. 颜色叠加 */}
<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: animatedBgColor }]} />

{/* 3. Inner Bevel 微倒角（仅上下边框） */}
<View style={[StyleSheet.absoluteFill, {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(255,255,255,0.7)',
    borderBottomColor: 'rgba(0,0,0,0.05)',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
}]} pointerEvents="none" />
```

> ❌ 禁止用 `LinearGradient` 做 Inner Bevel — `transparent` 在 RN 中 = 黑色 0% 透明度

## 三、边框

### 两档边框

| 档位 | borderWidth | 场景 |
|------|------------|------|
| **纱** | `StyleSheet.hairlineWidth` | 一切默认态 |
| **框** | `1.5–2.5` | 仅选中态 / 灵魂色标记 |

### Rim Light（始终存在）

```javascript
borderWidth: StyleSheet.hairlineWidth,
borderColor: 'rgba(150, 150, 150, 0.12)',  // 微妙灰
borderBottomColor: 'rgba(0, 0, 0, 0.04)',  // 底部暗边
borderCurve: 'continuous',
```

> ❌ 浅色模式禁止 `rgba(255,255,255,...)` 做边框色 — 白边在白底上隐形
> ❌ 禁止 `borderColor: '#E0E0E0'` 硬编码

## 四、动画

| 铁律 | 规范 |
|------|------|
| **exit < enter** | 退出时长 = 进入的 60~70% |
| **spring 进入** | `spring({ damping, stiffness, mass })`，退出用 `timing` |
| **可中断** | ref 存储动画，新动画前 `.stop()` |

### 参考参数

| 组件 | 进入 | 退出 |
|------|------|------|
| DialogModal | spring(damping 22, stiffness 340, mass 0.8) | timing 120ms |
| GlassEditBar | spring(damping 28, stiffness 280, mass 1) | timing 280ms |

### 同页切换（必须）

`setState` 前调 `LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)`

### 空状态

界面必须"活着"：≥ 6s 慢转图标，`Easing.linear`，`useNativeDriver: true`

### 触控

所有可点击元素用 `Bounceable`（弹簧缩放 0.96）替代 `TouchableOpacity`

## 五、自适应壁纸（isDark 时覆盖）

| 参数 | 浅色壁纸 | 暗色壁纸 |
|------|---------|---------|
| BlurView intensity | `25` | **`40`** |
| BlurView tint | `'default'` | **`'light'`** |
| Glass Wash 底色 | `rgba(255,255,255,0.15)` | **`rgba(255,255,255,0.55)`** |
| Rim Light 边框 | `rgba(150,150,150,0.12)` | **`rgba(255,255,255,0.35)`** |

## 六、必用组件

| 组件 | 替代 | 文件 |
|------|------|------|
| **Bounceable** | 所有 TouchableOpacity | `ui/Bounceable.js` |
| **GlassCard** | 毛玻璃卡片 | `ui/GlassCard.js` |
| **GlassAddButton** | 页面级圆形按钮 | `ui/GlassAddButton.js` |

### Bounceable `style` vs `contentStyle`

- `style` → 外层 Pressable（定位：margin、flex）
- `contentStyle` → 内层 Animated.View（排列：flexDirection、padding、alignItems）
- ❌ `flexDirection: 'row'` 放在 `style` 上 → 子元素会分行

### GlassEditBar 定位

```
defaultBottom = insets.bottom > 0 ? insets.bottom - 16 : 6
```
与 TabBar 像素级一致，禁止硬编码 `bottom={40}`。

### GlassEditBar 生命周期

- `isVisible` 严格绑定编辑模式
- 编辑模式：TabBar 收起 ↔ EditBar 浮出（互斥）
- 操作（置顶/删除）清空选中后编辑模式**不退出**
- 仅点击 ✓ 才退出

## 七、结构模板

```jsx
{/* 第3层：氛围光 */}
<View style={{ borderRadius: 16, borderCurve: 'continuous',
  shadowColor, shadowOffset: {width:0,height:0},
  shadowOpacity: opacity*0.3, shadowRadius: radius*2.5 }}>
  {/* 第2层：弥散光 */}
  <View style={{ borderRadius: 16, borderCurve: 'continuous',
    shadowColor, shadowOffset: {width:0,height:0},
    shadowOpacity: opacity*0.4, shadowRadius: radius*1.2 }}>
    {/* 第1层：本影 + 内容 */}
    <View style={{ borderRadius: 16, borderCurve: 'continuous',
      shadowColor, shadowOffset: {width:0,height:0},
      shadowOpacity: opacity, shadowRadius: radius }}>
      {/* 内容 View: overflow:'hidden', borderCurve:'continuous' */}
      {/* → BlurView */}
      {/* → 颜色叠加层 */}
      {/* → Inner Bevel */}
      {/* → Pressable + 内容 */}
    </View>
  </View>
</View>
```

## ⛔ 铁律

| # | 铁律 | 原因 |
|---|------|------|
| 🔴 | **shadow 纯粹悬浮 opacity ≤ 0.06** | 超过像污渍 |
| 🔴 | **shadowOffset 小元素全 {0,0}** | Y 偏移→弥散不对称 |
| 🔴 | **颜色悬浮 shadowColor === backgroundColor** | 否则光色不匹配 |
| 🔴 | **每层 borderCurve: 'continuous'** | 漏一层就锯齿 |
| 🔴 | **必须有 hairlineWidth Rim Light** | 否则阴影弱侧融入背景 |
| 🔴 | **禁止 LinearGradient 做 Inner Bevel** | transparent = 黑色 0%，灰带 |
| 🟡 | **Bounceable 布局用 contentStyle** | style 上的 flexDirection 无效 |

## 范例文件

| 文件 | 角色 |
|------|------|
| `DraggablePillRow.js` | L2 悬浮胶囊（**唯一标准参考**） |
| `ItemCard.js` | L1 浮卡 |
| `StatusSection.js` | L2 矩形按钮 |
