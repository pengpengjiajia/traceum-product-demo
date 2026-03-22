---
name: sys-ui-design
description: 减熵 App UI 设计系统 — 写 UI 代码时必须自动遵守的视觉规范
depends: [sys-product-context]
---

# UI 设计系统

> 适用场景：**任何涉及 UI/样式的代码修改**。AI 写 UI 代码时必须自动加载此 Skill。
> 产品哲学详见 `docs/product_philosophy.md`。

## 铁律（按严重等级排序）

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **聚光灯** | 有颜色 → 必有同色 `shadowColor` + `backgroundColor`（不是 borderColor）+ 祖先 `overflow: 'visible'` | ← 2026-03-21 指针光晕不生效：iOS borderColor 不参与 shadow |
| 🔴 P0 | **useNativeDriver** | 动画化 backgroundColor / shadow / layout → 必须 `useNativeDriver: false` | ← 动画化 bg 时 crash |
| 🟡 P1 | **颜色克制** | 骨架无色，灵魂色点睛；不值得发光就不该有色 | ← 设计哲学：稀少才惊艳 |
| 🟡 P1 | **聚光灯动画** | Tab/按钮切换 → 聚光灯淡入(200ms)/淡出(150ms)，不能硬切 | ← 2026-03-21 仓库 Tab 切换无过渡 |
| 🟡 P1 | **裸图标** | 列表行图标不包裹色块，Dashboard 大入口除外 | ← AI 默认会包色块 |
| 🟡 P1 | **LayoutAnimation** | 同页切换数据源 → `setState` 前必须调 `LayoutAnimation` | ← 列表硬切无过渡 |
| 🟡 P1 | **字体=语气** | Serif=仪式（标题），System=效率（正文），Mono=精确（数字）| ← 字体滥用 |
| 🟡 P1 | **Bounceable** | 所有可点击元素用 `Bounceable` 替代 `TouchableOpacity` | ← 触控缺乏物理沉浸 |

> 圆角参数（r:24/16/8）、间距参数（paddingVertical ≥ 16）→ 查 `resources/layout.md`

## 深入资源（按需加载）

| 关键词 | 资源文件 |
|--------|---------|
| 聚光灯、光晕、shadow、glow、选中态 | `resources/spotlight.md` |
| 颜色、灵魂色、骨架色、语义色 | `resources/color.md` |
| 字体、font、fontSize、Serif | `resources/typography.md` |
| 布局、间距、圆角、卡片、图标 | `resources/layout.md` |
| 动画、LayoutAnimation、空状态 | `resources/animation.md` |
| 组件、Bounceable、GlassCard | `resources/components.md` |

## 核查清单

- [ ] 🔴 选中态 `shadowColor` === `backgroundColor`（不是 borderColor）？
- [ ] 🔴 祖先容器 `overflow: 'visible'`？
- [ ] 🔴 动画化 bg/shadow 用了 `useNativeDriver: false`？
- [ ] 🟡 Tab/按钮切换有淡入淡出聚光灯动画？
- [ ] 🟡 可点击元素用了 `Bounceable`？
- [ ] 🟡 同页切换用了 `LayoutAnimation`？
