---
name: mod-tidal-flow
description: 涉及潮汐流行动列表、意识指针、或当下页面行动渲染时必须参照
---

# 潮汐流 (TidalFlow)

> **定位**：当下页的核心行动渲染区块 — 不只是「你今天做了什么」，还回答「你今天在成为谁」。
>
> **哲学锚点**：`product_philosophy.md` §3.4 四层感知 — 「陪你走完从**被活过去**到**被看见了**的那段路」
>
> 📖 详细设计哲学与技术约束见 `TidalFlowSection.js` 文件头部 docblock。

## 当下页面结构

当下页面分为两个主要区块：

```text
┌─────────────────────────────────────┐
│ Header: [当下 ▾]    [⏳] [📖] [+] [⚙️] │
├─────────────────────────────────────┤
│                                     │
│   ┌─ Layer 1: 行动卡片（底层）──┐    │
│   │                             │    │
│   │  17:50  │█│ 外环跑步        │    │
│   │   50m   │ │ 🎯 拥有健康身体  │    │
│   │         │ │                 │    │
│── ○─────────────────── 11:11 ──→│ ← Layer 2: 时间指针（覆盖层）
│   │                             │    │
│   │  19:00  │█│ 哑铃塑型        │    │
│   │   1h    │ │ 🎯 拥有健康身体  │    │
│   │                             │    │
│   └─────────────────────────────┘    │
│                                     │
│ [黄昏终章：今天，什么留下了？]          │
├─────────────────────────────────────┤
│ 最近沉思 — 白板缩略图                  │
└─────────────────────────────────────┘
```

### Layer 1 — 行动卡片（底层）

行动按开始时间排列。每个行动卡片：

```text
┌──────────────────────────────────────┐
│ 17:50  │█│ 外环跑步                   │
│  50m   │ │ 🎯 拥有健康的身体           │
└──────────────────────────────────────┘
  时间    色条   行动名 + 所属项目
```

- **左侧**：开始时间（`start_time`）+ 持续时间（`duration`）
- **灵魂色竖条**：对应项目的灵魂色（`getSoulAttribute(color_type).color`），不硬编码
- **右侧**：行动名称 + 对应项目标签

### Layer 2 — 横向时间指针（覆盖层 — 所有日期）

全宽横线，`position: absolute`，**必须在 `position: relative` 的行动容器内部**。
**指针在所有日期都存在**，不只是今天。

```text
○─────────────────────────── 11:11 →
圆点     金色横线                时间药丸
```

- **左端**：聚光灯圆点（小圆点 + spotlight glow，无外环）
- **中间**：金色横线（`flex: 1`，填满剩余宽度）
- **右端**：时间药丸（当前时间 + 日记预览 + chevron）

#### 指针流速规则（核心）

指针从顶部（0:00）到底部（24:00）表示一天的时间流动：
- **经过行动时**：时间**正常流动** — 行动卡片高度与其持续时间成正比
- **行动间隙**：时间**飞快流动** — 间隙压缩到极小的间距（Ma 公式）
- **行动前/后**：平滑延伸到 ±`POINTER_PADDING`(24px) 的虚拟区域

#### 今天 vs 其他天

| | 今天 | 其他天 |
|------|------|--------|
| 指针位置 | 跟随当前时间（`timeToY(nowMins)`） | 固定在第一个行动顶部 |
| 拖拽触觉 | ✅ 边界穿越震动 | ✅ 边界穿越震动 |
| 松手行为 | 弹回 + MomentBubble | 弹回（不弹出记录） |
| 点击行为 | 打开日记 | 无操作 |
| 显示时间 | `nowStr` | 第一个行动开始时间 |

#### 指针定位架构（⚠️ 铁律）

```text
<View style={{ position: 'relative', overflow: 'visible' }}>   ← 行动容器（必须 relative）
    {timedElements}                                             ← 行动卡片列表
    <Animated.View style={{ position: 'absolute', top: pointerY }}>  ← 指针（absolute 子级）
        ○──────────────── 11:11 →
    </Animated.View>
</View>
```

> ⛔ **禁止**：指针不能是行动容器的兄弟节点 — `top: pointerY` 必须相对于行动容器计算！
> ⛔ **禁止**：不能有「独立日记指针」和「浮动指针」同时存在 — 只用一个浮动指针！

#### 色条对齐（⚠️ 铁律）

```
BAR_INSET = 18  // actionRow.paddingVertical(14) + bar.marginVertical(4)
```

`onLayout` 报告的是整个 `actionRow` 的布局，但时间映射必须基于**色条**的视觉范围：
- 色条顶部 = `layout.y + BAR_INSET` = 开始时间
- 色条底部 = `layout.y + layout.height - BAR_INSET` = 结束时间

> ⛔ 修改 `actionRow.paddingVertical` 或 `bar.marginVertical` 后必须同步更新 `BAR_INSET`！

#### 自动定位 vs 拖拽边界

| | 自动定位 (`timeToY`) | 拖拽边界 (`getPointerBounds`) |
|---|---|---|
| 行动前 | 钳位到色条顶部（不延伸） | 延伸 -POINTER_PADDING |
| 行动后 | 钳位到色条底部（不延伸） | 延伸 +POINTER_PADDING |
| 意义 | 指针不会溢出到白板区 | 拖拽时有柔和的缓冲感 |

#### 实现函数

| 函数 | 入 → 出 | 用途 |
|------|---------|------|
| `timeToY(mins)` | 分钟 → Y(px) | 行动内线性插值；间隙 Ma 压缩；行动前/后延伸到 padding |
| `yToTimeMins(y)` | Y(px) → 分钟 | 拖拽时精确逆映射，含 padding 区 0:00~23:59 外推 |
| `getPointerBounds()` | → {minY, maxY} | 拖拽边界含 ±POINTER_PADDING(24px)，防卡边 |
| `findZoneForMins(mins)` | 分钟 → zoneId | 边界穿越触觉反馈判定 |

#### 边界与边缘案例

| 场景 | 行为 |
|------|------|
| 当前时间 < 第一个行动开始 | 指针钳位在色条顶部，不延伸 |
| 当前时间 > 最后行动结束 | 指针钳位在色条底部，不溢出到白板区 |
| 行动间隙 0 分钟 | Ma spacing = 2px，指针快速穿越 |
| 行动间隙 120+ 分钟 | Ma spacing cap 32px + 标注，指针仍快速穿越 |
| 拖拽超出 padding | 钳位到 bounds.minY / bounds.maxY |
| 拖拽时间显示 | `yToTimeMins` 实时逆映射，rAF 节流 |
| 非今天指针 | 固定在第一个行动顶部，可拖拽探索时间线 |

## 操作映射 (Interaction Map)

### Header 与全局工具
- **[标题「当下」]**：点击切换到「朝向」视角（按愿景分组），`toggle viewMode`
- **[⏳ 专注]**：点击打开专注计时器
- **[📖 日记]**：点击打开沉思日记面板（BottomSheet + DiarySheetContent）
- **[+]**：快速添加新行动
- **[⚙️ 设置]**：点击触发堆选择器（Pile Picker）更换灵感堆

### 定时行动卡片 (TidalEnergyRow)
- **[点击卡片任意处]**：打开 ActionDetailModal 编辑行动详情
- **[左滑卡片]**：暴露快捷打卡/取消按钮
- **[点击能量条空白处]**：打开打卡完成度选择器（`DurationPickerModal`）

### 意识指针 (NowPointerOverlay)
- **[上下拖拽指针]**：指针跟手移动，时间实时更新 (`PanResponder`)，所有日期都可拖
- **[拖过行动边界]**：轻触觉反馈 `selectionAsync`（所有日期）
- **[松手 (拖拽后)]**：`Animated.spring` 弹回；今天弹出 `MomentBubble`，其他天仅弹回
- **[直接点击 (未拖拽)]**：今天打开日记 `onDiaryPress()`，其他天无操作
- **[渲染条件]**：`pointerY !== null`（所有日期，只要有定时行动）

### 终章反馈区
- **[黄昏终章文字]**：当且仅当 `isDusk=true`。点击打开日记。

## 間 (Ma) — 动态间距公式

```
spacing = 2 + 8 · log₂(gap + 1)    // 对数感知，cap 32px
0min → 2px | 30min → ~18px | 60min → ~24px | 120min+ → 32px
```

这也是「间隙飞快流动」的实现：行动间隙在视觉上被压缩，
一个 2 小时的空闲只占 32px，而一个 1 小时的行动可能占 60px+。

## 约束

1. **PanResponder Ref-Sync 铁律** — 所有 PanResponder 回调中读取的 props/state 必须通过 ref 同步
2. **行动卡片着色** — 使用 `getSoulAttribute(color_type).color`，不硬编码
3. **能量条** — 行动卡片的背景填充宽度 = 当前记录分钟 / 目标分钟
4. **指针 Y→时间映射** — `yToTimeMins()` 是纯函数，PanResponder 内安全调用
5. **指针方向** — 圆点在左，横线居中，时间药丸在右
6. **指针父容器** — 指针 `position: absolute` 必须在行动容器 `position: relative` **内部**
7. **POINTER_PADDING = 24px** — 指针可在行动区域外延伸 24px，防止卡在行动边缘
8. **单一指针** — 只有一个浮动指针，禁止同时渲染多个指针实例

## 已知优化方向

1. **布局测量批量化** — 当前每个 `TidalEnergyRow.onLayout` 单独触发 `setLayoutVersion`，大量行动时会导致多次 re-render。可改为 `requestAnimationFrame` 批量收集后一次性更新
2. **指针动画化** — 当前指针位置靠 `useMemo` + `pointerY` 离散更新（每分钟跳一次）。可用 `Animated.timing` 让指针在两次 `nowStr` 更新间平滑滑动，实现真正的"流动"感
3. **拖拽 rAF 合并** — 当前 `onPanResponderMove` 中 `setDragTimeStr` 用 rAF 节流，但 `pointerDragY.setValue` 仍然同步。已足够流畅但可进一步优化

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改当下页整体编排 / 弹窗逻辑 | `mod-schedule-homepage` |
| 修改 TimeRiver 组件 | `mod-time-river` |
| 涉及拖拽手势（指针） | `sys-gesture-principles` |

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/TidalFlowSection.js` | 主体（含 timeToY/yToTimeMins/指针系统） |
| `Schedule/components/TidalEnergyRow.js` | 单个行动卡片行 |
| `Schedule/components/MomentBubble.js` | 指针松手后的气泡 |
| `Schedule/components/DaseinView.js` | 父容器，传入行动数据 |
| `Schedule/components/DaseinView.styles.js` | 所有样式定义 |
| `Schedule/components/DawnHeader.js` | 晨曦区域 |
| `Schedule/components/LinkedThoughtsSection.js` | 关联想法 + 白板缩略图 |
| `Schedule/components/DiarySheetContent.js` | 日记底部弹出内容 |
