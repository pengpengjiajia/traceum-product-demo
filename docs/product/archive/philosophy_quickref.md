# 减熵 — 哲学设计速查表

> 从 [product_philosophy.md](./product_philosophy.md)（108KB）提取的关键规则、公式和映射表。
> 写代码前快速查阅。详细论述请回原文。
> 最后更新：2026-03-20

---

## 1. 空间拓扑（§2）

```
                  ↑ 图谱（星空）
  ← 仓库（照面）    ◉ 此在（行动）    想法（涌现） →
                  ↓ 设置（地基）
```

| 方向 | 哲学含义 | 设计暗示 |
|------|---------|---------| 
| ← 左 | 外部→你 | 实体管理 |
| → 右 | 你→外部 | 想法涌现 |
| ◉ 中 | 此刻交汇 | 行动中枢 |
| ↑ 上 | 崇高（意义） | 图谱 |
| ↓ 下 | 根基（可靠） | 设置 |

---

## 1.1 四维关联数据（§11 灵犀）

> 减熵最独特的数据资产不是“有很多功能”，而是同时拥有 **行为 × 情绪 × 想法 × 时间** 的关联数据。

| 维度 | 主要来源 | 回答的问题 |
|------|----------|------------|
| 行为 | 行动、打卡、专注记录 | 我实际做了什么 |
| 情绪 | mood、moment_meta | 我做这些事时感受如何 |
| 想法 | 想法、日记、@ 提及 | 什么意义或直觉浮现了 |
| 时间 | 开始/结束时间、创建时间、日志时间 | 它在生命的哪个时刻发生 |

这四维支撑“灵犀”：不是周报、不是建议、不是 AI 说教，而是让已有数据里真实存在的暗线浮现。

注意不要混淆：

- 四维关联数据 = 产品最独特的数据资产。
- 四层感知 = 此在空间如何陪一天从“被活过”到“被看见”。
- 四层目标模型 = 愿景 → 阶段 → 项目 → 行动的规划层级。

---

## 2. 灵魂色 opacity 映射（§4）

| 情绪 | emoji | mood 值 | opacity | 感受 |
|------|-------|---------|---------|------|
| 超棒 | 🔥 | 4 | 1.00 | 花开 |
| 顺畅 | 😊 | 3 | 0.75 | 晴天 |
| 一般 | 😐 | 2 | 0.50 | 花落 |
| 吃力 | 😣 | 1 | 0.25 | 霜降 |
| 无数据 | — | NULL | 0.35 | 沉默也是表达 |

**一条线两维度**：Y轴=投入量，颜色明暗=情绪。

---

## 3. 間 (Ma) 动态间距公式（§3）

```
margin = 2 + 8 · log₂(gapMinutes + 1)
cap = 32px
```

| 间隙 | 视觉间距 | 标注 |
|------|---------|------|
| 0min | 2px | 无 |
| 30min | ~18px | 无 |
| 60min+ | ~24px | 极淡时间标注 |
| 120min+ | 32px | 极淡时间标注 |

---

## 4. 四层感知（§3.4 此在空间）

| 层 | 名称 | 功能 | 触发 |
|----|------|------|------|
| ❶ | 投射层 | 行动列表 + 统计 | 打开页面即见 |
| ❷ | 连接层 | 行为与方向的关联 | 朝向视角 |
| ❸ | 邀请层 | 日记/沉思 | 情境提示 |
| ❹ | 黄昏层 | 终章 | 一天结束时浮现 |

---

## 5. 四层目标模型（§3.2）

```
愿景 (goal)      ← 你想成为什么
  └ 阶段 (stage)    ← 时间段落
      └ 项目 (project) ← 具体方向
          └ 行动 (action) ← 日常原子行为
```

**方向是 因→果**：想法（土壤）→ 行动 → 项目 → 愿景。

---

## 6. 实体状态流转（§2.4）

| 状态 | 含义 |
|------|------|
| 心愿单 | 欲望的投射 |
| 正在使用 | 此在——照面中 |
| 蒙尘 | 暂时的遗忘 |
| 告别 | 这段关系教会了什么？ |

---

## 7. 弧线设计原则（§4）

- **EMA 基线** = Hull 习惯强度曲线（负加速增长）
- **弹性区间** = 变构稳态（宽=弹性健康，窄=僵硬）
- **低谷不催促** = ACT 心理灵活性
- **弧线悖论**：成功 = 用户不再需要弧线

---

## 8. 情绪数据四重利用（§4）

| 功能 | 回答 |
|------|------|
| 活力地图 | 生命的哪些角落有光？ |
| 成长×快乐四象限 | 在「想做」还是「应该做」？ |
| 情绪惯性 | 多快从低谷恢复？ |
| 情绪锚 | 暴风雨中什么没动？ |

---

## 9. 零展示哲学（§3.4 ❶）

> 零是沉默，沉默不需要被数字化。

- 无打卡 → 不显示「0/6」
- 无专注 → 不显示「专注 0m」
- 无情绪数据 → 不显示情绪区块
- 条件渲染：有值才显示

---

## 10. 核心设计铁律（§9）

1. 零摩擦 > 强功能
2. 不评判（没有红绿灯）
3. 不催促（低谷时沉默）
4. 灵魂色呼吸情绪（不用外部色系）
5. 首屏是感受，不是信息
6. 弧线让自己变得不重要
7. 删掉元素后更好 → 删掉它
8. 沉默也是表达
9. 图谱驱动一切关联
10. 数据属于用户

---

## 11. 设计决策树

遇到设计取舍时，按以下路径判断：

### 是否需要弹窗确认？

```
操作有破坏性（删除、清空、不可逆）？
  → Yes → Alert 确认（带明确描述）
  → No  → 直接执行
         ↓
       操作增加了步骤？
         → Yes → 违反零摩擦 → 去掉弹窗
         → No  → 放行
```

### 是否显示某个 UI 元素？

```
删掉它之后页面更好？
  → Yes → 删掉（铁律 #7）
  → No  → 保留
         ↓
       数据为空时呢？
         → 零展示：不显示（§9）
         → 有数据时再渲染
```

### 新功能放哪里？

```
只在一个 Feature 内使用？
  → Yes → src/features/{Feature}/components/  或  hooks/
  → No  → 被 ≥2 个 Feature 引用？
           → Yes → src/shared/components/  或  hooks/
           → No  → 先放 Feature 内，等被复用时再提升
```

### 新增数据库表 vs 扩展现有表？

```
数据是现有实体的属性？
  → Yes → addColumnIfNotExists（扩展现有表）
  → No  → 数据有独立生命周期？
           → Yes → 新建表 + 外键关联
           → No  → 用 JSON 字段存储
```

---

## 12. 交互态度决策

### 用户低谷期怎么做？

```
弧线下降 / 长时间未打卡：
  ✅ 沉默——什么都不做
  ✅ 保持数据完整——空白本身就是弧线的一部分
  ❌ 发通知「你已经 X 天没打卡了」
  ❌ 显示催促性文案
  ❌ 红色/黄色警告色
```

### 如何展示统计数据？

```
展示时机：「看的时刻」（回顾/弧线页）
  ✅ 趋势线（EMA 平滑）
  ✅ 颜色 = 灵魂色 opacity（无外部色系）
  ✅ 相对感受（「比上月更深」）
  ❌ 绝对数字排行（「第 3 名」）
  ❌ 红/绿色评判（「完成率 40%」）
  ❌ 做的时刻弹出统计弹窗
```

---

## 13. 反模式清单 ❌

以下是**绝对不要做**的事情：

| 反模式 | 为什么 | 正确做法 |
|--------|--------|---------|
| 用红/绿色表示好/坏 | 交通灯 = 外部评判 | 灵魂色 opacity 呼吸 |
| 显示「完成率 X%」 | 暗示 100% 才是好的 | 零展示 / 只显示已做的 |
| 连续打卡天数 + streak | 断掉 = 惩罚感 | 弧线自然展示趋势 |
| 低谷期推送通知 | 催促 = 不尊重 | 沉默 |
| 给用户打分/评级 | 评判 = 反觉知 | 数据自说话 |
| 强制复盘弹窗 | 零摩擦原则 | 黄昏层自然浮现 |
| 排行榜/成就系统 | 外部驱动 | 内在觉知 |
| 注册时选「你想发展的能力」 | 预设 ≠ 发现 | 从行动中自然生长 |
| 「好久不见」欢迎语 | 暗示缺席是错误 | 安静地在那里 |
| 用 placeholder 图标代替真实空状态 | 空白被否定 | 有诗意的空状态文案 |

---

## 14. 命名词典（产品概念 → 代码符号）

### 核心概念

| 产品概念 | 代码变量/函数 | 数据库字段/表 | 组件 |
|---------|-------------|-------------|------|
| 灵魂色 | `soulColor`, `getSoulAttribute()` | `plans.color_type`, `plans.custom_color` | `ColorLabelPicker` |
| 打卡 | `onCancelCheckIn()`, `isCheckedToday` | `habit_logs` (plan_id + date) | `TidalEnergyRow` |
| 情绪 | `mood`, `_lastMood` | `habit_logs.mood` (1-4) | 情绪 emoji 选择器 |
| 种植 | `plantThought()` (概念) | `links` (thought → plan) | BioDetail 种植按钮 |
| 堆 | `pile` | `thoughts` (type='pile') | `ThoughtPile` |
| 想法分类胶囊 | `activeDrawerTab`, `selectionPath` | `categories` (`domain='thought'`) | `DraggablePillRow` |
| 此刻 | `moment` | `thoughts` (type='moment') + `moment_meta` | `MomentBubble` |
| 愿景 | `goal`, `vision` | `plans` (type='goal') | `VisionDetailModal` |
| 阶段 | `stage` | `stages` | — |
| 项目 | `project` | `plans` (type='project') | — |
| 行动 | `action`, `habit` | `plans` (type='habit') | `TidalEnergyRow` |
| 周日期条 | `WeekDateStrip` | `selectedDate` | `WeekDateStrip.js` |
| 专注趋势 | `focusReview` | `focus_sessions` + 关系表 | `FocusTrendChart.js` |
| 意识指针 | `NowPointer` | — (纯 UI) | `TidalFlowSection` 内 |
| 图谱 | `Graph` | `nodes` + `links` | `GraphOverlay` |
| 关联/建链 | `createLink()` | `links` 表 (多态) | — |
| @提及 | `mention`, `MentionPicker` | `links` (source→target) | `useMentionPicker` |
| 根 | `root` | `plans.root_text`, `root_thought_id`, `root_item_id` | ActionDetail 根部分 |

### 状态值映射

| 产品状态 | 数据库值 | 适用表 |
|---------|---------|-------|
| 心愿单 / 正在使用 / 蒙尘 / 告别 | `status` (TEXT) | `items` |
| seed / growing / blooming / withered | `status` (TEXT) | `thoughts` |
| todo / in_progress / done | `status` (TEXT) | `plans` |
| future / active / completed | `status` (TEXT) | `stages` |
| haze / crystal / star | `phase` (TEXT) | `plans` (goal) |
| daily / weekly / interval | `frequency_type` (TEXT) | `plans` (habit) |
| pure / muddy | `color_type` (TEXT) | `plans` |

---

## 15. 跨文档索引

| 需要查什么 | 去哪里 |
|-----------|-------|
| 这个功能怎么操作 | [active_feature_map.md](../active_feature_map.md) |
| 为什么这样设计 | [product_philosophy.md](./product_philosophy.md) |
| 表结构/字段/ER 图 | [database_contract.md](../contracts/database_contract.md) |
| 代码在哪里/怎么组织 | [ARCHITECTURE.md](../../ARCHITECTURE.md) |
| 写 UI 的视觉规范 | [sys-ui-design](../../.agents/skills/sys-ui-design/SKILL.md) |
| 手势/拖拽约束 | [sys-gesture-principles](../../.agents/skills/sys-gesture-principles/SKILL.md) |
| 修改代码前铁律 | [sys-dev-principles](../../.agents/skills/sys-dev-principles/SKILL.md) |
