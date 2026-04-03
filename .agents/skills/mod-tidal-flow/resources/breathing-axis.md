# 呼吸感轴线 (The Breathing Axis)

> 父 SKILL：`mod-tidal-flow/SKILL.md` 架构分层
> 设计原型：`design-prototype/breathing-timeline.html`

## 架构定位

呼吸感轴线是「当下」模块的**底层 Layer 0** — 它是一条有节奏的垂直生命线，从日出到日落贯穿整个时间结构。行动和指针都"活在"这条轴线之上。

```
AXIS = 宇宙时间结构（不管你做不做事它都在）
  │
  ├── sunrise  ← 一天的起始锚点
  ├── action   ← 人的意志施加在时间上
  ├── gap      ← 时间的留白（不是空白，是呼吸）
  ├── action
  ├── sunset   ← 一天的终止锚点
  └── dusk     ← 日落后的黄昏氛围
```

## 设计 Token

> 将来从 `BreathingTimeline.constants.js` 导入；当前硬编码于实现中。

```js
export const AXIS = {
    // 三列布局
    TIME_W:     52,     // 左列：时间
    AXIS_W:     20,     // 中列：轴线
    TIME_PR:    12,     // 时间列 paddingRight
    CONTENT_PL: 12,     // 内容列 paddingLeft

    // 圆点尺寸
    DOT: {
        action:  8,     // 行动节点圆点
        anchor:  5,     // 日出/日落锚点圆点
    },

    // 线段宽度
    LINE: {
        active:  2,     // 行动段实线
        gap:     1.5,   // 间隙段虚线
    },

    // 颜色系统
    COLOR: {
        gap:        '#E0E0E4',  // 间隙虚线
        sunrise:    '#E8E0D0',  // 暖调晨光
        sunset:     '#D8D0E4',  // 冷调暮色
        gapLabel:   '#D1D1D6',  // 间隙标注文字
        anchorText: '#C7C7CC',  // 日出日落时间文字
        anchorLabel:'#D1D1D6',  // 日出日落标签（更淡）
        duskBg:     'rgba(88,86,214,0.025)', // 黄昏区背景
    },
};
```

## TimelineNode 类型系统

### 5 种节点形态

| type | 左列（timeCol） | 轴列（axisCol） | 右列（contentCol） |
|------|----------------|----------------|-------------------|
| `sunrise` | `06:35` tabular-nums #C7C7CC | ●5px #E8E0D0 | `日出` #D1D1D6 |
| `gap` | 空 | ┊虚线 1.5px #E0E0E4 | 空 + 标注overlay |
| `action` | `18:00` + `1h` | ●8px 灵魂色 + 2px 线 | children slot |
| `sunset` | `18:30` tabular-nums #C7C7CC | ●5px #D8D0E4 | `日落` #D1D1D6 |
| `dusk-fade` | 空 | ┊虚线→opacity 0.5 | 空 |

### 行动内段（Active State）

| 元素 | 规格 |
|------|------|
| 圆点 | 8×8px, borderRadius=4, 实心 `getSoulAttribute(color_type).color` |
| 实线 | width=2px, borderRadius=1, 灵魂色 opacity=0.5 |
| 当前行动 | 圆点透明（由金色指针接管） |
| 位置 | paddingTop=6, 线从圆点中心(14px)向下延伸 |

### 间隙段（Gap State）

| 元素 | 规格 |
|------|------|
| 虚线 | width=0, borderLeftWidth=1.5, #E0E0E4, borderStyle='dashed' |
| 间隙标注 | fontSize=9, #D1D1D6, tabular-nums, 白底居中压在虚线上 |
| 显示阈值 | gapMinutes ≥ 60 才显示标注文字 |
| 标注格式 | ≥120min → `{N}h`, <120min → `{N}min` |
| 高度 | maSpacing(gapMinutes)，标注行最低 24px |

## 日出日落锚点

### 数据源：getSunTimes(month)

文件：`src/shared/utils/sunTimes.js`

```javascript
// 近似法 — 按月查表，北半球中纬度 (~30°N)
// 返回 { sunrise: "06:35", sunset: "18:30", sunriseMins: 395, sunsetMins: 1110 }
const SUN_TABLE = [
  { sunrise: "07:15", sunset: "17:45" }, // 1月
  { sunrise: "07:00", sunset: "18:10" }, // 2月
  { sunrise: "06:35", sunset: "18:30" }, // 3月
  { sunrise: "06:05", sunset: "18:50" }, // 4月
  { sunrise: "05:45", sunset: "19:10" }, // 5月
  { sunrise: "05:35", sunset: "19:25" }, // 6月
  { sunrise: "05:40", sunset: "19:25" }, // 7月
  { sunrise: "05:55", sunset: "19:10" }, // 8月
  { sunrise: "06:10", sunset: "18:40" }, // 9月
  { sunrise: "06:25", sunset: "18:05" }, // 10月
  { sunrise: "06:45", sunset: "17:35" }, // 11月
  { sunrise: "07:10", sunset: "17:30" }, // 12月
];
```

### 日出节点布局

```
[06:35 右对齐] [●5px #E8E0D0] [日出 左对齐 极淡]
               marginBottom: 4
```

### 日落节点布局

```
日落插入位置 = 最后一个 endMins ≤ sunsetMins 的行动之后
前导间隙虚线 height=12
[18:30 右对齐] [●5px #D8D0E4] [日落 左对齐 极淡]
               marginBottom: 4
```

## 黄昏区（Dusk Zone）

| 属性 | 规格 |
|------|------|
| 范围 | 日落标记后到列表结尾 |
| 背景 | `rgba(88,86,214,0.025)` 渐变 |
| 圆角 | borderRadius=16 |
| 虚线 | 从日落标记向下渐隐，opacity=0.5 |
| 终章 | 「今天，什么留下了？」自然落入此区域 |

## 实现文件映射

| 文件 | 状态 | 职责 |
|------|------|------|
| `shared/utils/sunTimes.js` | ✅ 已创建 | getSunTimes 工具函数 |
| `TidalEnergyRow.js` | ✅ 已改造 | 轴线行动段（●+线）替代旧 bar+timeline |
| `TidalFlowSection.js` | ✅ 已改造 | 日出/间隙虚线/日落/渐隐 |
| `DaseinView.styles.js` | ✅ 已改造 | timeCol 52, 指针对齐 55 |
| `breathing-timeline/BreathingTimeline.constants.js` | 🔲 待创建 | Token 化 |
| `breathing-timeline/TimelineNode.js` | 🔲 待创建 | 统一 5 种节点 |
| `breathing-timeline/NowPointerOverlay.js` | 🔲 待创建 | 意识指针渲染 |
| `breathing-timeline/usePointerSystem.js` | 🔲 待创建 | 指针数学+手势 |

## 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **Token 唯一性** | 三列宽度/颜色/尺寸引用 AXIS Token，禁止硬编码魔数 |
| 🟡 P1 | **三列宽度同步** | timeCol/axisCol/contentCol 修改须全文 grep 确认所有引用 |
| 🟡 P1 | **灵魂色圆点** | 禁止灰色或固定色（`isCurrent` 时除外，由指针接管） |
| 🟡 P1 | **间隙虚线居中** | 用 `alignItems: 'center'` 精确对齐 axisCol 中心 |
| 🟡 P1 | **日出日落·近似法** | 禁止引入 expo-location 或任何位置权限 |
| 🟡 P1 | **日出日落·左列对齐** | 时间放 timeCol（与行动时间同列），标签放 contentCol |
| 🟡 P1 | **不用 SVG** | FlexBox 行模型足够，不引入 react-native-svg |
