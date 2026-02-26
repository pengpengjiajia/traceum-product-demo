# Scripts 目 录

此目录用于存放项目的自动化脚本、数据提取工具和一次性修复脚本。

## 规范建议

1. **命名清晰**：脚本名称应能表明其用途，如 `extract_constants.js`。
2. **独立运行**：脚本应设计为在 Node.js 环境下独立运行，避免依赖 React Native 运行环境。
3. **注册命令**：常用脚本应在项目根目录的 `package.json` 中的 `scripts` 字段进行注册，以便团队成员统一下发指令执行。

## 当前脚本说明
- `extract_constants.js`: 用于抽取UI通用常量的脚本。
- `patch_ui.js` / `patch_ui_2.js`: UI 批量修复脚本。
- `safe_replace.py`: Python 版的安全替换脚本。
- 此致其他各类 `fix_` / `extract_` 开头的脚本为历史重构遗留工具，请在安全确认后定期清理。
