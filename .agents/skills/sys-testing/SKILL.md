---
name: sys-testing
description: 减熵 App 测试验证策略 — 修改代码后必须参照的验证清单
depends: [sys-dev-principles]
---

# 测试验证策略

> 适用场景：**代码修改完成后的验证阶段**。确保改动不引入回归。

## 编译验证（必做）

```bash
# 每次修改后立即执行
npx expo export --platform ios 2>&1 | tail -5

# 期望输出包含："Exported: dist"
# 如果报错 → 不提交，立即修复
```

## 关键路径回归清单

修改任何文件后，对照此表确认影响范围：

| 修改区域 | 必须验证的功能 |
|---------|--------------|
| `database/*.js` | 全部数据流：创建、读取、更新、删除 |
| `Schedule/` | 行动列表 + 日历视图 + 指针拖拽 + 打卡 |
| `Home/` | 仓库分类切换 + 实体卡片 + 搜索 |
| `Thought/` | 想法创建 + 编辑 + 白板 + @提及 |
| `shared/theme/` | 所有页面 UI 不变形（截图对比） |
| `shared/components/` | 使用该组件的所有页面 |

## 视觉回归验证

修改 UI 样式后：

1. **前后截图对比** — 修改前后同一页面截图放在一起比较
2. **灰度测试** — 截图转灰度，确认信息层级未受影响
3. **尺寸验证** — 关注 padding/margin/height 是否与改动前一致
4. **聚光灯验证** — 有颜色的元素是否都有同色 shadow + overflow: visible

## 数据完整性验证

涉及数据库修改时：

```
1. 新增字段 → 确认 addColumnIfNotExists 迁移正确
2. 删除表/字段 → grep_search 确认零引用
3. 级联删除 → 删除父记录后检查子表是否清理
4. backup 函数 → 确认新表/字段已加入导出
```

## 反模式

| 等级 | 反模式 |
|------|--------|
| 🔴 | 「只改了样式，不用编译」→ 必须编译 |
| 🔴 | 「改动很小」→ 小改动导致的 bug 最难排查 |
| 🟡 | 「只改了注释」→ 如果涉及 JSDoc 逻辑描述，仍需验证 |

## 手势交互验证

修改任何手势/触控/动画逻辑后：

| 验证项 | 方法 |
|--------|------|
| PanResponder 跟手性 | 真机拖拽，确认无卡顿/跳位 |
| 长按阈值 | 验证长按 ≥400ms 才激活，快速点击只触发 tap |
| Pinch 隔离 | weekNav=true 时双指无反应，weekNav=false 时缩放流畅 |
| LayoutAnimation 免疫 | 跨天拖拽时游标无漂移（transform 而非 left/top） |
| 手势冲突 | 拖拽中 ScrollView 锁定，松手后恢复 |
| 震动反馈 | 越过边界时有 Haptics.selectionAsync 触觉反馈 |

## 跨模块联动验证

修改涉及回调转发（如 onDayPress / onExploreTime）时：

| 联动路径 | 验证方式 |
|----------|---------|
| TimeRiver → DaseinView → TidalFlow | 长按探索松手后，底部行动列表切换到选中日期 |
| TimeRiver → EnergyArcDetail | 首页轻触跳转详情页，数据完整传递 |
| TidalFlow 指针 → 日期同步 | 指针拖拽时顶部日期实时更新 |
| 日历视图 → DaseinView | 日历选中某天后切回当下页，日期已同步 |
| 弹窗间跳转 | 关闭当前 → 100ms 延迟 → 打开目标，无层叠 |
