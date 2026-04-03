content = open('.agents/skills/mod-goal-system/SKILL.md', 'r').read()

old = '''### 规划全景与白板架构 (PlanPanorama & Whiteboard)
- **[全览列表 (List View)]**：以缩进结构展示 `所有目标 → 阶段 → 项目 → 行动`。是目标系统的信息骨架，用于快速查阅和管理层级。
- **[全景白板 (Unified Board)]**：`PlanPanoramaScreen` 顶部唯一按钮进入的统一画布。核心结构定义：
  - **`Goal` → `BoardGroupFrame`**：每个活跃目标对应一个大框，带目标灵魂色。
  - **`Stage` → 框内小标题**：一个目标在当前时间点只对应一个活跃阶段，阶段**不**作为独立卡片节点。
  - **`Project` → `PlanWhiteboardCard`**：项目作为框内的卡片，内嵌只读行动列表。
  - **`Action` → 内嵌列表**：行动**绝对不**作为独立白板节点，只内嵌在 Project 卡片内。
  - **唯一核心价值**：用连线展示跨目标的依赖、促进、资源竞争关系——这是列表视图永远做不到的事。
- **[单目标深度白板 (Deep Board)]**：从目标详情的 `[✨ 思考与规划]` 钻取进入。定位为该目标的自由思考草稿本，无结构数据约束。'''

new = '''### 规划全景与白板架构 (PlanPanorama & Whiteboard)
- **[全览列表 (List View)]**：以缩进结构展示 `所有目标 → 阶段 → 项目 → 行动`。是目标系统的信息骨架，用于快速查阅和管理层级。
- **[全景白板 (Unified Board)]**：`PlanPanoramaScreen` 顶部唯一按钮进入的统一画布。核心视觉与结构定义：
  - **`Goal` (卡片节点)**：目标反转为**悬浮的节点卡片**（非框），具象化为大字体+带灵魂色底色的实体卡片，作为关系网络的锚点，支持跨目标连线。
  - **`Stage` (分组框容器)**：当前活跃阶段呈现为 `BoardGroupFrame`（分组框），位于其所属 Goal 卡片的视觉下方。
  - **`Project` (子卡片)**：作为 `PlanWhiteboardCard` 直接放置在 Stage 分组框内部，左侧保留 2px 灵魂色边线标示归属。
  - **`Action` (内嵌列表)**：行动**绝对不**作为独立白板节点。它们以带状态的紧凑列表形态内嵌在 Project 卡片中，只读不可拖拽。
  - **唯一核心价值**：用连线展示跨目标的依赖、促进、资源竞争关系——这是列表视图永远做不到的事。
- **[单目标深度白板 (Deep Board)]**：从目标详情的 `[✨ 思考与规划]` 钻取进入。定位为该目标的自由思考草稿本，无结构数据约束。'''

if old in content:
    content = content.replace(old, new)
    open('.agents/skills/mod-goal-system/SKILL.md', 'w').write(content)
    print('Replaced successfully')
else:
    print('Failed to replace.')
