# 修改范围守护

## 🔴 修改前必须声明（最高优先级）

**参照文档**：`docs/APP_OVERVIEW.md`

每次修改代码前，必须明确：

1. **声明修改范围** — 本次改动涉及哪些功能模块？哪些文件？
2. **声明不动范围** — 哪些已有功能**绝对不能被影响**？
3. **交叉检查** — 涉及的文件是否被其他模块引用？（grep_search）
4. **shared 层特别警惕** — shared database、theme、context 改动影响全局
5. **视觉非回归** — 新增行为（动画、包裹层、样式覆盖）**不得改变**已有元素的尺寸、间距、布局

```
✅ 正确：
  "本次修改 DaseinView.js 的 selectedActions 过滤逻辑。
   不影响：ActionCalendarView、ActionWeekView、日视图拖动。"

❌ 错误：
  直接开始改代码，不声明范围。
```

## 🔴 视觉非回归铁律

> **开发新功能不能影响已有功能的外观。** 如果你包了一层 View 用于动画，必须确保原有的 padding / height / margin 不被重复叠加或覆盖。

```
❌ 反例：给 Pressable 外包一层 Animated.View + styles.pill，
   内层 Pressable 又写了 paddingHorizontal: 20 → 双重 padding，胶囊变宽
✅ 正确：外层承载样式（padding、圆角），内层仅 flex: 1 填充
```

**检查清单**：
- [ ] 新增包裹层后，目测元素宽/高是否与改动前一致？
- [ ] 原有 StyleSheet 样式是否被新 inline style 意外覆盖？
- [ ] `overflow: 'visible'` 是否影响了子元素的点击区域？

## shared 层修改规则

| 文件 | 修改前必须确认 |
|------|--------------|
| `src/shared/database/core.js` | 所有表的迁移是否向后兼容 |
| `src/shared/database/plans/index.js` | Schedule + Home 功能正常 |
| `src/shared/database/items.js` | Home + Museum 功能正常 |
| `src/shared/database/graph.js` | 图谱 + @引用 + 反向链接正常 |
| `src/shared/database/pomodoro.js` | 专注计时 + 时间河流 + EnergyArcDetail 正常 |
| `src/shared/theme/designTokens.js` | 所有页面 UI 不变形 |
| `src/shared/theme/constants.js` | 灵魂色系 + 全局主题正常 |
| `src/shared/components/ui/Bounceable.js` | 物理弹簧触控全局生效 |
| `src/shared/components/charts/TimeRiver.js` | 主页河流可视化正常 |
| `src/shared/components/charts/EnergyArc.js` | 目标详情页弧线正常 |

## 🔴 操作逻辑先行

**任何功能的开发/修改，必须先与用户讨论清楚操作逻辑，写入代码文件头部。**

### 强制执行流程

```
第 1 步：讨论 — 视觉拓扑图 + 交互流映射 + 状态映射
第 2 步：写入 — 确认的逻辑写入文件头部 JSDoc
第 3 步：确认 — 用户审阅 ⛔ 未确认不得开发
第 4 步：开发 — 严格按头部注释编写
```

### 视觉拓扑映射（Visual Topology）格式

```
【1. 视觉骨架 (UI Topology)】
┌──────────────────────┐
│ [取消A]       [保存B] │
├──────────────────────┤
│ 标题：[ input C ]     │
└──────────────────────┘

【2. 操作映射 (Interaction Map)】
- [按钮A]：点击 -> handleClose()
- [按钮B]：点击 -> handleSave()
```
