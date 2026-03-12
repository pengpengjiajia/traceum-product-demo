---
description: 减熵 App UI 设计系统与产品哲学 — 写 UI 代码时必须遵守的规范
---

# UI 设计 Skill

> 产品哲学详细版见 `docs/product_philosophy.md`。

## 产品哲学核心

**减熵 = 从混沌中织出觉知**

设计原则（按优先级）：
1. **有意义，而非有记录** — 帮助觉察，不增加负担
2. **动态，而非档案** — 活系统，可演化、可关联
3. **关联，而非分类** — 图谱思维，不是文件夹
4. **向内，而非向外** — 面向自己，非社交
5. **告别是成长** — 放下也有尊严

## 三空间 + 图谱架构

App 以**此在（规划）为中枢**，左右两翼分别是实体和想法：

```
  🏠 照面空间        📋 此在空间         💡 涌现空间
   （左Tab）        （中间Tab）         （右Tab）

  实体仓库      ← 当下的存在中枢 →     想法碎片
  心愿·告别        行动·打卡·专注        堆叠·@引用
  照面·收藏        日记·目标·项目        种植·迭代
                   甘特图·日历
                       ↓
                 底部展开：完整规划树
                 (目标 → 项目 → 行动)

           🔗 图谱：贯穿三空间的关联网络
```

- **照面空间**：你与外部世界接触的证据（实体）
- **此在空间**：当下存在——今日行动、背后的规划体系（目标/项目/行动）、日记
- **涌现空间**：意识与潜意识交界处的想法碎片
- **图谱**：跨越三空间的关联层，@引用、反向链接、力导向可视化

## 视觉基调

**减法与无界 (Borderless & Subtractive)**
摒弃多余的框线与底色，用留白和排版建立秩序，追求极致清爽与呼吸感。

| 维度 | 规范 |
|------|------|
| 背景 | `WallpaperContext` 壁纸系统：7 档预设色（默认淡蓝/暖霞/薄荷/梦幻紫/星空/纯白/深邃）+ 每页可设自定义图片壁纸 |
| 毛玻璃 | `glassIntensity`（默认 75）可由用户调节，GlassCard 的 BlurView 强度跟随此值 |
| 容器 | 节制使用 GlassCard。列表项应去掉外围卡片，仅用 `hairlineWidth` 的极浅分割线 (`rgba(0,0,0,0.05)`) |
| **层级与光影** | **微边框与深邃悬浮 (Micro-borders & Depth)**：摒弃僵硬的实心边框或深色分割线。卡片应采用 `StyleSheet.hairlineWidth` 宽度的极细反光边框（如 `rgba(255,255,255,0.7)` 模拟通透玻璃光泽）。配合一层极柔和宽阔、带有一定冷色/主题色的阴影（如 `shadowColor: '#002B5B', shadowOpacity: 0.08, shadowRadius: 24`），将容器"托"起来拉开 Z 轴空间，消除"贴片感"。 |
| 图标 | 优先使用无背景的裸图标 (Naked glyphs)，摒弃将图标包裹在彩色圆角矩阵中的廉价做法 |
| 分割 | 必须使用 `StyleSheet.hairlineWidth` 作为唯一的线条宽度尺度 |

## 字体策略（方案B）

**系统字体为主，Serif 仅点缀标题。**

| 字体 | 用途 | 哲学定位 |
|------|------|---------|
| **Hero Numbers** (系统) | 仪表盘关键指标、核心大数字 | 极致冲击力：`28px/800`，紧凑字距 `letterSpacing: -1.0`，表格数字 |
| **Micro Labels** (系统) | 图标下方标签、统计单位 | 极致克制：`10px/600`，全大写，宽字距 `letterSpacing: 0.5` |
| **系统默认** (iOS/Android) | 正文、按钮、时间标签、列表 | 日常阅读，清晰高效 |
| **NotoSerifSC_700Bold** | 页面大标题、分类名、各类实体名 | 「命名即觉知」— 凡被命名的都用衬线体赋予仪式感 |

### 使用规则

```
✅ Serif 的正确场景（DS.font.serif）：
  - 页面大标题（"规划"、"仓库"）
  - 分类标题
  - 想法堆叠标题
  - 实体名称标题
  - 任何「命名即觉知」的文字

❌ Serif 不使用：
  - 正文内容、副标题
  - 按钮文字
  - 时间标签、badge
  - 表单输入、占位符
  - 列表项内容

❌ 禁止使用 NotoSansSC — 用系统字体替代
```

### 令牌引用

```javascript
import { DS } from '@shared/theme/designTokens';

// 字族
DS.font.serif    // 'NotoSerifSC_700Bold' — 标题
DS.font.system   // undefined — 系统默认（不需要指定 fontFamily）

// 数字场景
style={{ fontVariant: ['tabular-nums'] }}  // 等宽数字对齐
```

## 组件规范

| 组件 | 规范 |
|------|------|
| **Bounceable** | **必须使用**。替代所有 `TouchableOpacity`。按下时使用物理弹簧缩放 (`scaleTo={0.97}` / `0.88`)，而非廉价的透明度闪烁。 |
| **GlassAddButton** | **所有页面级圆形图标按钮统一使用** `@shared/components/ui/GlassAddButton`（导出名 `GlassIconButton`）。毛玻璃圆形（BlurView + `rgba(255,255,255,0.4)` 白膜 + `hairlineWidth` 极细白色边框 + `#002B5B` 冷调阴影），包裹 `Bounceable`（`scaleTo=0.88`）。默认 `iconColor='#3C3C43'`（iOS secondaryLabel），`size` 默认 36。支持 `active` 态（高亮背景色）。**禁止**各页面独立写白色圆形 + shadow 的操作按钮。 |
| GlassCard | 一级页面内容悬浮块，圆角 16-22，毛玻璃 + 白色极细边框 |
| Pill 胶囊 | `[图标] [文字] [·] [数值]`，背景极其微弱的透明，边框 `transparent` |
| Section Header | `[图标 13px] [标题 13px/600] [操作文字]`，标题 textSecondary |
| 列表行 | `[左区] [主内容 flex:1] [右操作]`，paddingV 11-14 |
| Modal | 遮罩 `rgba(0,0,0,0.5)`，白底，顶部圆角 24，灰色拖拽条 |
| 主按钮 | 背景 brand，白字 16/700，圆角 10 |
| 次按钮 | 背景 brandLight，brand 字 14/600，圆角 10 |

## 页面层级

| | 一级页面（Tab） | 二级页面（Push） |
|---|---|---|
| 背景 | LinearGradient + 光斑 | 纯色 background |
| 容器 | GlassCard (radius 16) | **一整张连续卡片** (radius 16, 白底, 内用分割线区分章节) |
| 间距 | paddingH 16 | paddingH 20 |
| 标题 | H1 28/800 | HeaderBar H3 16/600 |

### 二级页面「一卡到底」铁律

> 所有 Push 进入的详情页（实体详情、行动详情、项目详情等），正文区域使用 **一整张连续白色卡片**，不允许拆成多个独立小卡片。

| 项目 | 规范 |
|------|------|
| 容器 | 单一 `View` + `styles.card`（白底、radius 16、shadow） |
| 章节分隔 | 卡片内用 `1px #F0F0F0` 横线 + `marginVertical: 8` 分割 |
| 章节标题 | `cardHeaderTitle`（16px/700），`marginTop: 8` |
| 条件章节 | 整块 `{condition && <View>...</View>}`，分割线也跟条件走 |

```jsx
// ✅ 正确：一整张卡片 + 分割线
<View style={styles.card}>
  {/* 章节 A */}
  <Text style={styles.cardHeaderTitle}>打卡记录</Text>
  {/* ...内容... */}

  <View style={{ height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 }} />

  {/* 章节 B */}
  <Text style={styles.cardHeaderTitle}>详情信息</Text>
  {/* ...内容... */}

  <View style={{ height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 }} />

  {/* 章节 C */}
  <Text style={styles.cardHeaderTitle}>关联实体</Text>
  {/* ...内容... */}
</View>

// ❌ 错误：拆开多张卡片
<View style={styles.card}>{/* A */}</View>
<View style={styles.card}>{/* B */}</View>
<View style={styles.card}>{/* C */}</View>
```

> [!IMPORTANT]
> **Modal 弹窗也遵守此规则**。如 `PlanDetailModal`、`VisionDetailModal` 等以 Modal slide-up 形式展示的详情页，正文区域同样使用一整张连续卡片，不拆分。

## 灵魂六色与克制原则

6 种人格色 (`SOUL_COLORS`)，全局影响配色。使用 `getSoulAttribute(color_type)` 获取。

**克制的灵魂色 (Restrained Soul Colors)**：
- **禁止大面积铺色**：灵魂色是精神属性的映射，应如点睛之笔，而非视觉噪音。
- **化作极细线索**：替代粗壮的色块，使用极细的指示线（如 2px 宽的竖条 `bar`，`opacity: 0.75`）。
- **框纱替代实心**：对于标签(Tag)，替代高透明度背景铺色，使用微边框配合文字色（`borderWidth: 1, borderColor: color+'60'`）。

## 技术栈

| 项 | 技术 |
|----|------|
| 框架 | React Native (Expo) |
| 数据库 | SQLite (expo-sqlite) |
| 导航 | React Navigation (Tab + Stack) |
| 手势 | react-native-gesture-handler |
| 动画 | react-native-reanimated |

## 日历视图交互规范

| 操作 | 交互 | 实现 |
|------|------|------|
| 滚动 | 单指上下 | RN ScrollView |
| 点击行动 | 快速点触 | PanResponder tap (dx<10 && dy<10) |
| 长按拖动 | 400ms + 拖 | PanResponder + TerminationRequest 协商 |
| 空白创建 | 600ms 长按 | Gesture.LongPress (RNGH) |
| 缩放 | 双指捏合 | Gesture.Pinch (RNGH) |

## 哲学校验清单

新功能设计时对照：
- [ ] 帮助觉察 vs 增加负担？
- [ ] 数据可演化、可关联？
- [ ] 图谱思维 vs 文件夹？
- [ ] 面向自己 vs 社交？
- [ ] 允许后补/浮现 vs 强制设定？
- [ ] 有来处（根）？
- [ ] 有放下的通道？
