# 减熵 App — Page Operation 真机 Smoke 优先队列

> 目标：把 114 个 `device-smoke:*` 从“都要测”变成明确的执行顺序，优先覆盖会伤害用户数据、强手势、系统弹窗和发布关键流。

## 使用方式

- 查看总队列：`npm run inspect:page-smoke-queue`
- 查看所有 P0 数据安全项：`npm run inspect:page-smoke-queue -- --category "P0 data-safety" --all`
- 查看仍未执行的强手势项：`npm run inspect:page-smoke-queue -- --category "P0 gesture-system" --status planned --all`
- 查看某个页面或 Operation ID：`npm run inspect:page-smoke-queue -- MuseumDetail`

## 队列分层

| 分层 | 当前数量 | 执行顺序 | 判定口径 |
|---|---:|---:|---|
| P0 data-safety | 70 | 1 | 写库、删除、恢复、硬删、备份恢复、移动归属、投影移除、用户设置 |
| P0 gesture-system | 4 | 2 | 当下页上下滑阈值、双震动退回、白板长按新增 |
| P1 release-flow | 13 | 3 | releaseBlocker 但不直接写库的打开、跳转、展示和壳层安全区 |
| P2 follow-up | 27 | 4 | 非 releaseBlocker，但仍需要在完整回归里补证 |

## 发布门口径

- `audit:page-device-smoke`：索引门，只保证每个 Operation ID 能追到 token。
- `audit:page-device-smoke:release`：上架门，所有 release-blocking token 必须从 `planned` 回填为 `passed`。
- `health:app-store-submission` 已串入 `audit:page-device-smoke:release`；真机结果没回填时，不能声称可以提交 App Store。

## 回填要求

每条结果写回 `docs/device-smoke/page_operation_smoke_matrix.md` 的同一行：

- `device:` 设备和系统版本。
- `build:` 构建来源和版本号。
- `date:` 执行日期，格式为 `YYYY-MM-DD`。
- `issue:` 仅 `failed` 或 `blocked` 必填，并附截图/录屏路径。

## 当前事实

截至本文件建立时，114 条 token 全部仍是 `planned`。这不是业务逻辑未登记，而是还没有真实设备执行证据；因此页面操作合同门可以通过，但 App Store 提交门应继续阻断。
