---
name: sys-ui-design
description: 减熵 App UI 设计系统 — 写 UI 代码时必须自动遵守的视觉规范
depends: [sys-product-context]
---

# UI 设计系统

> **设计哲学：删掉一个元素后页面更好 → 必须删。**

## 三大基元

| 基元 | 规则 | 值 |
|------|------|---|
| **圆角** | 统一 | **`20`**（一切矩形容器统一，小元素自动趋近胶囊） |
| **悬浮** | L0·平面 | 无阴影 |
| | L1·浮卡 | 单层 shadow `opacity: 0.06, radius: 6, offset: {0,2}` |
| | L2·悬浮 | 单层 shadow（L2参数）+ BlurView + Rim Light |
| **字体** | 7 级阶梯 | 见 `typography.md` |

> ⚠️ 唯一例外：iOS formSheet 顶角保持 `24`（系统强制）

## 极简铁律

| 等级 | 铁律 | 检验方法 |
|------|------|---------|
| 🔴 | **颜色克制** | 页面色值 ≤ 10 个 |
| 🔴 | **阴影代替边框** | 0 个 hardcoded `borderColor`，用 shadow 造层级 |
| 🔴 | **圆角统一 20** | 只用 `RADIUS.standard`(20)，禁止硬编码其他值 |
| 🔴 | **悬浮只有 3 层** | L0/L1/L2，无自创阴影参数 |
| 🔴 | **阴影单层原则** | 禁止三层 View 嵌套做弥散阴影。iOS shadow 自带高斯模糊，单层已足够。三层嵌套 = 3x 离屏渲染，无额外视觉增益 |
| 🔴 | **胶囊阴影离散切换** | 胶囊 active 态阴影用静态对象切换（非 Animated.interpolate）。人眼对阴影色渐变感知极弱，省去实时内插可降低 60%+ 渲染成本 |
| 🔴 | **字重 ≤ 600** | 禁止 700/800/900 |
| 🟡 | **Bounceable** | 所有可点击元素用 Bounceable |
| 🟡 | **裸图标** | 图标不包色块 |
| 🔴 | **全局工具栏图标尺寸** | 标题栏/顶部工具栏的图标必须统一使用 `size={22}`，禁止使用 20 等偏小尺寸。 | 视觉不统一/过小 |

## 深入资源

| 关键词 | 文件 |
|--------|------|
| 字体、字号、字重 | `resources/typography.md` |
| 颜色、灵魂色、骨架色 | `resources/color.md` |
| 阴影、毛玻璃、组件、动画 | `resources/material.md` |
| 圆角、间距、层级 | `resources/layout.md` |

## 核查清单

- [ ] `borderRadius` 只有 `20` 或 `height/2`？
- [ ] 阴影属于 L0/L1/L2 三层之一？
- [ ] 页面色值 ≤ 10？无 hardcoded `borderColor`？
- [ ] 所有可点击元素用了 Bounceable？
- [ ] 字重 ≤ 600？字号在 7 级阶梯内？
- [ ] 删掉某个元素后页面更好 → 已删？
