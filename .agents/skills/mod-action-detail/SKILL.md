---
name: mod-action-detail
description: 涉及行动详情弹窗或行动编辑功能修改时必须参照
---

# 行动详情 (ActionDetailModal)

> **定位**：单个行动的全属性编辑面板 — 频率、时间、灵魂色、关联实体、打卡日历。
>
> **哲学锚点**：`product_philosophy.md` §3.3 根 — 「根是被**发现的**，不是被填写的」

## 模块职责

- ✅ 行动标题编辑（inline + blur 保存）
- ✅ 频率设定（每日/每周N次/每月N次/自定义天数）
- ✅ 量化单位（次/分钟/自定义）
- ✅ 定时时间段设定（开始-结束时间 WheelPicker）
- ✅ 灵魂色选择 (ColorLabelPicker)
- ✅ 关联实体管理（habit_items 表连接 Museum 实体）
- ✅ 创建模式 vs 编辑模式

## 视觉骨架 (UI Topology)

```text
┌────────────────────────────────────────────────────────┐
│  ∨ (下拉关闭)   [✦ 默认·行动 ∨]            [⋯ / 保存]  │
├────────────────────────────────────────────────────────┤
│                                                        │
│              【 哑铃塑型 】 (居中加粗大标题)                │
│                  P hi  >   (项目子标题)                  │
│   🎯 拥有健康的身体 → 📁 hi → 哑铃塑型  (面包屑路径)       │
│                                                        │
│ ┌── 属性列表 (竖向逐行) ──────────────────────────────┐ │
│ │ 📅 日期      2026-03-17 - 2026-04-30  >            │ │
│ │ ⏱  时间      18:00 - 19:00            >            │ │
│ │ 🔄 频率      每 2 天                  ∨            │ │
│ │ 📍 地点      未设置                    >            │ │
│ │─────────────────────────────────────────────────── │ │
│ │ 😊 单位      无 (仅打卡)              >            │ │
│ │ 🏁 次数                         23 次  (绿)        │ │
│ │ ⏱  累计投入                      1h    (绿)        │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ 🔗 关联实体                                      [⊕]  │
│ ┌────────────────────────────────────────────────────┐ │
│ │ 暂无关联实体  /  实体卡片列表                         │ │
│ └────────────────────────────────────────────────────┘ │
│                                                        │
│ (滚动可见更多: 打卡日历 / 统计面板 / 删除按钮)               │
└────────────────────────────────────────────────────────┘
```

## 操作映射 (Interaction Map)

### 顶部区域
- **[∨ 下拉关闭]**：向下拖拽关闭 Modal（pageSheet 手势）
- **[✦ 默认·行动 ∨]**：分类选择器，点击切换行动类型/灵魂色，触发 `onUpdate()`
- **[⋯ 更多]**：编辑模式显示，弹出 ActionSheet 执行完结/归档/删除/同步 Apple 日历
- **[保存]**：`isCreateMode=true` 时替代 ⋯ 按钮，校验表单，调用 `onSave()` 写入数据库并关闭

### 标题与面包屑
- **[标题文字]**：点击进入 inline 编辑，`blur/submit` 时自动保存 `handleSaveTitle()`
- **[项目子标题 P xxx >]**：点击切换关联项目
- **[面包屑路径]**：显示完整层级 `🎯目标 → 📁项目 → 行动`，点击任一节点打开 `ContextPicker` 重新归属，触发 `updatePlanParent()`

### 属性列表（竖向逐行）
- **[📅 日期]**：点击展开日期范围选择器，设定行动的有效期
- **[⏱ 时间]**：点击展开 WheelPicker 选择开始/结束时间 → `handleSaveTime()`；设为空则是非定时行动
- **[🔄 频率]**：点击展开频率选择 daily/weekly/monthly/custom → `updatePlanFrequency()`
- **[📍 地点]**：点击设置行动地点
- **[😊 单位]**：点击选择量化单位（次/分钟/自定义）→ `updatePlanUnit()`
- **[🏁 次数 / ⏱ 累计投入]**：只读统计，绿色高亮显示，有值才显示（沉默哲学）

### 关联实体区
- **[⊕ 按钮]**：打开 `ContextPicker(mode='item')` 选择 Museum 实体，创建 `habit_items` 连接
- **[实体卡片]**：点击跳转到对应实体详情

### 滚动可见区（打卡/统计/危险区）
- **[打卡日历 M/T/W...]**：打卡记录日历视图，点击某天查看/修改
- **[打卡按钮]**：非量化直接 `executeCheckIn()`；量化则打开输入弹窗
- **[🗑️ 删除该行动]**：仅编辑模式，触发 `onDelete(id)` 并处理级联删除

## 数据流

```
输入：
  habit → 行动对象（含 frequency_type, target_days, unit 等）
  parentPlan → 父项目/目标
  habitLogs → Map<id, Set<date>> 打卡记录
  linkedItems → 关联的 Museum 实体列表

输出回调：
  onCheckIn(id, date, value, unit) → 打卡
  onUpdate(id, title, content, ...) → 更新行动属性
  onDelete(id) → 删除
```

## 约束

1. **pageSheet Modal** — `presentationStyle="pageSheet"`，圆角顶部
2. **一卡到底** — 所有章节在同一张白卡内，用 `divider` 分割
3. **频率-单位联动** — 修改频率时自动同步 `updatePlanFrequency` + `updatePlanUnit`
4. **灵魂色一致性** — header 胶囊和左色条使用同一 `getSoulAttribute(colorType)`
5. **创建模式** — `isCreateMode=true` 时 header 显示「保存」按钮替代「⋯」

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/ActionDetailModal.js` | 弹窗主体（~760 行） |
| `Schedule/components/ActionDetailModal.styles.js` | 样式表 |
| `Schedule/hooks/useActionDetail.js` | 状态逻辑 hook（所有 handler 抽取在此） |
| `shared/components/shared/ColorLabelPicker.js` | 灵魂色选择器 |
| `shared/components/shared/ContextPicker.js` | 上下文选择器（项目/实体） |
