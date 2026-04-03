# Bug 模式图鉴（最近10次修复）

> 最后更新：2026-03-26

| 序号 | Bug 描述 | 根因分类 | 写入 Skill | 核心铁律 |
|------|----------|----------|-----------|---------|
| 1 | 模板滑动触发编辑 | 手势冲突 | `eng-thought-template` + `sys-gesture-principles` | Scroll-Press Guard |
| 2 | 实体小记1条变4条 | 写操作非幂等 | `mod-warehouse` | biography只迁移一次 |
| 3 | 日历Icon包背景框 | UI 规范遗漏 | `sys-ui-design` | 裸图标，不包色块 |
| 4 | 图谱节点跳空白页 | 状态来源不唯一 | `eng-relationship-graph` | 跳转前必须水合完整数据 |
| 5 | Stack子实体告别幽灵 | 副作用在渲染期执行 | `mod-warehouse` | 告别需级联清理父引用 |
| 6 | 跨Tab告别空白幽灵页 | 状态来源不唯一 | `mod-warehouse` | 导航栈需同步清理 |
| 7 | PillRow光晕假亮并发竞态 | 闭包陷阱 | `eng-thought-template` + `sys-dev-principles` | 动画封装到独立子组件 |
| 8 | 悬浮胶囊栏阴影非标 | UI 规范遗漏 | `sys-ui-design` | 悬浮条必须三层弥散阴影 |
| 9 | 实体小记多余图标列 | UI 规范遗漏 | `sys-ui-design` | 列表按需极简 |
| 10 | BioDetail滑动触发编辑 | 手势冲突 | `sys-gesture-principles` | Responder tap 守卫 |

## 高频根因 TOP 3

| 排名 | 根因 | 出现次数 | 对策 |
|------|------|---------|------|
| 1 | **UI 规范遗漏** | 3 次 | 每次写 UI 必读 `sys-ui-design` |
| 2 | **手势冲突** | 2 次 | 涉及手势/滚动必读 `sys-gesture-principles` |
| 3 | **状态来源不唯一** | 2 次 | DB→State 单一数据源，跳转前水合 |
