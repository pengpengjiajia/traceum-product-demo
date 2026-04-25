#!/usr/bin/env node

console.log(
  [
    "patch_ui_2.js 已归档：旧脚本会生成 iOS-only 文本提示模板，不能再用于当前跨平台代码。",
    "如需文本输入弹窗，请使用 src/shared/services/platformDialogs.js 的共享适配层。",
  ].join("\n"),
);
