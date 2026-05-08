# Traceum App — App Store 发布材料清单

> 最后更新：2026-05-07
> 用途：记录 iOS 提审前必须存在的文字、截图、隐私和构建证据，避免 `audit:ios-release` 只检查配置文件而忽略发布材料。

## 1. 元数据

- App 名称：Traceum
- Bundle ID：`com.luopengjia.memorywarehouse`
- 版本号：`1.0.0`
- iOS Build Number：`8`
- Android Version Code：`5`
- 副标题：把物品、想法与行动连成生活轨迹
- 关键词：个人记录, 日记, 行动计划, 物品管理, 白板, 自我认知
- 主分类：效率
- 辅助分类：生活
- 年龄分级建议：4+

## 2. 简介

Traceum 是一款本地优先的个人记录工具。它把物品、想法、日记、行动计划和白板连接在一起，帮助用户看见自己生活中真实发生过的路径。应用不需要注册账号，核心数据保存在设备本地，并提供导入导出备份能力。

## 3. 截图证据

当前仓库保存的截图证据由 `docs/release/app_store_screenshots_manifest.json` 记录。该清单用于发布前审计，要求截图尺寸符合 App Store Connect 规格、画面展示 App 实际使用状态、不得包含错误 toast / 红屏 / 调试叠层。

最终提交前仍必须以 App Store Connect 后台为准：截图需要完成上传并人工确认排序、文案、尺寸和内容。

## 4. 隐私与权限

- 隐私政策文件：`privacy-policy.html`
- 相机：拍照记录物品
- 相册：选择物品封面或日记配图
- 日历：同步行动安排到系统日历
- 提醒事项：同步行动提醒到系统提醒事项
- 麦克风：主动语音输入
- 语音识别：调用系统语音识别能力将语音转换为文字

## 5. 构建与提交

- EAS iOS 提交 App ID：`6762949872`
- 生产构建命令：`npm run build:ios:production`
- iOS 发布前工程门：`npm run health:ios-release`
- 双端仓库健康门：`npm run health:all`

### 5.1 最新生产构建记录

- 2026-05-07：EAS production iOS build 已完成，EAS remote autoIncrement 生成版本 `1.0.0 (12)`。
- Build ID：`76512d7e-12d6-4861-9d7a-6069909bc249`
- Artifact：`https://expo.dev/artifacts/eas/fBp3RbP6d5EofEvECFAbqR.ipa`
- Submission ID：`d8a41f37-f51d-4b6a-a966-85f589c2c4fd`
- App Store Connect：EAS 已回执 “Submitted your app to Apple App Store Connect”，后续以 Apple 后台处理完成状态为准。

## 6. 人工终检

- App Store Connect 的截图、预览、分类、年龄分级和审核说明，以提交前人工核对为最终准入门。
- TestFlight 上传状态以 App Store Connect 后台为最终证据，本地仓库只记录命令和材料准备状态。
- 最终提审前必须运行：`npm run health:app-store-submission`。
