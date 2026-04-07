# Bug 模式图鉴

> 最后更新：2026-04-06 · 累计修复：14 次

## 修复记录

| # | 日期 | Bug 简述 | 根因 | 写入 Skill |
|---|------|----------|------|-----------|
| 1 | 03-24 | 模板滑动触发编辑 | 手势冲突 | `eng-thought-template` + `sys-gesture-principles` |
| 2 | 03-24 | 实体小记1条变4条 | 写操作非幂等 | `mod-warehouse` |
| 3 | 03-24 | 日历Icon包背景框 | UI 规范遗漏 | `sys-ui-design` |
| 4 | 03-25 | 图谱节点跳空白页 | 状态不唯一 | `eng-relationship-graph` |
| 5 | 03-25 | Stack子实体告别幽灵 | 级联缺失 | `mod-warehouse` |
| 6 | 03-25 | 跨Tab告别空白幽灵页 | 状态不唯一 | `mod-warehouse` |
| 7 | 03-26 | PillRow光晕假亮 | 闭包竞态 | `sys-dev-principles` |
| 8 | 03-26 | 悬浮胶囊栏阴影非标 | UI 规范遗漏 | `sys-ui-design` |
| 9 | 03-26 | 实体小记多余图标 | UI 规范遗漏 | `sys-ui-design` |
| 10 | 03-26 | BioDetail滑动触发编辑 | 手势冲突 | `sys-gesture-principles` |
| 11 | 03-26 | 实体长按编辑失效 | 拖拽冲突 | `mod-warehouse` |
| 12 | 03-29 | 全景白板空白 | WHERE ≠ INSERT | `sys-dev-principles` |
| 13 | 04-02 | 实体小记重复INSERT | onSave不返回id | `mod-warehouse` |
| 14 | 04-02 | 被提及混入小记 | link_origin不匹配 | `eng-relationship-graph` |

## 蒸馏规律

| 模式 | 规律 | 案例数 |
|------|------|:-----:|
| **闭包/引用** | handler 读 state 必须用 ref；WHERE 必须与 INSERT 对齐 | 4 |
| **UI 规范** | 改 UI 前必读 `sys-ui-design`，图标裸露、阴影三层 | 3 |
| **手势冲突** | scroll/press/swipe 必须隔离 | 2 |
| **验证不全** | 改一处声称完成 = 必有遗漏，必须 grep 全局 | 2 |
| **共享组件** | 改共享组件必须验证所有消费方 | 1 |

## 蒸馏协议

- **< 5 条**：仅追加
- **5–8 条**：检查合并同类项
- **≥ 9 条**：必须蒸馏 — 提炼更高层规律，合并细节
- **每 10 次修复**：更新此文件
