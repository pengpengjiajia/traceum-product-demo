# 呼吸感轴线 (The Breathing Axis)

> 父 SKILL：`../SKILL.md` 架构分层
> 设计原型：`design-prototype/breathing-timeline.html`

## 架构定位

呼吸感轴线是「当下」模块的**底层 Layer 0** — 它是一条有节奏的垂直生命线，从日出前短缓冲到 23:59 贯穿清醒日结构。行动和指针都"活在"这条轴线之上。

```
AXIS = 宇宙时间结构（不管你做不做事它都在）
  │
  ├── dawn-buffer ← 日出前短缓冲（不是凌晨睡眠）
  ├── sunrise     ← 自然锚点，视觉上必须靠上
  ├── action   ← 人的意志施加在时间上
  ├── gap      ← 时间的留白（不是空白，是呼吸）
  ├── action
  ├── sunset   ← 一天的终止锚点
  ├── dusk     ← 日落后的黄昏氛围
  └── 23:59       ← 清醒日河床终点
```

## 坐标真相源

- Rail 先存在，行动不负责撑开时间轴。
- `getAwakeDayTimeRange(sunriseMins)` 生成清醒日窗口：`sunrise - 60min → 23:59`。
- `dayTimeToY(mins, height, range)` 是唯一时间 → Y 映射：凌晨睡眠时间不吃掉主轴空间，日出必须落在上方区域。
- `dayYToTime(y, height, range)` 是拖拽唯一逆映射；禁止用行动行布局反推时间。
- 行动行使用 `position:absolute` 投影到 `dayTimeToY(start_time) - ACTION_DOT_CENTER`。
- `buildAnchors` 只服务边界触感，不再参与坐标计算。
- 无行动 / 无定时行动也必须渲染完整 Rail，并接入同一套指针拖拽手势。

## 投影可读层

真实时间和文字可读性是两层：

- `dotY = dayTimeToY(start_time, height, range)` 是行动的真实时间点，圆点必须落在这里。
- 行动标题不是坐标真相源，只是投影标签；必须通过密集点避让算法得到 `labelTop`。
- 当多个行动在视觉上靠得太近，圆点可以真实靠近，但标题必须按最小行距堆叠。
- 当行动点靠近 NowPointer，标题要避开胶囊和金线；指针是当下真相源，不能被行动标题压住。
- 当左侧时间标签会相互挤压，只保留簇内必要标签；被隐藏的时间应在对应标题旁补充。
- 禁止把完整行动列表行直接贴在 dotY 上；定时行动必须使用“真实点 + 避让标签 + 轻连接线”的投影结构。

## 设计 Token

> 真相源：`src/features/Schedule/components/breathing-timeline/BreathingTimeline.constants.js`。禁止在业务组件里复制这些数字。

```js
export const RAIL_W = 36;
export const ACTION_DOT_CENTER = 20;
export const RAIL_DOT_SIZE = 8;
export const RAIL_DOT_CENTER_X = 32;
export const NOW_DOT_SIZE = 14;
export const NOW_LINE_START = 39;
export const NOW_CONTAINER_H = 36;
export const NOW_MARGIN_TOP = -18;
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
| Rail | 静态双层线贯穿清醒日画布 |
| 间隙 | 不额外生成 spacer，不显示时长文字 |
| 留白 | 由 `dayTimeToY` 的日内映射自然形成 |
| 交互 | 拖拽指针经过留白时通过 `dayYToTime` 还原时间 |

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
| `src/shared/utils/sunTimes.js` | ✅ 已创建 | getSunTimes 工具函数 |
| `src/features/Schedule/components/TidalEnergyRow.js` | ✅ 已改造 | 行动卡片 + Rail 轴线段 |
| `src/features/Schedule/components/TidalFlowSection.js` | ✅ 已改造 | 区块编排 + 指针状态机 |
| `src/features/Schedule/components/DaseinView.styles.js` | ✅ 已改造 | Rail 列宽读取 `RAIL_W`，禁止本地魔数 |
| `src/features/Schedule/components/TidalTimelinePane.js` | ✅ 已创建 | Rail / 投影行动 / 指针的纯渲染编排 |
| `src/features/Schedule/components/tidal-flow/timelineLayout.js` | ✅ 已创建 | `packProjectedActionRows` 等布局纯函数 |
| `src/features/Schedule/components/breathing-timeline/BreathingTimeline.constants.js` | ✅ 已创建 | Token 化 |
| `src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js` | ✅ 已创建 | Rail / 自然标记 / Moment 节点 |
| `src/features/Schedule/components/breathing-timeline/timeMapping.js` | ✅ 已创建 | `dayTimeToY` / `dayYToTime` |
| `src/features/Schedule/components/breathing-timeline/NowPointerOverlay.js` | ✅ 已创建 | 意识指针渲染 |
| `src/features/Schedule/components/breathing-timeline/usePointerSystem.js` | ✅ 已创建 | 指针数学+手势 |

## 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **Token 唯一性** | 三列宽度/颜色/尺寸引用 AXIS Token，禁止硬编码魔数 |
| 🔴 P0 | **Rail 先于行动** | 禁止再用 spacer / 列表高度撑出时间轴 |
| 🔴 P0 | **日内映射唯一** | 指针、行动、自然标记、Moment 必须共用 `dayTimeToY` |
| 🔴 P0 | **文字层必须避让** | 定时行动文字必须经过碰撞排版，禁止与指针、时间标签或其他标题重叠 |
| 🟡 P1 | **三列宽度同步** | timeCol/axisCol/contentCol 修改须全文 grep 确认所有引用 |
| 🟡 P1 | **灵魂色圆点** | 禁止灰色或固定色（`isCurrent` 时除外，由指针接管） |
| 🟡 P1 | **间隙虚线居中** | 用 `alignItems: 'center'` 精确对齐 axisCol 中心 |
| 🟡 P1 | **日出日落·近似法** | 禁止引入 expo-location 或任何位置权限 |
| 🟡 P1 | **日出日落·左列对齐** | 时间放 timeCol（与行动时间同列），标签放 contentCol |
| 🟡 P1 | **不用 SVG** | FlexBox 行模型足够，不引入 react-native-svg |
