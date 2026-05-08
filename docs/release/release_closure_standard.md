# Traceum — Release Closure Standard

> 用途：定义“收尾 / 可发布 / 可提审”的唯一判断口径。任何模块完成、健康化完成、发布准备完成，都必须按本标准分层声明，禁止用局部通过替代全局发布结论。

## 0. 三个结论等级

### A. 模块代码可收尾

只表示某个模块或页面的代码改动可以停止继续扩张。

必须同时满足：

- 改动范围明确，未越界修改未点名页面或共享链路。
- 对应模块 audit / contract 已通过。
- 对应 Skill / resource 已同步，或明确说明合同未变化。
- 残余风险已列出，不能把 `planned` 当成通过。

### B. 代码可发布

只表示当前 git 快照可以作为 iOS release candidate 构建。

必须同时满足：

- `npm run health:ios-release` 通过。
- `npx expo export --platform ios` 通过。
- `git status --short` 干净，无 untracked 文件、未提交删除、未提交修改。
- release blocker 中没有 `planned` / `todo` / `待验证` 状态。
- 若本轮涉及跨平台或数据链路，相关 Android / 数据门禁已按 release checklist 补跑。

### C. 可以提交 App Store 审核

只表示代码、真机证据、App Store Connect 外部证据全部齐备，可以点击 `Submit for Review`。

必须同时满足：

- “代码可发布”已经成立。
- TestFlight / release build 真机 smoke 已完成，release-blocking 用例不能是 `planned`。
- App Store Connect 截图已上传并人工确认。
- TestFlight build 已上传、处理完成，并已选择到目标版本。
- Review Notes 已填写。
- App Privacy 问卷已按真实数据流确认。
- `npm run health:app-store-submission` 通过。

## 1. 禁止事项

- 禁止把“局部模块收尾”说成“可以上架”。
- 禁止把静态审计通过说成真机通过。
- 禁止把 App Store Connect 外部事项在未真实完成前改为 `true`。
- 禁止用“理论上可行 / planned / 待验证”通过 release blocker。
- 禁止在发布窗口继续重构底座、重排编辑器架构、重做白板架构、重写导航壳层，除非它直接修复 P0 发布阻断。

## 2. 每轮收尾报告格式

每轮说“完成 / 收尾 / 可发布”前，必须按下面格式报告：

1. `本轮结论等级`：模块代码可收尾 / 代码可发布 / 可以提交 App Store 审核。
2. `自动证据`：列出实际跑过且通过的命令。
3. `真机证据`：列出实际完成的 TestFlight / 真机 smoke；没有就写“未完成”。
4. `外部证据`：列出 App Store Connect 事项；没有就写“未完成”。
5. `残余风险`：列出不能由本轮证明的风险。
6. `下一步`：只列阻断发布的下一步，不列泛泛优化。

## 3. 发布前最小命令

代码可发布前至少跑：

```bash
npm run health:ios-release
npx expo export --platform ios
git status --short
```

可以提交 App Store 审核前至少跑：

```bash
npm run health:app-store-submission
```

## 4. 真相源

- iOS release 总方案：`docs/release/ios_release_master_plan.md`
- iOS release gate：`docs/release/ios_release_gate_checklist.md`
- iOS 母版合同：`docs/release/ios_master_surface_contract.md`
- App Store 材料：`docs/release/app_store_release_materials.md`
- App Store 证据：`docs/release/app_store_screenshots_manifest.json`
