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

### 📏 胶囊(Pill) 绝对物理尺寸铁律

所有胶囊的设计必须 **1:1 精确复刻** 仓库首页分类标题 (`DraggablePillRow.js`)，严禁出现莫名的缩进或随意更改高度结构！以下五个参数必须直接写死，构成标准的"完美半圆胶囊"：

1. **高度匹配**：`height: 36`
2. **完美半圆角**：`borderRadius: 18` (永远是物理高度的精确一半)
3. **呼吸边距**：`paddingHorizontal: 20`
4. **字号对齐**：`fontSize: 14` (内部若有图标跟随，使用 `size={14}`)
5. **单行强制排列**：必须配合 `<View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>` 内部包裹，彻底摒弃 `Animated.View` 或原生 `Text` 组件的莫名的内联换行机制。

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

当用户简易纯色或深色/复杂图片壁纸时（`isDark = true`），以下参数必须自动升级：

| 参数 | 浅色壁纸值 | 暗色壁纸覆盖值 |
|------|-----------|---------------|
| BlurView intensity | `25` | **`40`** |
| BlurView tint | `'default'` | **`'light'`**（必须反转） |
| Glass Wash 底色 | `rgba(255,255,255,0.15)` | **`rgba(255,255,255,0.55)`** |
| 未选中文字 | `#7B8A92` | **`#1C1C1E`** |
| Rim Light 边框 | `rgba(150,150,150,0.12)` | **`rgba(255,255,255,0.35)`** |

> 深色壁纸上的悬浮感靠**强化高光**，而非加重阴影。详见 `shadow-system.md` §六。

## ⚠️ Bounceable 组件布局铁律

1. **绝对禁止直接在 `style` 中写 `flexDirection: 'row'`**：
   - `Bounceable` 的 `style` 只会透传给最外层的 `Pressable`。
   - 内部真正包裹内容的 `Animated.View` 是纯净的，会退化回 React Native 默认的 **Column 纵向堆叠布局**。
   - **必然后果**：导致 Icon 和 Text 在内层折行、错位、意外出现垂直缩进。
2. **正确做法**：如果需要横向排布内部元素，**必须**在 `Bounceable` 的 children 中**手动包一层 `<View style={{ flexDirection: 'row' }}>`**，再把内容放进去。

### 参考实现

- `DraggablePillRow.js` — 仓库胶囊（**唯一标准参考**）
- `ItemCard.js` — 实体卡片

---

## 🎛️ GlassEditBar 悬浮编辑栏（P0）

**文件**：`shared/components/ui/GlassEditBar.js`

### 高度定位铁律

GlassEditBar 的底部基准线必须与 `FloatingCapsuleTabBar` **像素级一致**，实现「同起同落」的机械齿轮感。

```
defaultBottom = insets.bottom > 0 ? insets.bottom - 16 : 6
```

> 此公式与 `AppNavigator.js` 中 `FloatingCapsuleTabBar` 的 `bottomOffset` 完全相同。
> ❌ 禁止硬编码 `bottom={40}` 或任何固定值 — 不同设备的 `insets.bottom` 不同。

### 可见性生命周期铁律

| 规则 | 说明 |
|------|------|
| 🔴 **isVisible 严格绑定编辑模式** | `isVisible={isEditing}`（仓库）/ `isVisible={isSelectionMode}`（想法）。**禁止**额外叠加 `&& selectedIds.size > 0` |
| 🔴 **有且仅有一个底部导航** | 编辑模式下 TabBar 收起、EditBar 浮出；退出编辑模式时 EditBar 收起、TabBar 浮出。两者永远互斥、同起同落 |
| 🔴 **操作不退出编辑模式** | 点击置顶/移动/删除等操作清空选中项后，编辑模式**不退出**，EditBar 保持可见（按钮变为半透明 `opacity: 0.4` 防呆态） |
| 🔴 **仅主动退出才收起** | 只有用户点击右上角 ✓（完成）才退出编辑模式，此时 EditBar 收起 + TabBar 弹出 |

### 动画参数

```
duration: 420ms
easing: Easing.bezier(0.25, 0.1, 0.25, 1)
translateY: 0 (可见) ↔ 200 (隐藏)
```

> 必须与 `TabBarVisibilityContext` 的 `hideAnim` 曲线完全匹配。

### 按钮标签铁律

| 操作 | 标签（选中时） | 标签（反向时） |
|------|--------------|--------------|
| 置顶 | 置顶 | 取消 |
| 移动 | 移动 | — |
| 组合 | 组合 | — |
| 删除 | 删除 | — |

> ❌ 禁止用「取消置顶」四个字（溢出胶囊宽度），统一用「取消」。
> ❌ 禁止用「移动到」三个字，统一用「移动」。

---

## 📌 置顶图标 (PushPin) 视觉对齐铁律 (P0) 🔒 FROZEN

> [!CAUTION]
> **此节参数已冻结（2026-03-26）**。图标颜色、尺寸、旋转角度、padding/margin 补偿值、textShadow 参数均已定稿，**禁止任何后续修改**。若需调整，必须由用户显式要求并解除冻结。

**适用范围**：所有包含置顶功能的卡片（`ItemCard.js` / `ThoughtCard.js`）

### 1. 裸图标与聚光灯原则
彻底抛弃带有 `backgroundColor` 的包裹层或色块胶囊。置顶标记必须使用纯净的**裸图标**，并利用 `textShadow` 实现真实的紫色聚光灯发散效果，以增强机械与高阶感。

- **图标元件**：`<Ionicons name="pin" size={14或15} color="#6366F1" />`（垂直朝下，**禁止旋转**）
- **发光实现**（绝对禁止使用外层 `shadowColor` + `View`，必须用文本阴影）：
```javascript
{
    textShadowColor: 'rgba(99,102,241,0.95)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
}
```
- **防裁切安全区**：为了防止 textShadow 被包裹的组件框直接裁切成方块，**必须** 给 Ionicons 提供足够大的 `padding`（通常为 `padding: 8`）。

### 2. 精准的第一行顶部对齐
置顶图标必须内联（Inline）放置在标题行第一行的末尾，**绝对禁止**使用 `position: 'absolute'` 悬浮在外层，也禁止因为标题折行导致图标掉落到中间。

- 外部标题容器必须是 `flexDirection: 'row', alignItems: 'flex-start'`
- 使用负 `marginTop` 和负 `marginLeft` 来抵消安全区 `padding` 带来的占用：
```javascript
{
    padding: 8,            // 撑开安全区，避免阴影被切断
    marginLeft: -4,        // 实际视觉上的 4px 标题左间距
    marginTop: -3 到 -5,     // 精准拉高图标，使其几何中心对齐标题字首行的 Center (依据字体 LineHeight 微调)
}
```
> 具体负值：ThoughtCard(`fontSize:16`) 使用 `marginTop: -3`；ItemCard(`fontSize:13`) 使用 `marginTop: -5`。
