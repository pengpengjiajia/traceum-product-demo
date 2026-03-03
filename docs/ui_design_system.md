# 减熵 — UI 设计系统 v1.0

> *从混沌中织出觉知* — 有呼吸感的秩序

**基准风格**：规划页 (DaseinView) Light Glassmorphism
**令牌文件**：`src/shared/theme/designTokens.js`

---

## 一、视觉基调

| 维度 | 规范 |
|------|------|
| **背景** | LinearGradient `#EEF2FF → #F0F4FF → #FDF2F8 → #EEF2FF`，对角方向 |
| **装饰** | 两个柔和光斑（靛蓝 + 粉色，极低透明度） |
| **容器** | GlassCard — iOS: `BlurView intensity=60 tint="light"` / Android: `rgba(255,255,255,0.75)` |
| **品牌色** | 靛蓝 `#6366F1` — 代表深度与专注 |
| **字体** | 系统默认，不使用 Serif；数字用 `tabular-nums` |

---

## 二、令牌速查

```javascript
import { DS } from '@shared/theme/designTokens';

// 颜色
DS.color.background       // #F4F5F9
DS.color.brand             // #6366F1
DS.color.brandLight        // rgba(99,102,241,0.09)
DS.color.textPrimary       // #1C1C1E
DS.color.textSecondary     // #6B7280
DS.color.textTertiary      // #9CA3AF

// 字体
DS.font.h1 / h2 / h3 / body / caption / micro

// 间距（4px 基数）
DS.space.xs(4) sm(8) md(12) lg(16) xl(20) xxl(32)

// 圆角
DS.radius.pill(20) cardLarge(16) card(12) chip(8)

// 阴影
DS.shadow.light / medium / brand
```

---

## 三、组件规范

### GlassCard
所有一级页面内容块统一使用，圆角 16，毛玻璃 + 白色边框。

### Pill 胶囊
`[图标] [文字] [·] [数值]`
背景 `brandLight`，圆角 20，字号 12-13。

### Section Header
`[图标 13px] [标题 13px/600] [操作文字]`
图标用品牌色/功能色，标题 `textSecondary`。

### 列表行
`[左区] [主内容 flex:1] [右操作]`
paddingVertical 11-14，hairlineWidth 分隔线。

### Modal 底部弹窗
遮罩 `rgba(0,0,0,0.5)`，容器白底，顶部圆角 24，拖拽条灰色。

### 按钮
| 类型 | 背景 | 文字 | 圆角 |
|------|------|------|------|
| 主按钮 | `brand` | 白 16/700 | 10 |
| 次按钮 | `brandLight` | `brand` 14/600 | 10 |
| 危险 | `danger` | 白 | 10 |

---

## 四、一级 vs 二级页面

| | 一级页面（Tab） | 二级页面（Push） |
|---|---|---|
| **背景** | LinearGradient + 光斑 | 纯色 `background` |
| **容器** | GlassCard (radius 16) | Section Card (radius 12, 白底) |
| **间距** | paddingH 16 | paddingH 20 |
| **标题** | 大标题 H1 28/800 | HeaderBar H3 16/600 |

---

## 五、迁移策略

> [!IMPORTANT]
> 不一次重写，**每次改页面时顺手对齐**。

**优先级**：二级页面（感知差异最大）→ Modal → 一级页面

**步骤**：
1. `import { DS } from '@shared/theme/designTokens'`
2. 将硬编码颜色替换为 `DS.color.xxx`
3. 将硬编码字号/间距替换为 `DS.font.xxx` / `DS.space.xxx`
4. 统一圆角和阴影
