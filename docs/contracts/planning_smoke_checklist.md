# 规划域烟测清单

更新时间：2026-04-17

## 1. 统一规划空间

1. 进入 `PlanPanoramaScreen`
2. 切换列表 / 甘特 / 白板视图
3. 确认白板能稳定打开，不出现空白页
4. 确认目标、阶段框、项目卡片都存在
5. 拖动项目卡片后退出再进入，确认位置保持

## 2. 项目详情回流

1. 从项目详情点击 `思考与规划`
2. 确认进入的是统一规划空间，而不是单目标白板
3. 编辑项目标题 / 内容 / 日期
4. 返回规划空间与列表页，确认内容回流

## 3. 删除与回收站

1. 删除一个项目
2. 确认项目与子行动从活跃视图消失
3. 打开回收站，确认项目存在
4. 恢复项目，确认项目与子行动回流

## 4. 导出与恢复

1. 执行数据导出
2. 检查导出文件生成
3. 执行数据恢复
4. 确认目标 / 阶段 / 项目 / 行动层级仍完整
5. 确认规划白板自动连线仍存在
6. 确认图片字段未丢失

## 5. 仓库隔离

1. 进入仓库白板
2. 拖动实体卡片
3. 返回规划白板
4. 确认仓库与规划的白板数据互不污染

## 6. 自动化证据

在人工烟测前，至少先跑：

- `npm run audit:backup`
- `npm run audit:backup-roundtrip`
- `npm run audit:legacy-planning`
- `npm run audit:planning-lifecycle`
- `npm run audit:planning-open`
- `npm run audit:planning-surface`
- `npm run audit:restore-open`
- `npm run audit:runtime-schema`
- `npm run audit:migration-roundtrip`
- `npm run lint -- --quiet`

其中：

- `audit:planning-open` 负责验证统一规划空间从 board bootstrap 到 goals/projects/actions/cards/links 的整条读取链
- `audit:restore-open` 负责验证导出恢复后的数据仍能重新打开统一规划空间，不出现“数据有了但页面空白”
- `audit:runtime-schema` 负责验证旧 schema 在真实 SQLite 引擎上能被当前迁移补齐
- `audit:migration-roundtrip` 负责验证旧备份数据恢复后，规划层级和投影关系仍完整
