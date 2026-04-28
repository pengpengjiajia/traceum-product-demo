# 归属、投影与链接

## 归属字段

| 数据 | 字段 | 规则 |
|---|---|---|
| 想法 | `thoughts.parent_id` | 可指向父想法、分类，或空值表示未分类 |
| 实体 | `items.category_id` | 必须指向仓库分类，未分类为 `cat_warehouse_uncategorized` |
| 规划 | `plans.parent_id` / `stage_id` | `goal -> project -> habit`，项目可归阶段 |

## 想法归属

```text
thoughts.parent_id
  NULL / ""       -> 未分类
  thoughts.id     -> 子想法 / 堆内
  categories.id   -> 自定义分类
```

孤儿修复 SQL 必须同时排除 thoughts 和 categories：

```sql
UPDATE thoughts SET parent_id = NULL
WHERE parent_id IS NOT NULL AND parent_id != ''
  AND type = 'thought' AND deleted_at IS NULL
  AND parent_id NOT IN (SELECT id FROM thoughts)
  AND parent_id NOT IN (SELECT id FROM categories);
```

## 实体归属

`insertItem` 必须优先使用编辑器内用户选择的分类：

```js
const finalCategoryId = item.categoryId !== undefined ? item.categoryId : categoryId;
```

## 白板想法双身份

```text
白板内新建想法 -> thoughts.parent_id = <boardId>
               -> 白板私有卡
               -> 全局想法页 / 搜索 / @补全排除

导入已有想法  -> 源 thoughts.parent_id 不变
               -> board_thought_items 保存投影
               -> 删除卡片只删投影，不删源想法
```

禁止通过 `UPDATE thoughts SET parent_id=<boardId>` 导入已有想法。那会把源想法搬离原分类。

## @mention / links 同步

任何 Markdown 内容保存后必须同步：

```text
save content
  -> syncMentionLinks(sourceId, sourceType, content)
     -> parse @Name
     -> search target node
     -> delete old mention links only
     -> insert current mention links
```

| 场景 | sourceType |
|---|---|
| 想法/日记 | `thought` |
| 行动详情 | `habit` |
| 项目/愿景 | `project` / `goal` |
| 阶段描述 | `stage` |
| 实体小记 | `thought` |
