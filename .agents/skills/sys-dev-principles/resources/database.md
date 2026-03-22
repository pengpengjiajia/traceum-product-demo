# 数据库铁律

## 🔴 表生命周期

**DROP TABLE / 删除表之前，必须 `grep_search` 表名确认零引用。**

```
真实案例（P0 崩溃）：
  core.js 中 DROP TABLE goal_milestones
  但 milestones.js + usePlanActions.js 仍在 INSERT/SELECT
  → 运行时 crash

检查清单：
  1. grep_search 表名 → 列出所有引用文件
  2. 逐个确认引用已删除或迁移
  3. 确认 backup 函数不再导出该表
  4. 确认 delete 级联函数不再清理该表
  5. 全部清理后才能 DROP
```

## 🔴 级联删除铁律

**每个 `deleteXxx` 函数必须清理所有子表数据。新增子表时必须同步更新对应的 delete 函数。**

```
删除矩阵（必须与代码保持同步）：

  deletePlan(id) 必须级联：
    → habit_logs (plan_id)
    → focus_sessions (plan_id)
    → habit_items (plan_id)
    → goal_milestones (plan_id)
    → links (source/target)

  deleteProject(id) 必须级联：
    → 其下所有 habit 的级联删除
    → links

  deleteThought(id) 必须级联：
    → thought_logs (thought_id)
    → moment_meta (thought_id)
    → links (source/target)

新增子表时：
  1. 找到父表的 deleteXxx 函数
  2. 追加 DELETE FROM 新子表 WHERE parent_id = ?
  3. 编译验证
```

## 删除代码时

1. 全局 `grep_search` 该名称
2. 列出所有引用位置
3. **逐一清理**
4. 编译验证
5. ❌ 绝不只删源头不删引用

## 错误处理

- 数据库操作必须 `try-catch` + `console.error` + 用户提示
- 空值防御：可选链 `?.` + 默认值 `|| ''` / `?? []`
- 函数入口防御性检查：`if (!ref.current) return`
