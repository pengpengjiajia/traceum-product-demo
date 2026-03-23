---
name: sys-naming-and-data
description: 减熵 App 命名词典 + 数据模型速查 — 写数据相关代码时必须自动对齐
depends: []
---

# 命名词典 + 数据模型

> 适用场景：**涉及数据库操作、新增字段/表、变量命名**。AI 必须自动加载此 Skill。
> 完整表结构见 `src/shared/database/core.js`。

## 核心概念 → 代码映射

| 产品概念 | 代码变量 | 数据库字段/表 | 组件 |
|---------|---------|-------------|------|
| 灵魂色 | `soulColor`, `getSoulAttribute()` | `plans.color_type` | `ColorLabelPicker` |
| 打卡 | `onCancelCheckIn()`, `isCheckedToday` | `habit_logs` | `TidalEnergyRow` |
| 情绪 | `mood`, `_lastMood` | `habit_logs.mood` (1-4) | 情绪 emoji |
| 种植 | `plantThought()` | `links` (thought→plan) | BioDetail |
| 堆 | `pile` | `thoughts` (type='pile') | `ThoughtPile` |
| 册 | `booklet` | `thoughts` (type='booklet') | `BookletItem` |
| 此刻 | `moment` | `thoughts` (type='moment') + `moment_meta` | `MomentBubble` |
| 愿景 | `goal`, `vision` | `plans` (type='goal') | `VisionDetailModal` |
| 阶段 | `stage` | `stages` | — |
| 项目 | `project` | `plans` (type='project') | — |
| 行动 | `action`, `habit` | `plans` (type='habit') | `TidalEnergyRow` |
| 时间河流 | `TimeRiver` | `streamDailyData` | `TimeRiver.js` |
| 能量弧线 | `EnergyArc` | `streamDailyData` → EMA | `EnergyArc.js` |
| 意识指针 | `NowPointer` | — (纯 UI) | `TidalFlowSection` |
| 图谱 | `Graph` | `nodes` + `links` | `GraphOverlay` |
| @提及 | `mention` | `links` (source→target) | `useMentionPicker` |

## 状态值枚举

| 产品状态 | 数据库值 | 适用表 |
|---------|---------|-------|
| 心愿单 / 正在使用 / 蒙尘 / 告别 | `status` | `items` |
| seed / growing / blooming / withered | `status` | `thoughts` |
| todo / in_progress / done | `status` | `plans` |
| future / active / completed | `status` | `stages` |
| haze / crystal / star | `phase` | `plans` (goal) |
| daily / weekly / interval / none | `frequency_type` | `plans` (habit) |

## 灵魂色 opacity 映射（情绪 × 颜色）

| 情绪 | mood 值 | opacity |
|------|---------|---------|
| 🔥 超棒 | 4 | 1.00 |
| 😊 顺畅 | 3 | 0.75 |
| 😐 一般 | 2 | 0.50 |
| 😣 吃力 | 1 | 0.25 |
| 无数据 | NULL | 0.35 |

## 核心表速查

| 表 | 用途 | 关键字段 |
|----|------|---------|
| `plans` | 目标/阶段/项目/行动 | type, parent_id, color_type, frequency_type |
| `items` | 物品/实体 | category, status, template |
| `thoughts` | 想法/堆/册/日记/此刻 | type, pile_id, content |
| `links` | 多态关联（@提及/种植等） | source_type, source_id, target_type, target_id |
| `stages` | 目标阶段 | goal_id, status |
| `habit_logs` | 打卡记录 | plan_id, date, mood |
| `focus_sessions` | 专注计时 | plan_id, duration, date |
| `thought_logs` | 想法操作日志 | thought_id, action |
| `item_logs` | 物品使用日志 | item_id, action |

## 新增表 vs 扩展表决策

```
数据是现有实体的属性？
  → Yes → addColumnIfNotExists（core.js runMigrations）
  → No  → 数据有独立生命周期？
           → Yes → 新建表 + 外键 + backup + deletePlan 级联
           → No  → JSON 字段（plans.content 或 items.properties）
```

## 🔴 表间级联依赖（删除时必须清理）

```
plans ──┬── habit_logs
        ├── focus_sessions
        ├── habit_items
        ├── goal_milestones
        └── links

thoughts ──┬── thought_logs
            ├── moment_meta
            └── links

items ──┬── item_logs
        └── links
```

> 新增子表时，**必须同步更新**对应的 `deleteXxx` 函数。

## ⛔ 禁止

- ❌ 自创变量名（查上表对齐已有命名）
- ❌ 猜表结构（查 `core.js` 或 `data_model.md`）
- ❌ 新增表不加 backup 和 delete 级联
- ❌ `frequency_type` 使用不在枚举中的值
- ❌ 同一概念用多个不同字符串（如 `none` 和 `one_time` — 统一用 `none`）

## 核查清单

- [ ] 🔴 变量名对齐核心概念表？
- [ ] 🔴 新增表有 backup + delete 级联？
- [ ] 🟡 `frequency_type` 值在枚举内？
- [ ] 🟡 没有自创变量名？
