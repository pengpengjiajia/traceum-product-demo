# 阴影体系（Shadow System）

> **「悬浮感」统一准则**：
> 毛玻璃、阴影、聚光灯等物理景深效果，在我们的设计语言中统一称为**「悬浮感」**。
> **核心模型**：所谓"未选中"和"聚光灯"，本质上是**同一套三层阴影组合在【纯粹悬浮】和【颜色+悬浮】两端之间的动画过渡**。边缘高光（Rim Light）与内微倒角（Inner Bevel）是独立的 `border` 层。

## 一、三层弥散阴影结构

用 3 个嵌套 `View` 模拟现实光照的本影-半影过渡：

| 层 | 职责 | shadowOffset | opacity 系数 | radius 系数 |
|----|------|-------------|-------------|-------------|
| 第3层（最外） | 氛围光 | `{0, 0}` | × 0.3 | × 2.5 |
| 第2层（中间） | 弥散光 | `{0, 0}` | × 0.4 | × 1.2 |
| 第1层（最内） | 本影 | `{0, 0}` | × 1.0 | × 1.0 |

## 二、两种状态（只有程度和颜色的区别）

### 1. 纯粹悬浮（无色 · `glowAnim = 0`）

回答 **"这个东西离桌面多远？"**（配合 BlurView 毛玻璃底层）

```
shadowColor: #000000（中性黑影）
shadowOpacity: 0.06（极淡 — 绝不可超过此值）
shadowRadius: 3（紧贴）
→ 视觉：几乎没有阴影，但就是浮着
```

### 2. 颜色 + 悬浮感（灵魂色 · `glowAnim = 1`）

回答 **"观众应该注意哪个？"**（内部叠加同色高亮）

```
shadowColor: 灵魂色（如 #6C5CE7，根据实体动态提取）
shadowOpacity: 0.35（柔和发光 — 绝不可超过此值）
shadowRadius: 10（自然散开）
→ 视觉：柔和的彩色光晕
```

### 插值过渡

```javascript
const animatedShadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.06, 0.35],  // 规范基准线 → 选中柔和发光
});
const animatedShadowRadius = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 10],       // 紧贴微浮 → 自然扩散
});
const animatedShadowColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#000000', pillColor], // 纯黑 → 灵魂色
});
```

## 三、大卡片 vs 小胶囊的差异

| 参数 | 大卡片（当下区域） | 小胶囊（Pill） |
|------|-----------------|-------------|
| `shadowOffset` | 可以有 Y 偏移（`{0, 12}`） | **必须 `{0, 0}`**（否则上下>左右） |
| 三层 vs 单层 | 三层 | 三层（radius 必须正确） |
| borderRadius | `24` | **`PILL_H / 2`**（超过半高→弧线变形） |

## 四、边缘高光系统

### Rim Light（外层边框 — 始终存在）

```javascript
borderWidth: StyleSheet.hairlineWidth,
borderColor: 'rgba(150, 150, 150, 0.12)',    // ← 必须是灰色，白边在白底上隐形
borderBottomColor: 'rgba(0, 0, 0, 0.04)',    // 底部暗边
borderCurve: 'continuous',
```

> ⚠️ 浅色模式绝不能用 `rgba(255,255,255,...)` 做边框色 — 白色边框在白色背景上等于隐形！

### Inner Bevel（内层微倒角 — 物理厚度暗示）

```javascript
// 绝对定位的空 View，仅有上下边框，左右透明
borderTopWidth: StyleSheet.hairlineWidth * 2,   // 顶部高光稍粗
borderTopColor: 'rgba(255,255,255,0.7)',        // 受光面亮线
borderBottomColor: 'rgba(0,0,0,0.05)',          // 背光面暗线
borderLeftColor: 'transparent',
borderRightColor: 'transparent',
```

> ❌ 禁止使用 `LinearGradient` 做 Inner Bevel — `transparent` 在 RN 中会被解析为黑色 0% 透明度，导致白→黑的灰色过渡带（Banding）。

## 五、环境光与底板定律 (The Canvas Law)

> **核心原则：悬浮感不是靠加重阴影做出来的，而是靠压暗底板做出来的。**

在接近纯白的 UI 中，绝对禁止为了让元素"浮"起来而盲目加重黑影（会导致画面显脏）。

- **底板降级**：页面内容层必须叠加 `rgba(0,0,0,0.025)`（约 3% 亮度下沉）
- **光学借力**：只有底板暗下去，高亮的纯白/毛玻璃胶囊配合 `0.06` 阴影，才能干脆利落地"弹"出屏幕
- **深色模式**：不需要底板降级（`transparent`），深色背景天然提供足够对比

## 六、自适应材质体系（Adaptive Glass — 抗压壁纸）

当用户使用深色/复杂图片壁纸时，浅色模式下的所有参数都会崩塌。以下是 `isDark` 时必须执行的参数升级：

| 参数 | 浅色壁纸 | 深色/图片壁纸 | 原因 |
|------|---------|-------------|------|
| Glass Wash 底色 | `rgba(255,255,255,0.15)` | **`rgba(255,255,255,0.55)`** | 强行洗底，托住文字可读性 |
| BlurView intensity | `25` | **`40`** | 深色背景需要更强模糊才能压住杂色 |
| BlurView tint | `'default'` | **`'light'`** | tint='dark' 会让玻璃更暗，必须反转 |
| 未选中文字色 | `#7B8A92` | **`#1C1C1E`** | 白色洗底上用深色文字保证对比度 |
| Rim Light 边框 | `rgba(150,150,150,0.12)` | **`rgba(255,255,255,0.35)`** | 暗背景下必须强化白色边框切割 |
| Rim Light 底边 | `rgba(0,0,0,0.04)` | **`rgba(255,255,255,0.15)`** | 底边也需要白色光而非暗色 |
| Inner Bevel 顶光 | `rgba(255,255,255,0.7)` | **`rgba(255,255,255,0.40)`** | 物理高光需强于环境 |

> ⚠️ **核心原则**：深色壁纸上的悬浮感靠**强化高光（Highlight）**而非加重阴影。阴影会被深色背景吞噬，但白色边框光永远可见。

## 七、结构模板

```jsx
{/* 第3层：氛围光 */}
<View style={{ borderRadius: R, borderCurve: 'continuous',
  shadowColor, shadowOffset: {width:0, height:0},
  shadowOpacity: opacity * 0.3, shadowRadius: radius * 2.5 }}>
  {/* 第2层：弥散光 */}
  <View style={{ borderRadius: R, borderCurve: 'continuous',
    shadowColor, shadowOffset: {width:0, height:0},
    shadowOpacity: opacity * 0.4, shadowRadius: radius * 1.2 }}>
    {/* 第1层：本影 + 内容 */}
    <View style={{ borderRadius: R, borderCurve: 'continuous',
      shadowColor, shadowOffset: {width:0, height:0},
      shadowOpacity: opacity, shadowRadius: radius }}>
      {/* 内容 View: overflow:'hidden', borderCurve:'continuous' */}
      {/* → BlurView 毛玻璃 */}
      {/* → 颜色叠加层 */}
      {/* → Inner Bevel 微倒角（仅上下边框） */}
      {/* → 内容 + Pressable */}
    </View>
  </View>
</View>
```

## ⛔ 铁律

| # | 铁律 | 原因 |
|---|------|------|
| S1 | **纯粹悬浮和有色悬浮共享同一套 shadow 层** | 分开实现会导致双重叠加 |
| S2 | **`borderRadius` 必须 = `height / 2`**（胶囊） | 超过半高→iOS 钳位不对称 |
| S3 | **每层 `borderCurve: 'continuous'`** | Apple 超椭圆，漏一层就锯齿 |
| S4 | **小元素 `shadowOffset` 全 `{0,0}`** | Y 偏移→上下弥散>左右 |
| S5 | **颜色+悬浮 必须 `shadowColor === backgroundColor`** | 否则光色不匹配 |
| S6 | **祖先 `overflow: 'visible'`** | 否则阴影被裁切 |
| S7 | **纯粹悬浮本影 opacity ≤ `0.06`** | 超过 0.06 阴影在浅色背景上像污渍 |
| S8 | **必须有 `hairlineWidth` 的 Rim Light 边框** | 否则阴影弱的那侧和背景融为一体 |
| S9 | **Rim Light 浅色模式用 `rgba(150,150,150,0.12)`** | 白色边框在白底上隐形 |
| S10| **禁止用 LinearGradient 做 Inner Bevel** | `transparent` 在 RN 中 = 黑色 0% 透明度，产生灰带 |
| S11| **ScrollView 承载悬浮胶囊时必须预留呼吸空间打破边界** | 横排 `ScrollView` 高度会被子级撑满（如 36px），导致阴影上下边界被一刀切成平角。**必须**在 `contentContainerStyle` 增加 `paddingVertical: 10~15`，同时给 `ScrollView` 和外围 `View` 加上 `overflow: 'visible'` 彻底释放阴影。 |

## 范例文件

| 文件 | 用法 |
|------|------|
| `DraggablePillRow.js` | 胶囊三层 + Inner Bevel + 纯粹悬浮⇄颜色悬浮动画 + **打破边界的 Padding 保护**（**唯一标准参考**） |
| `ItemCard.js` | 实体卡片三层 + rimlight |
