#!/usr/bin/env node

console.log(
  [
    "patch_ui.js 已归档：旧脚本硬编码了已废弃的 screens/AddItemScreen.js 路径。",
    "当前实体编辑 UI 位于 src/features/Warehouse/，请直接修改真实源码并通过 health gate 验证。",
  ].join("\n"),
);
