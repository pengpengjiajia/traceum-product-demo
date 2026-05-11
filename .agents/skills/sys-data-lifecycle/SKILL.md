---
name: sys-data-lifecycle
description: Traceum 数据流转与生命周期原则 — 涉及删除、沉淀、查询过滤时必须自动遵守的铁律
depends: ["sys-naming-and-data"]
---

# 数据流转与生命周期原则

> 适用场景：数据创建、保存、分类归属、列表刷新、跨模块联动、删除、回收站、备份恢复、孤儿清理。
> 核心哲学：数据不轻易消失，但绝不干扰当下。

## 核心类型

| 类型 | 表 | 创建入口 | 保存模式 | 归属字段 |
|---|---|---|---|---|
| 想法 / 日记 | `thoughts` | `insertThought(...)` | Save-on-Back / DayRecord 显式提交 + cleanup 兜底 | `parent_id` |
| 实体 | `items` | `insertItem(categoryId, item)` | Save-on-Back | `category_id` |
| 规划 | `plans` / `stages` | `insertPlan(...)` | 即时保存 | `parent_id` / `stage_id` |

## Resources 路由

| 场景 | 必读文件 |
|---|---|
| Save-on-Back、空内容、Ref-Sync、focus 刷新 | `resources/save-and-refresh.md` |
| 分类归属、白板投影、@mention / links 同步 | `resources/ownership-and-links.md` |
| 删除、回收站、硬删级联、硬孤儿、DB 生存合同 | `resources/delete-and-orphans.md` |

## 铁律汇总

| # | 铁律名 | 约束 | 失败后果 |
|---|---|---|---|
| 1 | SELECT 必须过滤回收站 | 常规列表查询必须带 `deleted_at IS NULL` | 已删数据重新出现 |
| 2 | 软删除优先 | 三大核心表默认用 `deleted_at`，禁止裸删活跃数据 | 数据不可恢复 |
| 3 | 物理删除无残留 | 硬删必须级联清理 logs / links / projection / child rows | 死链和硬孤儿 |
| 4 | 空内容统一判定 | 想法/日记保存用 `hasMeaningfulMarkdownContent(...)`，禁止 `trim().length > 0` 作为最终标准 | Markdown 空壳落库 |
| 5 | Ref-Sync 保存 | `saveNow` / `saveData` / cleanup 读取 ref，不读旧闭包 state | 返回时保存旧数据 |
| 6 | 显式提交不重放 | 显式提交成功后，卸载 cleanup 只能跳过或兜底，不能二次保存同一草稿 | 双写、焦点闪动、id 错位 |
| 7 | focus 双层刷新 | 返回列表后同时刷新主列表和当前分类/Tab 子内容 | 新数据不出现 |
| 8 | insertItem 分类优先级 | `item.categoryId` 优先于函数参数 `categoryId` | 编辑器内换分类无效 |
| 9 | 白板导入只建投影 | 导入想法写 `board_thought_items`，禁止改源想法 `parent_id` | 原分类丢失、源想法误删 |
| 10 | 保存后同步图谱 | Markdown 内容保存后调用 `syncMentionLinks(sourceId,type,content)` | @提及断链 |
| 11 | 分类删除 domain 感知 | thought 域迁移内容，warehouse 域级联实体，目标不能位于删除树内 | 分类删除后硬孤儿 |
| 12 | 规划树递归删除/恢复 | `goal/project/habit` 走 `softDeletePlanTree` / `restorePlanTree` / `hardDeletePlanTree`；硬删阶段时必须同步清空阶段 `board_groups` 在 `thoughts` / `board_thought_items` 中的 group 引用，并清理 `group_${id}` 链接 | 孤儿行动、白板死链 |
| 13 | 数据库不得自动消失 | 运行时禁止删 DB 文件；启动清理必须 `runOnceMigration`；恢复清空必须先校验再事务执行 | 用户数据误清空 |
| 14 | 硬孤儿必须被门禁阻断 | 新引用字段必须纳入 `audit:db-orphans` / `audit:db-file` 和 `docs/contracts/database_contract.md`；备份恢复允许在最终校验前清理旧版孤儿关系、清空可选断链字段，但不得跳过最终完整性校验 | 长期使用后图谱/白板/规划死链 |
| 15 | 多态关系查询必须限定语义来源 | `links` 查询/删除必须对齐写入端的 `link_origin`，必要时同时限定 source/target type；行动↔实体不得从 `links` 推断，必须读 `habit_items` | 关系串线、误删、误记日志 |
| 16 | 媒体备份必须跨容器可读 | 导出 `file://.../Documents/...` 图片时，若旧 iOS 容器绝对路径不可读，必须 fallback 到当前 `FileSystem.documentDirectory` 下的同相对路径；`inspect:backup` 不得出现未内嵌本地媒体 warning | 跨设备/重装后图片丢失 |
| 17 | 删除先落库再关页 | 详情页删除必须 `await` 数据库删除返回成功，再刷新列表 / 日志并关闭页面；禁止 fire-and-forget 后立刻 `onClose()` | 已删数据短暂回弹、用户误判未删除 |
| 18 | action_moment 生命周期 | `action_moment` thought 标题始终为空，业务空判断只看 `hasMeaningfulMarkdownContent(content) \|\| images.length > 0`；UPDATE 分支必须 `INSERT OR IGNORE` 自修复 link；清空后的硬删走 `hardDeleteThoughtTree` 确保 mention links / thought_logs / moment_meta 全清；`action_moment` 必须注册于 `relationshipTypes.ts`、`backupIntegrity.ts`、`databaseOrphanAudit.js`、`check_database_orphan_contract.js` 四处 | 空壳落库/mention 孤儿/审计脚本失败 |

## 必跑门禁

| 改动 | 命令 |
|---|---|
| 想法/日记空内容、DayRecord 提交 | `npm run audit:day-record-submit && npm run audit:day-record-empty-close` |
| 未分类实体生命周期 | `npm run audit:uncategorized-item-lifecycle && npm run audit:uncategorized-restore` |
| 规划删除/恢复/硬删 | `npm run audit:db-integrity` |
| 规划详情删除即时消失 | `npm run audit:planning-lifecycle` |
| DB 初始化、迁移、恢复、清理 | `npm run audit:db-survival` |
| 新增引用字段、硬删、导入恢复 | `npm run audit:db-orphans` |
| 真实数据库/备份文件排查 | `npm run audit:db-file -- --db <path>` 或 `npm run audit:db-file -- --backup <path>` |

## 核查清单

- [ ] SELECT 是否过滤 `deleted_at IS NULL`？
- [ ] 删除是否先走软删？硬删是否清理所有依赖？
- [ ] 保存是否从 ref 读取最新值？
- [ ] 空内容是否用 `hasMeaningfulMarkdownContent(...)`？
- [ ] 白板导入是否只写投影表？
- [ ] 内容保存后是否同步 `syncMentionLinks`？
- [ ] 新增引用关系后 `audit:db-orphans` 是否通过？
- [ ] 修改 DB 生存链路后 `audit:db-survival` 是否通过？
