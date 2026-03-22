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

## 视觉骨架 (UI Topology)

```text
【日视图 (ActionCalendarView)】
┌────────────────────────────────────────────┐
│ [M  T  W  T  F  S  S] (WeekStrip)        │
├──────┬─────────────────────────────────────┤
│ 8:00 │ ████ 行动A ████ (可拖拽)           │
│ 9:00 │ ────── 红色虚线(当前时间) ──────    │
│10:00 │ ██ 行动B ██  ██ 行动C ██ (重叠偏移) │
└──────┴─────────────────────────────────────┘

【周视图】7列并排, 高度=时长, 颜色=灵魂色
【月视图】热力色块, 深=完成多, 点击切换到日视图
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

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **灵魂色着色** | 行动块背景 = `getSoulAttribute(colorType).color + 透明度`，不硬编码 | ← 多次用错纯色 |
| 🟡 P1 | **拖拽对齐** | 15 分钟粒度 `Math.round(rawMin / 15) * 15`，不允许自由像素定位 | ← 用户体验：精准对齐 |
| 🟡 P1 | **当前时间线** | 红色虚线 + 1 分钟 interval 实时更新位置 | ← 缺少时间指示 |
| 🟡 P1 | **周视图同步** | 选中某天时，DaseinView 也要切换到对应日期 | ← 日期状态不同步 |
| 🟡 P1 | **重叠处理** | 同时段行动不遮挡，使用列偏移算法 | ← 行动块互相遮挡 |

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/ActionCalendarView.js` | 日视图（~710 行） |
| `Schedule/components/ActionWeekView.js` | 周视图（~600 行） |
| `Schedule/components/ActionMonthView.js` | 月视图 |
| `Schedule/components/ActionCalendarOverlay.js` | 浮层日历 |
| `Schedule/components/WeekStrip.js` | 周导航条 |
| `Schedule/components/ActionCalendarView.styles.js` | 样式表 |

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
