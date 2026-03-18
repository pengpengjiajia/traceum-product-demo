---
description: 减熵 App UI 设计系统 — 写 UI 代码时必须遵守的视觉规范
---

# UI 设计 Skill

> 产品哲学详细版见 `docs/product_philosophy.md`。
> 架构与布局见 `docs/APP_OVERVIEW.md`。
> 各模块操作逻辑见对应代码文件头部注释。

## 视觉基调

**减法与无界 (Borderless & Subtractive)**
摒弃多余的框线与底色，用留白和排版建立秩序，追求极致清爽与呼吸感。

| 维度 | 规范 |
|------|------|
| 背景 | `WallpaperContext` 壁纸系统：7 档预设色（默认淡蓝/暖霞/薄荷/梦幻紫/星空/纯白/深邃）+ 每页可设自定义图片壁纸 |
| 毛玻璃 | `glassIntensity`（默认 75）可由用户调节，GlassCard 的 BlurView 强度跟随此值 |
| 容器 | 节制使用 GlassCard。列表项应去掉外围卡片，仅用 `hairlineWidth` 的极浅分割线 (`rgba(0,0,0,0.05)`) |
| **层级与光影** | **微边框与深邃悬浮**：`StyleSheet.hairlineWidth` 极细反光边框（`rgba(255,255,255,0.7)`）+ 柔和冷调阴影（`shadowColor: '#002B5B', shadowOpacity: 0.08, shadowRadius: 24`） |
| **同色光晕** | **Self-Luminous Glow**：选中/激活态元素使用自身颜色作为阴影色（详见下方规范） |
| 图标 | 优先使用无背景的裸图标 (Naked glyphs)，摒弃将图标包裹在彩色圆角矩阵中的廉价做法 |
| 分割 | 必须使用 `StyleSheet.hairlineWidth` 作为唯一的线条宽度尺度 |

## 🔴 打破边界的聚光灯光晕（Boundary-Breaking Spotlight Glow）

**所有按钮和交互元素的选中/激活态，必须使用"打破边界"的同色光晕。**
光晕必须溢出元素边界，像聚光灯一样照亮周围空间，而非被容器裁切。

### 核心技术：两个缺一不可

```javascript
// 1️⃣ 元素自身：同色阴影
activeButton: {
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',       // ← 阴影色 = 自身颜色
    shadowOffset: { width: 0, height: 0 },  // ← 居中发光，非下坠
    shadowOpacity: 0.5,           // ← 大胆的不透明度
    shadowRadius: 16,             // ← 大半径 = 光晕弥散远
    elevation: 6,
}

// 2️⃣ 所有祖先容器：必须允许溢出！
<View style={{ overflow: 'visible' }}>   // ← 没有这个，光晕被裁切
    <View style={activeButton} />
</View>
```

> [!CAUTION]
> `overflow: 'visible'` 必须设置在**所有祖先容器**上，否则 iOS 会裁切阴影。
> 这是"打破边界"效果的绝对前提。

### 三档光晕强度

| 档位 | shadowOpacity | shadowRadius | shadowOffset | 适用场景 |
|------|-------------|-------------|-------------|---------|
| **聚光灯** (Spotlight) | `0.50 ~ 0.60` | `14 ~ 20` | `{ 0, 0 }` | 当前选中日期、主操作按钮、打卡成功反馈 |
| **呼吸光** (Ambient) | `0.30 ~ 0.40` | `8 ~ 12` | `{ 0, 2 }` | Tab 高亮、进度节点、能量条 glow |
| **微光** (Subtle) | `0.15 ~ 0.25` | `4 ~ 6` | `{ 0, 1 }` | 次级按钮 hover、完成状态圆点 |

### 已有范例

- **WeekStrip 选中日期**：聚光灯档，`shadowColor: '#007AFF', shadowOpacity: 0.35, shadowRadius: 10`（可升至 0.50/16）
- **打卡完成圆点**：呼吸光档，`shadowColor: '#34C759'`
- **能量条拖拽**：呼吸光档，跟随灵魂色 `shadowColor: action.color`

### ⛔ 禁止

```
❌ shadowRadius < 4 的"不发光的阴影"用于选中态
❌ shadowColor 和 backgroundColor 不一致（灰色阴影 + 蓝色背景）
❌ 父容器 overflow: 'hidden' 裁切了光晕却不知道
❌ 大面积卡片使用聚光灯档（应只用于小元素）
```

## 灵魂色系统（8 预设 + 自定义）

8 种生活领域色 (`SOUL_COLORS`)，全局影响配色。使用 `getSoulAttribute(color_type)` 获取。

| color_type | 标签 | 颜色 | 用途 |
|-----------|------|------|------|
| `pure` | 默认 | #007AFF | 无分类 |
| `work` | 工作 | #3478F6 | 工作相关 |
| `health` | 健康 | #34C759 | 运动/健康 |
| `study` | 学习 | #5856D6 | 学习/教育 |
| `finance` | 理财 | #FF9500 | 理财/投资 |
| `creative` | 创造 | #FF2D55 | 创作/表达 |
| `social` | 社交 | #50E3C2 | 社交/关系 |
| `life` | 生活 | #A2845E | 日常事务 |
| `growth` | 成长 | #AF52DE | 个人成长 |

自定义格式：`"custom|#HEX|标签名"` — 用户可在标签权重页自定义颜色和名称。

**行动继承目标颜色**：新建行动/项目时默认继承父目标的 `color_type`，可手动覆盖。

**克制的灵魂色 (Restrained Soul Colors)**：
- **禁止大面积铺色**：灵魂色是精神属性的映射，应如点睛之笔。
- **化作极细线索**：极细指示线（2px 竖条，`opacity: 0.75`）替代色块。
- **框纱替代实心**：标签用微边框（`borderWidth: 1, borderColor: color+'60'`）。

### 灵魂色在时间河流中的表现

- 单色日：整根柱子一个颜色
- 多色日：从底部往上堆叠各灵魂色段
- 情绪调制：mood 高 → 柱子亮，mood 低 → 柱子暗
- EMA 趋势线穿越柱子，展示「上升还是下降」

## 字体策略

**系统字体为主，Serif 仅点缀标题。**

| 字体 | 用途 | 规格 |
|------|------|------|
| **Hero Numbers** (系统) | 仪表盘关键指标 | `28px/800`，`letterSpacing: -1.0`，tabular-nums |
| **Micro Labels** (系统) | 图标下方标签、统计单位 | `10px/600`，全大写，`letterSpacing: 0.5` |
| **系统默认** | 正文、按钮、列表 | 清晰高效 |
| **NotoSerifSC_700Bold** | 页面大标题、实体名 | 「命名即觉知」仪式感 |

```
✅ Serif（DS.font.serif）：页面大标题、分类名、实体名
❌ Serif 不用于：正文、按钮、时间标签、表单、列表内容
❌ 禁止使用 NotoSansSC — 用系统字体替代
```

```javascript
import { DS } from '@shared/theme/designTokens';
DS.font.serif    // 'NotoSerifSC_700Bold'
DS.font.system   // undefined — 系统默认
style={{ fontVariant: ['tabular-nums'] }}  // 等宽数字
```

## 组件规范

| 组件 | 规范 |
|------|------|
| **Bounceable** | **必须使用**。替代所有 `TouchableOpacity`。缩放规范详见 `gesture-principles.md` |
| **GlassAddButton** | 所有页面级圆形图标按钮统一使用（导出名 `GlassIconButton`） |
| **TimeRiver** | 30 天柱状流 + EMA 趋势线 + 金色光点。用于主页 |
| **EnergyArc** | Catmull-Rom 平滑曲线 + 金色光点。用于目标详情页 |
| GlassCard | 圆角 16-22，毛玻璃 + 白色极细边框 |
| Pill 胶囊 | `[图标] [文字] [·] [数值]`，背景极透明，边框 transparent |
| Section Header | `[图标 13px] [标题 13px/600] [操作文字]`，标题 textSecondary |
| 列表行 | `[左区] [主内容 flex:1] [右操作]`，paddingV 11-14 |
| Modal | 遮罩 `rgba(0,0,0,0.5)`，白底，顶部圆角 24，灰色拖拽条 |
| 主按钮 | 背景 brand，白字 16/700，圆角 10 |
| 次按钮 | 背景 brandLight，brand 字 14/600，圆角 10 |

## 页面层级

| | 一级页面（Tab） | 二级页面（Push） |
|---|---|---|
| 背景 | LinearGradient + 光斑 | 纯色 background |
| 容器 | GlassCard (radius 16) | **一整张连续卡片** (radius 16, 白底) |
| 间距 | paddingH 16 | paddingH 20 |
| 标题 | H1 28/800 | HeaderBar H3 16/600 |

### 二级页面「一卡到底」铁律

> 所有 Push 进入的详情页，正文区域使用 **一整张连续白色卡片**，不拆成多个独立小卡片。

| 项目 | 规范 |
|------|------|
| 容器 | 单一 `View` + `styles.card`（白底、radius 16、shadow） |
| 章节分隔 | 卡片内用 `1px #F0F0F0` 横线 + `marginVertical: 8` |
| 条件章节 | 整块 `{condition && <View>...</View>}`，分割线也跟条件走 |

> [!IMPORTANT]
> **Modal 弹窗也遵守此规则**。PlanDetailModal、VisionDetailModal 等同样使用一卡到底。

## 哲学校验清单

新功能设计时对照（详见 `docs/product_philosophy.md`）：
- [ ] **镜子 vs 仪表盘？** — 展示轨迹而非评判表现
- [ ] 有意义 vs 只是有记录？
- [ ] 数据是活的 vs 变档案？
- [ ] 图谱思维 vs 文件夹思维？
- [ ] 面向自己 vs 面向他人？
- [ ] 允许沉默 vs 强迫表达？
- [ ] **先感知再行动？** — 首屏不该是行动列表
- [ ] **自由优先、结构后生？** — 避免甘特图等项目管理范式
