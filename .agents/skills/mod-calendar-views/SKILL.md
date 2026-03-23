---
name: mod-calendar-views
description: 涉及日历视图（日视图/周视图/月视图）修改时必须参照
---

# 日历视图 (Calendar Views)

> **定位**：行动的时间维度展示 — 日/周/月三种粒度切换，拖拽排程。
>
> **哲学锚点**：`product_philosophy.md` §3.4 此在时间性 — 「行动是时间的质地，时间是从行动中**涌现的**」

## 模块职责

- ✅ 日视图 (ActionCalendarView) — 24 小时时间轴 + 拖拽排程
- ✅ 周视图 (ActionWeekView) — 7 列并排 + 横向对比
- ✅ 月视图 (ActionMonthView) — 热力图/点阵概览
- ✅ 日历浮层 (ActionCalendarOverlay) — 弹出式日历选择
- ✅ WeekStrip — 顶部周导航条

## 组件树 (Component Tree)

### 日视图 (ActionCalendarView)

```
常量:
  DEFAULT_HOUR_HEIGHT = 60px    MIN = 20    MAX = 120
  TIME_LABEL_WIDTH = 60px
  SNAP_GRID = 15min
  LONG_PRESS_DRAG = 400ms      LONG_PRESS_CREATE = 600ms

<View style={container}>                                    ← 根容器
  <View {...daySwipePan.panHandlers}>                        ← 左右滑动切换天（dx>60px 触发）
    <ScrollView vertical, scrollEnabled={!dragging}>         ← 竖向滚动，拖拽时锁定
      <GestureDetector gesture={Simultaneous(LongPress, Pinch)}>  ← 空白长按创建 + 双指缩放
        <View h={24 * hourHeight}>                          ← 24h 画布（默认 1440px）

          <View w={TIME_LABEL_WIDTH}>                       ← 左侧时间刻度列
            {0..23}.map → <Text>HH:00</Text>                   每格 h={hourHeight}
          </View>

          <View flex=1, position=relative>                  ← 右侧事件区域
            === 背景层 ===
            {0..23}.map → <View borderBottom />                整点线（实线）
            {0..23}.map → <View borderBottom dashed />         半点线（虚线）

            === 当前时间线 ===
            <CurrentTimeLine                                ← 仅 isToday 渲染
              position=absolute
              top = (nowHour*60 + nowMin) / 60 * hourHeight ← 像素定位公式
              子元素: 时间标签(红底白字) + 红色圆点 + 红色横线(flex:1)
              interval=60000ms 自动更新
            />

            === 行动块（贪心列算法处理重叠） ===
            {scheduledActions}.map → <EventBlock
              position = absolute
              top = (startMin / 60) * hourHeight
              height = max((duration / 60) * hourHeight, 44px)  ← 最小 44px
              left = {colIndex * (100/colTotal)}%               ← 重叠时按列分配宽度
              width = {100/colTotal}%
              bg = soulColor + '18'(10% opacity)
              borderLeftWidth = 3, borderLeftColor = soulColor
              手势: PanResponder → 400ms长按→拖拽(15min snap) / 快速抬起→tap→打开详情
            />

            === Apple 日历叠加层（只读虚线框） ===
            {appleEvents}.map → <View
              position=absolute, pointerEvents="none"
              borderStyle=dashed, opacity 极低
            />

            === 拖拽投影 + 创建动画块（条件渲染） ===
            {draggingEvent && <DragOverlay zIndex=200 />}
            {creatingBlock && <CreatingBlockCard spring动画 zIndex=150 />}
          </View>

        </View>
      </GestureDetector>
    </ScrollView>
  </View>
</View>
```

### 周视图 (ActionWeekView) — 架构同日视图

```
<ScrollView horizontal={false}>
  <View flexDirection=row>                                 ← 7列并排
    <View w={TIME_LABEL_WIDTH}>                            ← 左侧时间刻度（同日视图共享）
    {0..6}.map → <View flex=1>                             ← 每天一列
      {dayActions}.map → <EventBlock
        top/height 同日视图公式
        bg = soulColor + opacity
        width = 100%（列内不做重叠分列）
      />
    </View>
  </View>
</ScrollView>

手势: 左右滑动切换周（整页翻页）
```

### 月视图 (ActionMonthView)

```
<ScrollView>
  <View flexDirection=row, flexWrap=wrap>                  ← 7×N 网格
    {daysInMonth}.map → <Pressable w={screenW/7}>          ← 每格 = 屏幕宽/7
      <Text>{dayNum}</Text>                                ← 日期数字
      {hasActions && <View                                 ← 热力色块
        bg = dominantSoulColor
        opacity = actionCount 映射 (0.2~0.8)
      />}
    </Pressable>
  </View>
</ScrollView>

点击某天 → 切换到日视图 + 选中该天
```

## 操作映射 (Interaction Map)

### 日视图
- **[点击行动块]**：打开 ActionDetailModal
- **[长按→拖拽]**：15分钟粒度 snap + Haptics 反馈 → `updatePlanSchedule()`
- **[点击空白]**：在该时间点创建新行动
- **[红色虚线]**：当前时间指示器, 1min interval 实时更新

### 周视图
- **[左右滑动]**：切换周
- **[点击某天列]**：DaseinView 切日期 `onDaySelect(dateStr)`

### 月视图
- **[左右滑动]**：切换月
- **[点击日格子]**：切换到日视图 + 选中该天

### WeekStrip
- **[点击某天]**：选中, DaseinView 切换日期
- **[红点/高亮]**：已过天有打卡标记; 今天特殊背景色

### 日历浮层
- **[点击某天]**：`onDateSelect(dateStr)` → 关闭浮层

## 坐标系统（日视图核心）

```
hourHeight = 60px
行动块定位：
  top = (startHour * 60 + startMin) / 60 * hourHeight
  height = durationMin / 60 * hourHeight
  重叠检测 → 同时段行动横向偏移
拖拽对齐：
  snapMin = Math.round(rawMin / 15) * 15  // 15 分钟粒度
```

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/ActionCalendarView.js` | 日视图（~710 行） |
| `Schedule/components/ActionWeekView.js` | 周视图（~600 行） |
| `Schedule/components/ActionMonthView.js` | 月视图 |
| `Schedule/components/ActionCalendarOverlay.js` | 浮层日历 |
| `Schedule/components/WeekStrip.js` | 周导航条 |
| `Schedule/components/ActionCalendarView.styles.js` | 样式表 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **灵魂色着色** | 行动块背景 = `getSoulAttribute(colorType).color + 透明度`，不硬编码 | ← 多次用错纯色 |
| 🟡 P1 | **拖拽对齐** | 15 分钟粒度 `Math.round(rawMin / 15) * 15`，不允许自由像素定位 | ← 用户体验：精准对齐 |
| 🟡 P1 | **当前时间线** | 红色虚线 + 1 分钟 interval 实时更新位置 | ← 缺少时间指示 |
| 🟡 P1 | **周视图同步** | 选中某天时，DaseinView 也要切换到对应日期 | ← 日期状态不同步 |
| 🟡 P1 | **重叠处理** | 同时段行动不遮挡，使用列偏移算法 | ← 行动块互相遮挡 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 视图路由切换逻辑 | `mod-schedule-homepage` |
| 行动详情弹窗 | `mod-action-detail` |
| 涉及拖拽手势 | `sys-gesture-principles` |
| 涉及 UI 样式 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 行动块颜色用了 `getSoulAttribute` 而非硬编码？
- [ ] 🟡 拖拽 snap 到 15 分钟粒度？
- [ ] 🟡 同时段行动互不遮挡？
- [ ] 🟡 选中某天后 DaseinView 日期同步？
