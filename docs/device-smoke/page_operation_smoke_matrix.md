# 减熵 App — Page Operation 真机 Smoke 矩阵

> 阶段 6 目标：把 `page_operation_registry.json` 里的 `manualEvidence` 从散落字符串变成集中可检查清单。

## 阶段 6 口径

- `planned`：已登记，发布前需要按对应设备补实际结果。
- `passed`：已在指定设备和构建上完成，结果可用于发布门。
- `failed`：已执行但行为不符合合同，必须先修复；失败记录要写 `issue:`。
- `blocked`：因构建、权限、设备或环境无法执行，仍然阻塞发布；记录要写 `issue:`。
- 真机记录必须引用下方 evidence token，并写清 `device:`、`build:`、`date: YYYY-MM-DD`；失败或阻塞时补 `issue:` 和截图/录屏路径。
- `releaseBlocker: true` 的 Operation ID 对应 token 不能删除；若后续改名，必须同步 registry、本文和审计脚本。
- `npm run audit:page-device-smoke` 只检查索引完整性，允许 `planned`。
- `npm run audit:page-device-smoke:release` 是上架硬门：所有 release-blocking token 必须是 `passed`，不能是 `planned` / `failed` / `blocked`。

结果回填格式：

- `` `device-smoke:xxx` — passed — device: iPhone 15 / iOS 18.4; build: 1.0.0(5) TestFlight; date: 2026-05-03``
- `` `device-smoke:xxx` — failed — device: iPhone 15 / iOS 18.4; build: 1.0.0(5) TestFlight; date: 2026-05-03; issue: 删除取消态仍刷新为成功; evidence: docs/device-smoke/artifacts/...``

## Evidence Tokens

当前状态统一为 `planned`；执行真机 smoke 后在同一行追加设备和结果。

- `device-smoke:action-detail-aux-date-pickers` — planned
- `device-smoke:action-detail-bio-note-writeback` — planned
- `device-smoke:action-detail-create-or-save` — planned
- `device-smoke:action-detail-delete-action` — planned
- `device-smoke:action-detail-linked-entity-picker` — planned
- `device-smoke:action-detail-load-state` — planned
- `device-smoke:action-detail-update-schedule-location` — planned
- `device-smoke:action-detail-update-title` — planned
- `device-smoke:action-detail-update-unit-linked-item` — planned
- `device-smoke:action-thought-create-open` — planned
- `device-smoke:add-item-delete-restore` — planned
- `device-smoke:add-item-detail-template-save-delete` — planned
- `device-smoke:add-item-farewell-confirm` — planned
- `device-smoke:add-item-farewell-iterate` — planned
- `device-smoke:add-item-image-picker-camera-library` — planned
- `device-smoke:add-item-property-grid-edit` — planned
- `device-smoke:add-item-save-on-back` — planned
- `device-smoke:bio-delete-inline-image` — planned
- `device-smoke:bio-mini-graph` — planned
- `device-smoke:bio-more-menu` — planned
- `device-smoke:bio-save-on-back-keyboard` — planned
- `device-smoke:color-label-picker-manage-labels` — planned
- `device-smoke:day-record-commit-keyboard` — planned
- `device-smoke:day-record-unmount-flush` — planned
- `device-smoke:draggable-pill-edit-menu` — planned
- `device-smoke:focus-timer-discard-session` — planned
- `device-smoke:focus-timer-save-session` — planned
- `device-smoke:ios-backup-share-sheet` — planned
- `device-smoke:ios-document-picker-restore` — planned
- `device-smoke:item-modal-picker-system-dialog` — planned
- `device-smoke:item-recycle-bin-filter` — planned
- `device-smoke:legacy-plan-detail-action-sheet` — planned
- `device-smoke:linked-thoughts-section-open-pin` — planned
- `device-smoke:main-tabbar-safe-area` — planned
- `device-smoke:markdown-image-toolbar-system-actions` — planned
- `device-smoke:mention-navigate-to-node` — planned
- `device-smoke:moment-bubble-submit-with-image` — planned
- `device-smoke:museum-delete-to-recycle-bin` — planned
- `device-smoke:museum-detail-action-sheet` — planned
- `device-smoke:museum-memory-fragments` — planned
- `device-smoke:museum-open-detail` — planned
- `device-smoke:museum-restore-active` — planned
- `device-smoke:museum-restore-cooling` — planned
- `device-smoke:pile-menu-open-whiteboard` — planned
- `device-smoke:pile-plan-link-unlink` — planned
- `device-smoke:plan-panorama-create-plan` — planned
- `device-smoke:plan-panorama-open-detail` — planned
- `device-smoke:plan-tree-delete-restore` — planned
- `device-smoke:profile-apple-calendar-import-export` — planned
- `device-smoke:profile-apple-sync-permissions` — planned
- `device-smoke:profile-language-switch` — planned
- `device-smoke:profile-open-data-center` — planned
- `device-smoke:profile-open-recycle-bin` — planned
- `device-smoke:project-detail-link-actions` — planned
- `device-smoke:project-detail-status-and-dates` — planned
- `device-smoke:recycle-bin-auto-expire` — planned
- `device-smoke:recycle-bin-empty-filtered` — planned
- `device-smoke:recycle-bin-filter` — planned
- `device-smoke:recycle-bin-permanent-delete` — planned
- `device-smoke:recycle-bin-restore-entry` — planned
- `device-smoke:recycle-bin-sort` — planned
- `device-smoke:review-open-museum-entry` — planned
- `device-smoke:review-thought-museum-open-detail` — planned
- `device-smoke:schedule-legacy-plan-bio-editor` — planned
- `device-smoke:schedule-open-diary-detail` — planned
- `device-smoke:schedule-open-planning-surfaces` — planned
- `device-smoke:schedule-plan-detail-push-stack` — planned
- `device-smoke:schedule-plan-detail-save` — planned
- `device-smoke:schedule-pull-down-threshold-return` — planned
- `device-smoke:schedule-pull-up-threshold-return` — planned
- `device-smoke:schedule-check-in-overdue-actions` — planned
- `device-smoke:schedule-event-time-update` — planned
- `device-smoke:schedule-threshold-double-haptic` — planned
- `device-smoke:sediment-action-sheet` — planned
- `device-smoke:shared-plan-navigation-open-detail` — planned
- `device-smoke:speech-to-text-permission` — planned
- `device-smoke:stack-detail-remove-child` — planned
- `device-smoke:thought-bio-autosave-editor` — planned
- `device-smoke:thought-bio-iterate-and-plant` — planned
- `device-smoke:thought-bio-pick-images` — planned
- `device-smoke:thought-card-open-detail-or-board` — planned
- `device-smoke:thought-category-create-rename` — planned
- `device-smoke:thought-delete-restore` — planned
- `device-smoke:thought-home-batch-delete` — planned
- `device-smoke:thought-home-create-pile-from-selection` — planned
- `device-smoke:thought-home-delete-subcategory` — planned
- `device-smoke:thought-home-move-selected` — planned
- `device-smoke:thought-input-open-bio-detail` — planned
- `device-smoke:thought-pile-open` — planned
- `device-smoke:thought-pile-rename-title` — planned
- `device-smoke:thought-selection-bulk-bar-actions` — planned
- `device-smoke:vision-detail-structure-edit` — planned
- `device-smoke:vision-goal-delete` — planned
- `device-smoke:vision-goal-update-details` — planned
- `device-smoke:vision-project-delete` — planned
- `device-smoke:warehouse-bulk-delete-selected` — planned
- `device-smoke:warehouse-category-create-rename` — planned
- `device-smoke:warehouse-category-delete-tree` — planned
- `device-smoke:warehouse-category-open-whiteboard` — planned
- `device-smoke:warehouse-create-stack-from-selection` — planned
- `device-smoke:warehouse-iteration-open-related-item` — planned
- `device-smoke:warehouse-open-add-item-detail` — planned
- `device-smoke:warehouse-open-item-note-editor` — planned
- `device-smoke:warehouse-move-item-to-category` — planned
- `device-smoke:warehouse-selection-bulk-bar-actions` — planned
- `device-smoke:whiteboard-add-card` — planned
- `device-smoke:whiteboard-add-note` — planned
- `device-smoke:whiteboard-card-open-detail` — planned
- `device-smoke:whiteboard-create-group` — planned
- `device-smoke:whiteboard-group-create-rename` — planned
- `device-smoke:whiteboard-import-existing` — planned
- `device-smoke:whiteboard-link-label-save` — planned
- `device-smoke:whiteboard-long-press-radial` — planned
- `device-smoke:whiteboard-note-edit-save-delete` — planned
- `device-smoke:whiteboard-photo-camera` — planned
- `device-smoke:whiteboard-selection-remove-from-board` — planned
