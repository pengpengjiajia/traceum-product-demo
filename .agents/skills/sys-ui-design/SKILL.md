---
name: sys-ui-design
description: 减熵 App UI 设计系统 — 写 UI 代码时必须自动遵守的视觉规范
depends: [sys-product-context]
---

# UI 设计系统

> 标杆：**仓库页(HomeScreen)**。所有页面应对齐仓库页的极简高级感。
> 仓库页 DNA：**色彩极度克制（仅 5 个色值）、用阴影造层级（0 个 hardcoded borderColor）、毛玻璃材质感**。

## 极简铁律

| 等级 | 铁律 | 仓库页怎么做 | 其他页面常犯的错 |
|------|------|-------------|---------------|
| 🔴 | **颜色克制** | 整页仅 5 个色值，骨架全灰 | DaseinView 用了 30+ 色值 |
| 🔴 | **阴影代替边框** | 0 个 hardcoded borderColor，全用 shadow 造层级 | ProfileScreen `#E0E0E0` 硬边框 |
| 🔴 | **毛玻璃材质** | BlurView + rgba 叠色 = 高级透气感 | 其他页面 flat 实心色块 |
| 🔴 | **圆角统一** | 全页仅 20/16 两档，胶囊一律 `H/2` 加 `continuous` 弧度 | DaseinView 用了 2/3/5/6... |
| 🔴 | **聚光灯/阴影** | 选中 Pill `shadow` 同色; 悬浮条严格用三层弥散阴影 | 选中只改 borderColor; 悬浮条用单层写死阴影 |
| 🔴 | **材质洗底** | 悬浮卡片内部需用 blur + rgba(255,255,255,0.15) 洗底以及内外发光(Rim Light) | 详情悬浮条只有单层 BlurView |
| 🟡 | **裸图标** | 图标不包色块，列表没实质必加图标时绝不加 | 实体小记列表页加了占空间的默认图标列 |
| 🔴 | **列表顶距对齐** | 列表第一行卡片距胶囊区底部间距必须与仓库页「未分类」严格一致（约18px），不允许多余隐形行或特异 paddingTop | 想法页少了 paddingBottom；分类页多了隐形加号行 |
| 🟡 | **Bounceable** | 弹簧缩放触控 | 56 个文件仍用 TouchableOpacity |

## 极简设计检验

> **删掉一个元素后页面更好 → 必须删。**
> **不值得发光的颜色不该存在。**
> **页面截图转灰度，信息层级仍清晰 → 颜色用对了。**

## 深入资源

| 关键词 | 文件 |
|--------|------|
| 圆角、间距、图标、页面层级 | `resources/layout.md` |
| 边框、borderColor、rimlight | `resources/border.md` |
| 颜色、灵魂色、骨架色 | `resources/color.md` |
| 阴影、聚光灯、悬浮感、shadow、多层阴影 | `resources/shadow-system.md` |
| 字体、字号 | `resources/typography.md` |
| 动画、LayoutAnimation | `resources/animation.md` |
| Bounceable、GlassCard、Modal | `resources/components.md` |

## 核查清单

- [ ] 这个页面的色值数量 ≤ 10？（仓库页仅 5）
- [ ] `borderColor` 全部用 `rgba()`？无 `#硬编码`？
- [ ] `borderRadius` ∈ {24, 20, 16, 12, 8, height/2}？
- [ ] 能用阴影区分层级的地方，没有用边框？
- [ ] `shadowColor === backgroundColor`？祖先 `overflow: 'visible'`？
- [ ] 悬浮卡片用了三层弥散阴影？`borderRadius = height / 2`（胶囊）？
- [ ] 每层阴影 View 都写了 `borderCurve: 'continuous'`？
- [ ] 可点击元素用了 Bounceable？
- [ ] 删掉某个元素后页面更好 → 已删？
