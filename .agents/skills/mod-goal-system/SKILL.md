---
name: mod-goal-system
description: 涉及目标/阶段/项目层级或规划全景修改时必须参照
---

# 目标层级系统 (Goal System)

> **定位**：Vision → Stage → Project → Action 四级层级 — 回答「我正在朝哪里走」。
>
> **哲学锚点**：`product_philosophy.md` §3.2 种植 — 「四层目标模型不是自上而下的规划，是从想法（土壤）自下而上**生长的树**」

## 模块职责

- ✅ 目标 (Vision/Goal) 详情 — 阶段管理、项目列表、TimeRiver 嵌入
- ✅ 阶段 (Stage) — 目标下的时间段划分，项目归属
- ✅ 项目 (Project) 详情 — 进度条、关联行动、里程碑
- ✅ 规划全景 (PlanPanorama) — 所有目标的树形全览
- ✅ 行动升级 — 行动可升级为独立项目

## 层级数据模型

```
plans 表（单表多态）:
  type: 'goal' | 'project' | 'action'
  parent_id → 父节点 ID
  stage_id → 所属阶段（项目专用）
  status: 'active' | 'done' | 'farewell'
  color_type: 灵魂色
  frequency_type / target_days: 行动频率
```

## 组件树 (Component Tree)

### 目标详情 (VisionDetailModal)

```
<Modal presentationStyle="pageSheet">
  <View style={container}>

    <View row>                                                 ← Header
      [取消]                                        [⋯ / 保存]
    </View>

    <ScrollView>
      <View style={card} borderRadius=16>                      ← ⛔ 一卡到底

        === 顶部标识 ===
        <TouchableOpacity style={capsule}                      ← 灵魂色胶囊
          bg=soulColor+'15', border=soulColor+'30'
          点击 → ColorLabelPicker
        />
        <TextInput inline>{goalTitle}</TextInput>               ← 标题编辑

        === 河流+白板嵌入 ===
        <TimeRiver                                             ← 仅显示该目标下行动
          actions = 过滤 parent chain 属于此 goal 的行动
        />
        <WhiteboardPreview                                     ← 目标专属白板缩略图
          onPress → getOrCreateGoalBoard(goalId) → WhiteboardScreen
        />

        === 阶段列表 ===
        {stages}.map → <View>
          <Text>{阶段标题 ▾}</Text>                              ← 长按/左滑→ActionSheet(重命名/删除)
          {stage.projects}.map → <TouchableOpacity row>        ← 项目行
            📁 {project.title} (进度条: N%)
            onPress → onProjectPress(proj) → ProjectDetailModal
          </TouchableOpacity>
          <TouchableOpacity>[+ 添加项目]</TouchableOpacity>
        </View>

        <TouchableOpacity>[+ 添加阶段]</TouchableOpacity>      ← Alert 输入阶段名

        <TouchableOpacity style={dangerZone}>                  ← 底部危险区
          🗑️ 删除该目标
        </TouchableOpacity>

      </View>
    </ScrollView>

  </View>
</Modal>
```

### 项目详情 (ProjectDetailModal)

```
<Modal presentationStyle="pageSheet">
  <ScrollView>
    <View style={card} borderRadius=16>                        ← 一卡到底

      === 面包屑 ===
      <TouchableOpacity>[关联所属阶段 ▾]</TouchableOpacity>     ← ContextPicker 重新归属

      === 标题 ===
      <TextInput inline>{projectTitle}</TextInput>

      === 快捷入口 ===
      <TouchableOpacity row>[✨ 思考与规划]</TouchableOpacity>   ← 白板导航（见规则）
        - parent_id 存在 → getOrCreateGoalBoard(parent_id) → WhiteboardScreen
        - 无 parent_id  → getOrCreateProjectBoard(id) → WhiteboardScreen

      === 进度条 ===
      <View style={progressBar}>
        width = completedActions / totalActions * 100%
      </View>

      === 行动列表 ===
      {activeActions}.map → <TouchableOpacity row>
        🎯 {action.title}
        onPress → ActionDetailModal
      </TouchableOpacity>
      <TouchableOpacity>[+ 添加行动]</TouchableOpacity>

      {showCompleted && <Collapsible title="已完结">           ← 折叠态
        {doneActions}.map → <行动行/>
      </Collapsible>}

      {rootThought && <TouchableOpacity>                       ← 根想法追溯
        🌱 根想法: {rootThought.title}
        onPress → push BioDetail
      </TouchableOpacity>}

      <TouchableOpacity style={dangerZone}>🗑️ 删除</TouchableOpacity>

    </View>
  </ScrollView>
</Modal>
```

## 操作映射 (Interaction Map)

### 目标详情 (VisionDetailModal)
- **[标题与颜色]**：点击进入 inline 标题编辑，点击头部灵魂色胶囊打开 `ColorLabelPicker` 改变整体主题色。
- **[白板与河流]**：点击白板区 → 进入 `getOrCreateGoalBoard(goalId)`；下方潜入式渲染仅属该目标的 `TimeRiver`。
- **[添加/管理阶段]**：点击底部的 **[+ 添加阶段]** 弹出 Alert 输入阶段名；长按或左滑(Swipeable)现有的阶段行唤出 ActionSheet，用于重命名或删除此阶段。
- **[阶段内项目]**：点击项目所在行 `onProjectPress(project)` → 导航进入对应的 **PlanDetailModal** (项目详情)。

### 项目详情 (PlanDetailModal / ProjectDetailModal)
- **[思考与规划 → 白板]**：⚠️ **铁律** — `parent_id` 存在 → `getOrCreateGoalBoard(parent_id)` 进入父目标白板；无 `parent_id` → `getOrCreateProjectBoard(id)` 进入项目自己的白板。**不再走 ThoughtPile**。
- **[关联所属阶段]**：面包屑设计，点击打开 `ContextPicker`，重新将此项目分配给不同阶段或作为游离项目。
- **[行动管理]**：点击行内行动进入 **ActionDetailModal**；进度条基于『已完成行动数 / 总状态行动数 × 100%』实时计算；**[已完结]** 模块为折叠态，保留历史。
- **[根追溯]**：若项目由想法升级而来，可点击查看其初始的『🌱 根想法』(跳转 `BioDetail`)。

### 规划全景树 (PlanPanoramaScreen)
- **[全览视界]**：以缩进结构展示 `所有目标 → 阶段 → 项目 → 下一步行动`。
- **[快速穿梭]**：在这棵树上点击任何一个元素（目标、项目、行动），直接带入相应的底层详情弹窗。
- **[新建目标入口]**：全景顶部显眼的 `[+ 新建目标]` 按钮唤起 prompt 开启新愿景。

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/VisionDetailModal.js` | 目标详情（~724 行） |
| `Schedule/components/PlanDetailModal.js` | 项目列表详情（~531 行） |
| `Schedule/components/ProjectDetailModal.js` | 独立项目详情（~675 行）— 进度条/行动列表/根想法 |
| `Schedule/screens/PlanPanoramaScreen.js` | 规划全景 |
| `Schedule/components/ScheduleView.js` | 规划 tab 主视图 |
| `shared/hooks/usePlanActions.js` | 创建/更新/删除 plan 的共享逻辑 |
| `shared/components/shared/ContextPicker.js` | 上下文选择器 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **灵魂色传递** | 目标色向下继承（阶段/项目/行动），不各自独立着色 | ← 子级丢失父级颜色 |
| 🟡 P1 | **一卡到底** | 所有章节在同一张白卡中，`borderRadius: 16` | ← 设计规范 |
| 🟡 P1 | **全景去重** | `stage.actions` 和 `getActiveActions(proj.id)` 不重复渲染（用 Set 去重） | ← 行动重复显示 |
| 🟡 P1 | **根想法追溯** | 项目可追溯 `root_thought_id` → 点击跳转 BioDetail | ← 种植溯源 |
| 🟢 P2 | **白板入口** | 目标详情内可进入目标专属白板 `getOrCreateGoalBoard` | ← 白板与目标关联 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改 ScheduleScreen 弹窗编排 | `mod-schedule-homepage` |
| 修改行动详情弹窗 | `mod-action-detail` |
| 涉及 @提及链接 | `eng-relationship-graph` |
| 涉及灵魂色/UI 样式 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 灵魂色从目标向下继承到子级？
- [ ] 🟡 全景页行动无重复？
- [ ] 🟡 根想法链接可跳转？
- [ ] 🟡 弹窗间跳转有 100ms 延迟？
