---
name: sys-navigation-shell
description: 减熵 App 导航壳层规范 — 涉及 AppNavigator、MainTabs、底部 TabBar、FloatingCapsuleTabBar、TabBarVisibilityContext、主导航壳视觉或交互时必须参照
depends: [sys-dev-principles, sys-ui-design, sys-platform-layering, eng-shared-components]
---

# 导航壳层规范

> 定位：全局主导航壳，不承载业务内容。修改这里会同时影响仓库、当下、想法三个主 Tab。

## 关键文件

| 文件 | 职责 |
|------|------|
| `src/navigation/AppNavigator.js` | Stack + MainTabs + 底部浮动胶囊 TabBar |
| `src/shared/context/TabBarVisibilityContext.js` | 底部导航显隐动画 |
| `src/shared/theme/designTokens.js` | `TAB_BAR` 尺寸、`FLOATING_PILL` 材质 token 与 `getFloatingGlassMaterial()` |

## 底部 TabBar 合同

| 项 | 规则 |
|----|------|
| 外形 | 必须是完整椭圆胶囊：`height=56`、`radius=28`，禁止退回 20 圆角圆角矩形 |
| 材质 | 必须是 `BlurView + surface tint + wash` 的干净玻璃面；通过 `getFloatingGlassMaterial()` 读取 `FLOATING_PILL` 的 blur / surface / wash；底部 TabBar 禁止再画离散 top/bottom bevel 或 hairline 边线 |
| 图标 | 三个 icon-only Tab，不显示文字标签；统一读取 `TAB_BAR.iconSize=24`；三态统一使用 outline glyph |
| 选中态 | 只优化 icon 层：outline 图标变深、贴身微阴影；禁止切换 filled glyph、短下划线、圆形/胶囊光垫、选中缩放、发光底座或文字 |
| 未选中态 | outline 图标 + `#8E8E93` |
| 显隐 | 只能通过 `TabBarVisibilityContext.hide/show`；禁止页面直接改 TabBar 样式 |

## 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **主壳只有 3 个 Tab** | Warehouse / Schedule / Thoughts；Profile 仍走 Stack |
| 🔴 | **Schedule 必须是时间/日程语义** | 使用 `calendar-outline`；禁止 `calendar` filled glyph 和 `pulse/pulse-outline`，前者在小尺寸会形成假下划线，后者会被读成心跳/能量而不是当下日程 |
| 🔴 | **选中态只在图标层发生** | 选中 icon 只能使用 `TAB_BAR.activeIconShadowRadius` 的贴身阴影和深色；不得增加黄圈、淡黄底、短下划线、filled glyph、圆形/胶囊光垫、选中缩放、彩色发光底座、文字标签或 badge |
| 🔴 | **胶囊比例由 token 控制** | 尺寸只改 `TAB_BAR`，不要在 `AppNavigator` 里硬编码新比例 |
| 🔴 | **材质同源** | 背景材质只通过 `getFloatingGlassMaterial()` 读 `FLOATING_PILL`，亮暗档位只跟 `useWallpaper().isWallpaperDark`；必须与 `GlassAddButton` / `FloatingGlassPill` 同源 |
| 🔴 | **BlurView 不可被实底替代** | 胶囊容器本身保持透明；surface 必须作为 `BlurView` 上方的 tint 层，不能把 `backgroundColor` 写在外层容器上冒充毛玻璃 |
| 🔴 | **阴影与裁切分层** | 底部胶囊的 `shadow/elevation` 必须留在外层 shadow wrapper；真正 `overflow: hidden` 的胶囊 surface 只负责裁切 BlurView / surface / wash，禁止同一层既裁切又投影，也禁止内部 top/bottom bevel/hairline，否则会出现上下直线脏边 |
| 🔴 | **共享壳层不写业务 Platform.OS** | 双端差异只能下沉到共享平台能力或材质组件，禁止在导航业务结构中分叉 |

## 回归门禁

- `npm run audit:navigation-shell`
- `npm run validate:skills`
- `npm run audit:platform-capabilities`
- `npx expo export --platform ios`
- `npx expo export --platform android`
