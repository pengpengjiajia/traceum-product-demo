# Traceum — iOS Release Gate Checklist

> 最后更新：2026-04-21
> 用途：把 iOS 先上架这件事拆成可执行的检查表；后续每一轮都按这份清单过门，不再凭感觉说“差不多可以发了”。

关联真相源：

- [ios_release_master_plan.md](./ios_release_master_plan.md)
- [ios_master_surface_contract.md](./ios_master_surface_contract.md)
- [release_closure_standard.md](./release_closure_standard.md)
- [active_feature_map.md](../active_feature_map.md)
- [whiteboard_dual_platform_contract.md](../contracts/whiteboard_dual_platform_contract.md)
- [health_checklist.md](../health/health_checklist.md)

---

## 0. 当前口径

只有当下面四组门同时成立时，才可以进入 iOS 提审阶段：

1. **范围门**：1.0 范围已冻结
2. **母版门**：iOS 页面与交互母版已稳定
3. **功能门**：核心链路完整可用
4. **发布门**：提审材料与构建链路齐备

少一组，都不能声称“已可上架”。

所有“收尾 / 可发布 / 可提审”的结论必须先按 [release_closure_standard.md](./release_closure_standard.md) 分层声明：

- 模块代码可收尾
- 代码可发布
- 可以提交 App Store 审核

局部模块 audit 通过只能支持第一层，不能替代全局 release gate 或 App Store Connect 外部证据。

---

## 1. 范围门

- [ ] 当前版本的 1.0 范围已明确写入 [ios_release_master_plan.md](./ios_release_master_plan.md)
- [ ] 不属于 1.0 的功能已明确后置
- [ ] Apple-only 能力是否进入 1.0 已有明确结论
- [ ] Android 事项已降级，不再主导本轮优先级
- [ ] 后续任务都能解释“为什么直接服务于 iOS 上架”

---

## 2. 母版门

### 2.1 主导航

- [ ] Warehouse 首页视觉定版
- [ ] Schedule 首页视觉定版
- [ ] Thoughts 首页视觉定版
- [ ] Tab 栏层级、椭圆胶囊尺寸、玻璃材质、图标颜色稳定；选中态无黄色圈/背景块/光晕

### 2.2 顶部 / 底部浮层

- [ ] 返回按钮、圆形玻璃按钮、标题胶囊已统一
- [ ] 浮动胶囊、毛玻璃按钮、底部条的尺寸与材质合同稳定
- [ ] 不再出现同类控件多套尺寸和多套视觉语义

### 2.3 卡片与详情页

- [ ] Warehouse 卡片体系稳定
- [ ] Thoughts 卡片体系稳定
- [ ] 白板卡片壳层稳定
- [ ] 详情页标题、正文、辅助信息、底部操作区稳定

### 2.4 编辑器母版

- [ ] Markdown 默认渲染状态稳定
- [ ] 当前块编辑状态稳定
- [ ] 编辑前后字号、行高、间距不机械跳变
- [ ] 键盘上方工具栏在 iOS 母版下语义稳定

### 2.5 白板母版

- [ ] 头部结构稳定
- [ ] 卡片壳层稳定
- [ ] 点阵背景稳定
- [ ] 缩放 / 拖动 / 定位语义稳定

---

## 3. 功能门

### 3.1 Warehouse

- [ ] 分类胶囊切换正确
- [ ] 实体创建可用
- [ ] 实体编辑可用
- [ ] 保存后重新读取正确
- [ ] 卡片堆详情可用
- [ ] 未分类与沉淀链路正确

### 3.2 Schedule

- [ ] 当下首页可正常打开
- [ ] 周日期条可正常切换
- [ ] DayRecord 记录可提交
- [ ] 空内容关闭不落库
- [ ] Diary 编辑链路可提交与回读
- [ ] 规划详情 / 规划全景入口正确

### 3.3 Thoughts

- [ ] 想法首页可正常打开
- [ ] 想法详情可编辑与保存
- [ ] Markdown 块级编辑链路正确
- [ ] `@` 提及可用
- [ ] `@新建实体 -> 未分类` 可用
- [ ] 卡片堆打开正常

### 3.4 Whiteboard

- [ ] thought 白板可打开
- [ ] warehouse 白板可打开
- [ ] panorama 白板可打开
- [ ] 白板新增入口可用
- [ ] 白板拖拽可用
- [ ] 白板缩放可用
- [ ] 白板定位可用

### 3.5 Profile / 设置

- [ ] 导出可用
- [ ] 恢复可用
- [ ] 回收站可用
- [ ] 回望可打开
- [ ] 沉淀周期设置可保存
- [ ] 深色模式入口保持隐藏

---

## 4. 稳定性门

- [ ] 核心主链路无高概率崩溃
- [ ] 关键 async 操作有错误保护
- [ ] 关键页面无白屏
- [ ] 保存链路无静默丢数据
- [ ] modal 打开 / 关闭 / 返回合同一致
- [ ] 删除 / 恢复 / 沉淀语义正确
- [ ] iOS 真机 smoke 至少完成一轮

---

## 5. 工程门

- [ ] `npm run lint -- --quiet`
- [ ] `npm run validate:skills`
- [ ] `npm run audit:ios-master-surface`
- [ ] `npm run health:all`
- [ ] `npm run health:ios-release`
- [ ] `npm run audit:ios-release`
- [ ] `npx expo export --platform ios`
- [ ] 涉及跨平台改动时，`npx expo export --platform android`
- [ ] 涉及白板改动时，`npm run audit:whiteboard-contract`
- [ ] 涉及编辑器改动时，对应编辑器合同门通过

---

## 6. 发布门

### 6.1 App 元数据

- [ ] App 名称确定
- [ ] 副标题 / 简介确定
- [ ] 关键词确定
- [ ] 分类与年龄分级确定

### 6.2 视觉物料

- [ ] App Icon 定稿
- [ ] 启动图 / 启动画面定稿
- [ ] 发布材料清单已更新：`docs/release/app_store_release_materials.md`
- [ ] 截图证据清单已更新：`docs/release/app_store_screenshots_manifest.json`
- [ ] App Store 截图齐全
- [ ] 如需预览视频，已准备

### 6.3 权限与隐私

- [ ] 相册权限文案正确
- [ ] 相机权限文案正确
- [ ] 麦克风权限文案正确
- [ ] 日历 / 提醒事项权限文案正确
- [ ] 隐私政策与数据使用说明齐全

### 6.4 构建与提交

- [ ] iOS release / archive 路径已验证
- [ ] 版本号正确
- [ ] build number 正确
- [ ] 至少一版 TestFlight 包成功上传
- [ ] 审核说明已准备：`docs/release/app_store_review_notes.md`
- [ ] 测试账号或演示说明已准备
- [ ] 最终提审门通过：`npm run health:app-store-submission`

---

## 7. 阻断项定义

下面任一项存在，都属于阻断：

- 主导航任一主域无法稳定打开
- 保存后无法回读
- 核心编辑链路崩溃
- 白板主链路崩溃或不可用
- 删除 / 恢复语义错误
- App Store 必需权限文案缺失
- App Store Connect 截图、隐私问卷、审核备注或 TestFlight 上传状态未确认
- iOS release 构建链路不通

---

## 8. 本清单的使用方法

- 每一轮收尾都先过第 1 到第 5 节
- 准备提审时再过第 6 节
- 发现阻断项时，直接回写到当前 phase
- 不允许跳过清单直接声称“可以上架”
