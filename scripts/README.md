# Scripts 目 录

此目录用于存放项目的自动化脚本、数据提取工具和一次性修复脚本。

## 规范建议

1. **命名清晰**：脚本名称应能表明其用途，如 `extract_constants.js`。
2. **独立运行**：脚本应设计为在 Node.js 环境下独立运行，避免依赖 React Native 运行环境。
3. **注册命令**：常用脚本应在项目根目录的 `package.json` 中的 `scripts` 字段进行注册，以便团队成员统一下发指令执行。

## 当前脚本说明
- `extract_constants.js`: 用于抽取UI通用常量的脚本。
- `check_database_survival_contract.js`: 数据库生存合同审计，阻断删除 SQLite 文件、非白名单 `DROP TABLE`、重复启动清理和不安全恢复流程。
- `check_database_integrity_contract.js`: 数据库规划树级联完整性审计，覆盖递归软删、恢复、硬删与依赖清理。
- `check_review_findings_contract.js`: Review finding 回归审计，覆盖本地日期、release lint、设备清单合同和结构热点预算。
- `patch_ui.js` / `patch_ui_2.js`: 历史 UI 批量修复脚本，当前仅保留归档提示，禁止再执行旧补丁。
- `safe_replace.py`: Python 版的安全替换脚本。
- 此致其他各类 `fix_` / `extract_` 开头的脚本为历史重构遗留工具，请在安全确认后定期清理。
