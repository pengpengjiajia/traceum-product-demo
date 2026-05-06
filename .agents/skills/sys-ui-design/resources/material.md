# 材质体系

> 阴影、毛玻璃、边框、动画 — 一切「物理感」的统一规范。
> **毛玻璃适用边界**：毛玻璃属于系统级悬浮控件，不属于普通内容容器。返回按钮、详情页右上角更多按钮、FAB、GlassEditBar、系统高光胶囊等真正覆盖内容的悬浮控件默认可以接入毛玻璃；普通卡片、逻辑分组框、主体内容区不默认接入毛玻璃。
> 首页/列表页顶部动作图标如果没有覆盖内容，只是标题栏工具按钮，默认使用裸图标合同，不自动毛玻璃。
> 详情 modal 头部同样按“裸图标标题栏”处理，不进入悬浮玻璃合同。
> `bottom sheet`、局部 modal、全屏 modal 的头部关闭/返回按钮也遵守同一裸图标合同；不要因为在弹层里就自动改成毛玻璃。
> 内容里的小型 icon-only 动作（搜索清空、删除图片、折叠箭头、时间步进）走 `InlineIconButton` 合同，不再页面内手写一套 14/16/18 大小的杂色小按钮。
> **参数真相源**：当前不存在用户可调的 `glassIntensity` 设置项。圆形玻璃控件与浮动玻璃胶囊的 blur / surface / wash / border 全部收口到 `src/shared/theme/designTokens.js`；仍保留在运行时中的 `GlassCard` 读取同文件里的 `GLASS` token；亮暗档位统一由 `useWallpaper().isWallpaperDark` 选择。

## 一、三层弥散阴影（L2·悬浮专用）

用 3 个嵌套 View 模拟现实光照：

| 层 | 职责 | opacity 系数 | radius 系数 |
|----|------|------------|------------|
| 第3层（最外） | 氛围光 | × 0.3 | × 2.5 |
| 第2层（中间） | 弥散光 | × 0.4 | × 1.2 |
| 第1层（最内） | 本影 | × 1.0 | × 1.0 |

> `shadowOffset` 一律 `{0, 0}`。

### 两种状态（同一套 shadow 层，只变颜色和强度）

> 普通 selected 态不属于这里。只有系统级 spotlight 高光态才允许进入颜色悬浮；首页迁移目标的 `spotlightId` 不属于系统级高光，必须保持普通 selected 白色软浮卡。

| 参数 | 纯粹悬浮（未选中） | 颜色悬浮（选中） |
|------|------------------|----------------|
| `shadowColor` | `#000000` | 灵魂色 |
| `shadowOpacity` 基础值 | **`0.06`（上限）** | **`0.35`** |
| `shadowRadius` 基础值 | **`3`** | **`10`** |

```javascript
const FLOATING_SHADOW = {
  shadowColor: "#000000",
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.06,
  shadowRadius: 3,
};

const SPOTLIGHT_SHADOW = {
  shadowColor: soulColor,
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.35,
  shadowRadius: 10,
};
```

> ❌ 禁止 `Animated.interpolate()` 插值阴影颜色 / opacity / radius
> ✅ 只允许按状态机在 `FLOATING_SHADOW` 和 `SPOTLIGHT_SHADOW` 间离散切换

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

### 系统圆形毛玻璃控件合同

适用对象：返回按钮、右上角更多按钮、浮动工具按钮、页面级加号。

| 参数 | 真值 |
|------|------|
| 控件尺寸 | 默认 `36 × 36`；BioDetail 阅读详情顶部返回/更多为 `40 × 40`；FAB 可到 `52 × 52` |
| 图标尺寸 | `20` |
| 圆角 | `size / 2` |
| BlurView intensity | 浅色 `25` / 深色 `40` |
| BlurView tint | 浅色 `'default'` / 深色 `'light'` |
| Glass Wash | 浅色 `rgba(255,255,255,0.15)` / 深色 `rgba(255,255,255,0.55)` |
| Rim Light | `StyleSheet.hairlineWidth` + `rgba(150,150,150,0.12)` |

> 结构铁律：小尺寸圆形毛玻璃控件使用 **单一圆面**，即 `BlurView + Glass Wash + Rim Light + icon`。
> 🔴 禁止为 `36–52` 的圆形控件再叠 `Inner Bevel` / 顶部白亮边；这种水平高光在圆面上会制造“顶部没填满”的假象。
> ✅ 如果圆面显得过空，优先提高统一 surface fill，不要额外加一层伪高光结构。
> ✅ 悬浮感必须来自共享 `GlassAddButton` 的 L2 三层弥散阴影，禁止页面局部给单颗圆形玻璃按钮补阴影。

> 顶部裸图标不属于本合同。裸图标继续使用 `size={22}`，不包毛玻璃。

### 系统浮动玻璃胶囊合同

适用对象：白板顶部标题胶囊、白板右上动作胶囊，以及未来一切覆盖内容的玻璃胶囊。

| 参数 | 真值 |
|------|------|
| 控件高度 | `38` |
| 圆角 | `19` |
| Blur 强度来源 | `src/shared/theme/designTokens.js` 中 `FLOATING_PILL` light/dark 档；按 `useWallpaper().isWallpaperDark` 选择 |
| Surface Fill | 浅色 `rgba(255,255,255,0.84)` / 深色 `rgba(255,255,255,0.18)` |
| Glass Wash | 浅色 `rgba(255,255,255,0.18)` / 深色 `rgba(255,255,255,0.58)` |
| 结构边界 | `StyleSheet.hairlineWidth` + 浅色 `rgba(120,120,120,0.18)` / 深色 `rgba(255,255,255,0.24)` |
| Inner Bevel | 同样来自 `FLOATING_PILL` token；浅色 `rgba(255,255,255,0.7) / rgba(0,0,0,0.05)`，深色 `rgba(255,255,255,0.40) / rgba(0,0,0,0.30)` |

> 这是**浮动玻璃胶囊**合同，不是 `DraggablePillRow` 的平面切换胶囊合同。
> 白板顶部中间标题胶囊就是这一合同的参考实现，后续不要再发明第二套描边强度。
> 底部导航 Tab Bar 胶囊也属于这一合同：材质参数跟 `useWallpaper().isWallpaperDark`，图标语义颜色才跟页面本身的暗亮态。
> 底部导航的形状与选中态详见 `../../sys-navigation-shell/SKILL.md`：必须是完整椭圆胶囊，选中态只让图标亮起，禁止黄色圈、背景块、光晕或 textShadow。

### 平面软胶囊合同

适用对象：仓库 / 想法首页分类标题、详情模板切换、颜色标签 tab、实体状态按钮的普通选中质感。

| 状态 | 真值 |
|------|------|
| 未选中 | 读取 `PILL.inactiveFill*` + `PILL.inactiveBorder*`；极淡体块，不裸字，不硬线框 |
| 普通选中 | 读取 `PILL.selectedFill*` + `PILL.selectedBorder*` + `PILL.shadowSelectedLayers`；白色软浮卡，延续实体状态选中胶囊的黑色弥散阴影感 |
| 迁移目标高亮 | 首页分类迁移目标必须复用普通选中的白色软浮卡，不使用灵魂色实底、黑色实底或彩色 L2 |

> 平面软胶囊禁止使用 `BlurView` / Inner Bevel。它靠白色软面、连续极轻灰色 rim、底部轻压边和 `PILL.shadowSelectedLayers` 建立层级；顶部边界不得用纯白高光做成断圈。普通 selected 禁止再用黑色 alpha 或灵魂色 alpha 染成灰块，也禁止退回发平的 `SHADOW.light`。

### 系统内联图标按钮合同

适用对象：搜索框清空、字段删除、图片移除、内容区折叠箭头、补录时间步进箭头。

| 参数 | 真值 |
|------|------|
| 常规尺寸 | `28 × 28` |
| 常规图标 | `18` |
| 默认背景 | `transparent` |
| 紧凑危险态 | `20 × 20` + `icon 12`，允许纯色实心圆底 |
| 允许微调 | 可按场景传 `backgroundColor / borderColor / borderWidth`，但结构仍是同一按钮组件 |

> 它是**内容内联动作**合同，不是标题栏按钮，也不是毛玻璃悬浮按钮。
> ❌ 禁止把它用到页面顶部头部
> ❌ 禁止把它冒充悬浮玻璃圆按钮
> ✅ 需要红色图片删除点、补录日期箭头、小型折叠按钮时，都先复用这一合同

## 三点五、重复视觉骨架合同

### 区块标题行（SectionHeaderRow）

适用对象：卡片内标题、小节标题、右侧轻操作标题行。

| 参数 | 真值 |
|------|------|
| 标题字号 | `17` |
| 标题字重 | `600` |
| 左侧图标 | `13–18` |
| 默认间距 | 图标右侧 `6`，整行底部 `8–12` |

> ✅ 右侧允许放 `InlineIconButton`、轻量计数、`全部 →`
> ❌ 禁止右侧塞大按钮或多行结构

### 折叠 / 跳转行（DisclosureRow）

适用对象：关联目标、折叠历史、跳转详情、行级入口。

| 参数 | 真值 |
|------|------|
| 标题字号 | `15` |
| 标题字重 | `500` |
| subtitle | `13 / textSecondary` |
| 箭头 | 前进 `chevron-forward`；折叠只用 `up/down` |

> ❌ 禁止同一类交互一会儿用 `>` 一会儿用 `∨`

### 空状态（EmptyStateBlock）

适用对象：页面空态、卡片空态、图表无数据态。

| 参数 | 真值 |
|------|------|
| icon | 默认 `48` |
| title | `15 / 500` |
| hint | `13 / 18 lineHeight` |
| 垂直留白 | `40`；局部小空态可降到 `14–24` |

> ✅ 小空态允许省略 icon
> ❌ 禁止重新手写一套 `Text opacity 0.6 + marginTop 7`

### 加号 + 文案新增入口（InlineCreateAction）

适用对象：内容区内新增数据项、区块、阶段、项目、状态。

| 参数 | 真值 |
|------|------|
| 图标 | 默认 `18` |
| 文案 | `15 / 500` |
| 变体 | `bare` / `dashed` |

> `bare` = 行内新增
> `dashed` = 占位式新增卡槽
> ❌ 禁止每个模块再手写一套 `Ionicons add-circle-outline + Text`

### 日期 / 时间滚轮选择器（CustomCalendarModal / WheelPicker）

适用对象：行动开始/截止日期、行动开始/结束时间、项目开始/结束日期、实体日期属性、想法日期修改。

| 参数 | 真值 |
|------|------|
| 结构 | 年 / 月 / 日 三列垂直滚轮 |
| 可见行数 | `5` |
| 行高 | `44` |
| 选中行 | 胶囊形浅灰选区，文字 `20 / 600 / textPrimary` |
| 非选中行 | `20 / 500 / textTertiary`，降低透明度 |
| 弹层 | 统一使用底部 `WheelPickerSheet`，日期 / 时间不得一个居中浮卡、一个底部 sheet |
| 提交 | 右上角 `完成`；日期确定后输出 `YYYY-MM-DD`，时间确定后保存当前开始 / 结束时间 |

> ✅ 日期滚轮和时间滚轮必须读取 `src/shared/components/ui/wheelPickerTokens.js`，保持同一条视觉轴、同一吸附行高和同一选中态。
> ❌ 禁止恢复月历网格、星期标题、左右滑动切换月份。
> ❌ 禁止时间选择器另写 `40px` 行高、蓝色选中态、上下线选中框或业务层手写第二套 Modal 壳。
> ✅ 月份/年份变化时，日期必须自动收敛到合法最大日。

## 三、边框

> **边框语义已收口为 4 类系统边界**，业务层不得新增第五类：
>
> - `none`：默认卡片，无显性边框
> - `hairline`：极弱边界，防止白卡片融入背景
> - `rimLight`：材质边界，表达物理边缘感
> - `structural`：逻辑分组框，如 Stage 容器、框选区域

### 两档边框

| 档位 | borderWidth | 场景 |
|------|------------|------|
| **纱** | `StyleSheet.hairlineWidth` | `hairline` / `rimLight` 默认态 |
| **框** | `1.5–2.5` | `selectedOutline` 高亮态 / 灵魂色标记 |

### Rim Light（始终存在）

```javascript
borderWidth: StyleSheet.hairlineWidth,
borderColor: 'rgba(150, 150, 150, 0.12)',  // 微妙灰
borderBottomColor: 'rgba(0, 0, 0, 0.04)',  // 底部暗边
borderCurve: 'continuous',
```

> ❌ 浅色模式禁止 `rgba(255,255,255,...)` 做边框色 — 白边在白底上隐形
> ❌ 禁止 `borderColor: '#E0E0E0'` 硬编码
> ✅ `structural` 边界合法存在，但必须极细、极淡，只能用于逻辑区域分组，不能拿来制造业务卡片层级

### 交互胶囊（inactive）边界合同

> 适用对象：分类胶囊、过滤胶囊、模板切换胶囊。
> 不适用：状态 badge、时间 badge、Tab Bar、毛玻璃悬浮控件。

| 参数 | 浅色 | 深色 |
|------|------|------|
| `backgroundColor` | `rgba(60,60,67,0.045)` | `rgba(255,255,255,0.10)` |
| `borderWidth` | `1` | `1` |
| `borderColor` | `rgba(60,60,67,0.09)` | `rgba(255,255,255,0.20)` |
| `borderBottomColor` | `rgba(60,60,67,0.07)` | `rgba(255,255,255,0.12)` |

> 核心原则：inactive 胶囊不是“没有边界的文字”，而是“极淡体块 + 极轻结构边界”。
> ❌ 禁止退回纯裸字
> ❌ 禁止上升为硬线框工具风
> ✅ 要让用户一眼知道“这是可点击的切换控件”
> ✅ `ColorLabelPicker` 的中性色标签 chip、色系切换 tab 也属于这一合同
> 🔴 这类平面切换胶囊禁止使用 `BlurView`、Inner Bevel 或顶部白亮边；那是悬浮玻璃控件语言，会在浅色主题里显得“没填满”
> 🔴 这类平面切换胶囊的视觉状态必须离散切换，不要对背景 / 边框做 `Animated.interpolate()`；代码应尽量收敛成单一实体面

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
| **Bounceable** | 所有 TouchableOpacity | `src/shared/components/ui/Bounceable.js` |
| **GlassCard** | 毛玻璃卡片 | `src/shared/components/ui/GlassCard.js` |
| **GlassAddButton** | 页面级圆形按钮 | `src/shared/components/ui/GlassAddButton.js` |

> `GlassCard` 是当前运行时中仍保留的玻璃卡片例外，不代表“所有内容卡片都应该做成毛玻璃”。
> 新的业务卡片、逻辑分组框、列表主体仍应优先使用普通平面卡片。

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
<View style={{ borderRadius: 20, borderCurve: 'continuous',
  shadowColor, shadowOffset: {width:0,height:0},
  shadowOpacity: opacity*0.3, shadowRadius: radius*2.5 }}>
  {/* 第2层：弥散光 */}
  <View style={{ borderRadius: 20, borderCurve: 'continuous',
    shadowColor, shadowOffset: {width:0,height:0},
    shadowOpacity: opacity*0.4, shadowRadius: radius*1.2 }}>
    {/* 第1层：本影 + 内容 */}
    <View style={{ borderRadius: 20, borderCurve: 'continuous',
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
| 🔴 | **结构框只用于分组** | `structural` 边界只服务逻辑区域，不服务普通卡片抬升 |
| 🔴 | **禁止 LinearGradient 做 Inner Bevel** | transparent = 黑色 0%，灰带 |
| 🟡 | **Bounceable 布局用 contentStyle** | style 上的 flexDirection 无效 |

## 范例文件

| 文件 | 角色 |
|------|------|
| `DraggablePillRow.js` | 胶囊三态标准参考 |
| `ItemCard.js` | L1 浮卡 |
| `StatusSection.js` | L2 矩形按钮 |
