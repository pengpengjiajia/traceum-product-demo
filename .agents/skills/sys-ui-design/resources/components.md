# 组件

## 必须使用

| 组件 | 替代 | 文件 |
|------|------|------|
| **Bounceable** | 所有 TouchableOpacity | `ui/Bounceable.js` |
| **GlassCard** | 毛玻璃卡片 r:22 | `ui/GlassCard.js` |
| **GlassAddButton** | 页面级圆形按钮 | `ui/GlassAddButton.js` |

### 🚨 Bounceable `style` vs `contentStyle` 铁律

Bounceable 内部是 **双层结构**：外层 `Pressable`（接收 `style`）→ 内层 `Animated.View`（接收 `contentStyle`）。**子元素渲染在内层**。

- ✅ **需要影响子元素排列**（`flexDirection: 'row'`、`alignItems`、`justifyContent`、`padding`）→ 用 **`contentStyle`**
- ✅ **仅需要设置外框位置**（`marginLeft: 'auto'`、`flex: 1`、外部定位属性）→ 用 **`style`**
- ❌ **绝对禁止**把 `flexDirection: 'row'` 放在 `style` 上 → 子元素会纵向排列导致**莫名分行**

```jsx
// ❌ 错误 — icon 和 text 会分行
<Bounceable style={{ flexDirection: 'row', alignItems: 'center' }}>
  <Icon />
  <Text>标签</Text>
</Bounceable>

// ✅ 正确
<Bounceable contentStyle={{ flexDirection: 'row', alignItems: 'center' }}>
  <Icon />
  <Text>标签</Text>
</Bounceable>
```

## 标准组件

| 组件 | 用途 |
|------|------|
| PageSheetHeader | 弹窗/详情页顶栏 |
| DialogModal | 居中确认对话框 |
| BottomSheet | 底部抽屉 |
| ColorLabelPicker | 灵魂色选择器 |

## Modal 底板

```
遮罩: rgba(0,0,0,0.5)
白底: borderTopRadius: 24
拖拽条: 36×4, r:2, #D1D1D6
```

---

## 🪟 悬浮胶囊 / 毛玻璃卡片 标准（P0）

所有交互胶囊（Pill）和卡片（Card）必须遵循以下结构，实现真实物理悬浮感：

### 六层嵌套模型（从外到内）

```
① 变换容器（transform: scale → 弹簧缩放 + 拖拽）
  ② 第3层阴影 View（氛围光：opacity × 0.3, radius × 2.5）
    ③ 第2层阴影 View（弥散光：opacity × 0.4, radius × 1.2）
      ④ 第1层阴影 View（本影：opacity × 1.0, radius × 1.0）
        ⑤ 内容层（overflow:hidden → BlurView + 颜色叠加 + Inner Bevel + Rim Light）
          ⑥ Pressable（文字 + 触控）
```

### 「悬浮感」双状态 — 精确参数（绝不可越界）

| 参数 | 纯粹悬浮 (未选中) | 颜色+悬浮感 (激活) |
|------|-------------------|-------------------|
| `shadowColor` | `#000000` | `灵魂色` |
| `shadowOffset` | **`{0, 0}`** | **`{0, 0}`** |
| `shadowOpacity` 基础值 | **`0.06`（上限）** | **`0.35`** |
| `shadowRadius` 基础值 | **`3`** | **`10`** |

> [!CAUTION]
> **防脏色警告 (Anti-Muddy Warning)**：
> 实现悬浮感的最大陷阱是"阴影过重"。未选中的纯粹悬浮，肉眼看起来必须是**"几乎没有阴影，但就是浮着"**。
> 1. `shadowOffset` 必须锁定 `{width: 0, height: 0}`，哪怕 1px 偏移都会导致光晕变形。
> 2. `shadowOpacity` 必须死守 `0.06`，宁可看不清，绝不可加深。
> 3. 如果觉得 `0.06` 看不清 → **去压暗底板（Canvas Law）**，而不是加重阴影。

### 毛玻璃三层（从底到顶）

```jsx
{/* 第1层：毛玻璃 — 未选中有磨砂，选中不透 */}
<BlurView intensity={isActive ? 0 : 25} tint="default" style={StyleSheet.absoluteFill} />

{/* 第2层：颜色叠加（透明玻璃 → 灵魂色实心） */}
<Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: animatedBgColor }]} />

{/* 第3层：Inner Bevel 微倒角（仅上下边框，不用 LinearGradient） */}
<Animated.View style={[StyleSheet.absoluteFill, {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(255,255,255,0.7)',    // 受光面
    borderBottomColor: 'rgba(0,0,0,0.05)',      // 背光面
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
}]} pointerEvents="none" />
```

> ❌ 禁止用 `backgroundColor: 'rgba(255,255,255,0.7)'` 代替 BlurView — 没有真实景深感
> ❌ 禁止用 `LinearGradient` 做 Inner Bevel — `transparent` 在 RN 中是黑色 0% 透明度，会产生灰色过渡带

### Rim Light 边框规则

```
borderWidth: StyleSheet.hairlineWidth       ← 极细，不抢眼
borderColor: 'rgba(150, 150, 150, 0.12)'   ← 微妙灰 — 白背景上可见的"呼吸线"
borderBottomColor: 'rgba(0, 0, 0, 0.04)'   ← 底部暗边
```

> ❌ 禁止用 `borderWidth: 1` — 显得厚重
> ❌ 禁止用 `rgba(255,255,255,...)` 做浅色模式边框 — 白边在白底上隐形！

### 外层阴影容器（不可省略）

阴影必须放在 `overflow: visible` 的外层容器，内层设 `overflow: hidden` 裁切 BlurView：

```jsx
// 外层（shadow 载体 — 三层嵌套）
<View style={{ borderRadius: R, overflow: 'visible', borderCurve: 'continuous', shadow... }}>
  // 内层（内容裁切）
  <View style={{ borderRadius: R, overflow: 'hidden', borderCurve: 'continuous' }}>
    ...
  </View>
</View>
```

### 自适应壁纸规则（isDark 时参数覆盖）

当用户使用深色/复杂图片壁纸时（`isDark = true`），以下参数必须自动升级：

| 参数 | 浅色壁纸值 | 暗色壁纸覆盖值 |
|------|-----------|---------------|
| BlurView intensity | `25` | **`40`** |
| BlurView tint | `'default'` | **`'light'`**（必须反转） |
| Glass Wash 底色 | `rgba(255,255,255,0.15)` | **`rgba(255,255,255,0.55)`** |
| 未选中文字 | `#7B8A92` | **`#1C1C1E`** |
| Rim Light 边框 | `rgba(150,150,150,0.12)` | **`rgba(255,255,255,0.35)`** |

> 深色壁纸上的悬浮感靠**强化高光**，而非加重阴影。详见 `shadow-system.md` §六。

### 参考实现

- `DraggablePillRow.js` — 仓库胶囊（**唯一标准参考**）
- `ItemCard.js` — 实体卡片
