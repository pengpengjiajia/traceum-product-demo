---
name: sys-navigation-shell
description: Traceum 导航壳层规范 — 涉及 AppNavigator、MainTabs、底部 TabBar、FloatingCapsuleTabBar、TabBarVisibilityContext、主导航壳视觉或交互时必须参照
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
| `src/shared/navigation/screenNames.js` | 路由标题命名单一真相源；可通过 shared i18n 读取用户可见标题 |
| `src/features/Schedule/components/SettingsOverlay.js` | 当下页底部上滑设置覆盖层，必须盖住并隐藏底部 TabBar |

## 底部 TabBar 合同

> 当前底部导航视觉已定稿。除用户明确点名“底部导航 / 主 TabBar / FloatingCapsuleTabBar”并重新确认范围外，不得再修改本节冻结基线；任何改动必须先通过 `npm run audit:navigation-shell` 更新对应审计。

| 项 | 规则 |
|----|------|
| 外形 | 必须是完整椭圆胶囊：`height=56`、`radius=28`，禁止退回 20 圆角圆角矩形 |
| 宽度 | 三个 tab 保持 `itemSize=42` 点击热区；横向使用紧凑宽度 `paddingHorizontal=22`、`gap=28`，让三枚图标成为一组而不松散 |
| 材质 | 必须是 `BlurView + surface tint + wash` 的干净玻璃面；通过 `getFloatingGlassMaterial()` 读取 `FLOATING_PILL` 的 blur / surface / wash；底部 TabBar 禁止再画离散 top/bottom bevel 或 hairline 边线 |
| 图标 | 三个 icon-only Tab，不显示文字标签；Warehouse / Thoughts 统一读取 `TAB_BAR.iconSize=24` 的 outline glyph；Schedule 使用当前 App icon 的嵌入式小徽标，可放大到 30px 做光学补偿 |
| 选中态 | 只优化 icon 层：outline 图标变深，App icon 小徽标保留原图并加贴身微阴影；禁止切换 filled glyph、短下划线、圆形/胶囊光垫、选中缩放、发光底座或文字 |
| 未选中态 | outline 图标 + `#8E8E93`；App icon 小徽标只允许轻微降透明度，不额外加底 |
| 显隐 | 只能通过 `TabBarVisibilityContext.hide/show`；禁止页面直接改 TabBar 样式 |
| 设置覆盖层 | `SettingsOverlay` 必须高于底部 TabBar（`zIndex=1200`），并在 `visible` 生命周期中兜底调用 `hide/show`；`ProfileScreen` 必须保留 `insets.bottom + 36` 的底部滚动收尾 |

导航标题可以接入 `src/shared/i18n`，但只能改变用户可见文案；route name、Tab 顺序、图标、显隐、底部胶囊尺寸和导航结构都不得随语言变化。

### 冻结基线

| 项 | 固定值 |
|----|--------|
| Tab 顺序 | `Warehouse` / `Schedule` / `Thoughts` |
| 左 Tab 图标 | `home-outline` |
| 中 Tab 图标 | `assets/icon.png` 嵌入式 App icon，`size=30`、`radius=9` |
| 右 Tab 图标 | `document-text-outline` |
| 胶囊尺寸 | `height=56`、`radius=28` |
| 横向宽度 | `itemSize=42`、`paddingHorizontal=22`、`gap=28` |
| 纵向内边距 | `paddingVertical=7` |
| outline 图标尺寸 | `iconSize=24` |
| 选中贴身阴影 | `activeIconShadowRadius=4` |
| 设置覆盖层层级 | `SettingsOverlay zIndex=1200`，高于 TabBar `zIndex=999` |
| 设置页底部收尾 | `ProfileScreen paddingBottom=insets.bottom+36` |

## 铁律

| 级 | 铁律 | 约束 |
|----|------|------|
| 🔴 | **主壳只有 3 个 Tab** | Warehouse / Schedule / Thoughts；Profile 仍走 Stack |
| 🔴 | **Schedule 中间 Tab 使用 App icon 嵌入徽标** | 使用 `assets/icon.png` 当前软件图标；因 App icon 内部留白较大，可用 30px 外框做光学补偿，但必须居中留在 `TAB_BAR.itemSize=42` 的图标槽内；禁止 `calendar` filled glyph 和 `pulse/pulse-outline`，前者在小尺寸会形成假下划线，后者会被读成心跳/能量而不是当下日程 |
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
