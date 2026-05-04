# 修改范围守护

## 🔴 修改前必须声明（最高优先级）

**参照文档**：`docs/README.md`、`docs/repo_truth_map.md`

每次修改代码前，必须先完成 **Scope Confirmation Gate**，并等待用户明确确认。没有确认，禁止修改业务代码。

固定声明格式：

1. **本次只改** — 具体页面 / 文件 / 函数 / 样式块。
2. **明确不动** — 用户未点名的页面、共享组件、样式 token、导航链路、保存链路、数据结构。
3. **为什么够用** — 为什么这些改动足以完成用户要求，不需要扩散到其他区域。
4. **验证方式** — 本轮只跑哪些审计、构建或真机项。

执行中如果发现必须触碰“不动范围”，必须立刻停止并重新向用户确认；禁止先改完再解释。

每次修改代码前，还必须明确：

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
  说“顺手把相关的也优化一下”。
  执行中发现 shared token 要改，但没有停下重新确认。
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
| `src/shared/database/pomodoro.js` | 专注计时 + 回望行动趋势正常 |
| `src/shared/theme/designTokens.js` | 所有页面 UI 不变形 |
| `src/shared/theme/constants.js` | 灵魂色系 + 全局主题正常 |
| `src/shared/components/ui/Bounceable.js` | 物理弹簧触控全局生效 |
| `src/features/Profile/components/FocusTrendChart.js` | 回望行动趋势正常 |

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
