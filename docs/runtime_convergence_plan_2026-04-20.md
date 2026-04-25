# 减熵 App — 运行时收口方案（2026-04-20）

> 目标：把“文档、skill、共享组件、页面实现”重新收口到同一套真相源，避免继续出现“规范已更新，但运行时还停在旧实现”的漂移。
> 适用范围：当前仓库的共享视觉基元、活跃功能地图、legacy 出口、局部 feature 层手写材质。
> 依赖真相源：
>
> - [repo_truth_map.md](./repo_truth_map.md)
> - [active_feature_map.md](./active_feature_map.md)
> - [legacy_whitelist.md](./legacy_whitelist.md)
> - [product_philosophy.md](./product_philosophy.md)

---

## 1. 本轮要解决的不是“新功能”，而是运行时漂移

当前仓库已经有一套更清楚的产品与 UI 合同，但运行时仍残留 4 类漂移：

1. **文档说的是 A，代码还跑 B**
   - 例：skill 已说明 `GLASS_CONTROL` 是圆形毛玻璃与编辑栏唯一参数源，但部分运行时仍有局部硬编码。
2. **共享组件已收口，feature 层还手写一套**
   - 例：局部 `BlurView + wash + border` 仍散落在页面组件里。
3. **活跃功能和 legacy 功能边界不清**
   - 例：历史兼容词汇还会误导后续开发，以为它仍是产品主链路。
4. **“外观看起来接近”，但结构不可复用**
   - 例：同类毛玻璃、胶囊、头部按钮使用不同参数与不同组件骨架。

---

## 2. 本轮完成态

本轮不以“重跑一次 health:all”作为唯一目标，而以以下 4 个条件同时满足为完成：

- 活跃功能、legacy 白名单、产品哲学之间不再互相冲突
- 共享玻璃材质参数只保留一套真相源，局部 feature 不再复制一份
- 高频首页入口使用的胶囊 / 毛玻璃 / 裸图标按钮可以被清楚归类
- 改完后仍不破坏现有导航、数据写入、编辑语义

---

## 3. Phase 设计

## Phase 0 — 真相源建档

### 目标

把“当前活跃功能是什么、哪些只是 legacy 兼容”写成仓库级真相文档。

### 结果

- [x] `repo_truth_map.md`
- [x] `active_feature_map.md`
- [x] `legacy_whitelist.md`
- [x] `docs/README.md` 当前真相索引补齐

### 退出条件

- 活跃功能、历史快照、legacy 白名单三者可以分层阅读

---

## Phase 1 — skill / 产品文档对齐

### 目标

把活跃 skill 和产品文档中的旧实现名、错误实现名、误导性入口说明清掉。

### 结果

- [x] `sys-overview/SKILL.md` 旧兼容文件名修正
- [x] `product_philosophy.md` 中多处运行时实现名更新
- [x] 活跃文档与历史文档职责分层

### 退出条件

- 活跃 skill 不再把已移除实现当成当前主链路

---

## Phase 2 — 共享视觉基元收口

### 目标

把共享层的毛玻璃和悬浮控件重新收口到统一 token，减少“同一类控件各写一套”的情况。

### 范围

- `src/shared/components/ui/GlassEditBar.js`
- `src/shared/components/ui/GlassCard.js`
- `src/features/Schedule/components/DaseinGlassCard.js`
- 必要时同步 `src/shared/theme/designTokens.js`

### 执行原则

1. 先收共享层，再碰 feature 层
2. 不改交互语义，只改材质和真相源读取
3. 不为局部页面再发明第二套 blur / wash / rim 参数

### 当前状态

- [x] `GlassEditBar.js` 已改为按 `useWallpaper().isWallpaperDark` 读取 `GLASS_CONTROL`
- [x] `GlassCard.js` 已改为读取 `GLASS` light/dark token
- [x] `DaseinGlassCard.js` 已回到 `GLASS` token，不再复制独立的 `25/40/wash/border` 参数

### 退出条件

- 同类毛玻璃控件不再出现“共享层一套、feature 层一套”的材质漂移

---

## Phase 3 — 高频胶囊链路收口

### 目标

把高频首页分类胶囊和其编辑态附属控件，重新收回共享合同。

### 范围

- `src/features/Warehouse/components/DraggablePill.js`
- `src/features/Warehouse/components/DraggablePillRow.js`
- `src/features/Warehouse/components/DraggablePillRow.styles.js`
- 其他直接复用这套分类胶囊合同的页面

### 重点

1. 平面胶囊继续保持平面，不误入玻璃结构
2. 编辑态角标、删除/改名入口不再手写不必要的玻璃实现
3. 文字、描边、选中态、spotlight 态继续由 `PILL` / `getFlatPillChrome()` 驱动

### 当前状态

- [x] 分类胶囊主结构继续保持平面合同
- [x] 编辑角标已从 feature 层手写 `BlurView` 收回 `InlineIconButton`
- [x] `StatusSection` 已改为读取共享 `GLASS` token，不再复制独立的 blur / rim / bevel 参数
- [ ] 仍需继续排查其他 feature 层局部手写材质

### 退出条件

- 胶囊主结构与编辑附属结构都能清楚落到共享合同

---

## Phase 4 — 文档和 skill 回写

### 目标

把本轮真正落地的运行时变化同步回 skill，避免下次继续按旧认知开发。

### 重点

- `eng-shared-components`
- `sys-ui-design/resources/material.md`
- 必要时补 `docs/README.md`

### 退出条件

- skill 说的合同，就是当前运行时实际的合同

---

## Phase 5 — 差异检查与下一阶段入口

### 目标

确认本轮没有留下新的漂移点，并把剩余问题压缩成下一轮清单。

### 最低证据

- `git diff --check` 针对本轮改动文件通过
- 关键词扫描不再出现新的旧参数孤岛
- 列出下一轮仍需处理的 feature 级局部手写材质

### 当前结果

- [x] `TidalTimelinePane` 空态 CTA 的暗色底色已改为共享 token
- [x] `WhiteboardCard` 的 BlurView 强度 / tint / 基础边界已改为读取共享 `GLASS`
- [x] `AppNavigator` 底部导航胶囊的 wash / bevel / rim light 已并回 `FLOATING_PILL`，且材质亮暗档只跟壁纸
- [x] `ThoughtCard.styles` 中堆卡片 / 想法卡片的 rim-light 常量已并回共享 token
- [x] `StackChildrenCarousel` / `AddItemScreen.styles` 中仓库局部轻边界已并回共享 token
- [x] `MarkdownToolbar` 已明确标注为“键盘系统 chrome 例外”，不纳入页面玻璃合同

### 当前保留的 BlurView 白名单

以下保留项属于当前明确允许的运行时结构，不应被误判为“残留旧材质”：

- `src/shared/components/ui/GlassAddButton.js`：圆形玻璃工具按钮真相源
- `src/shared/components/ui/GlassEditBar.js`：编辑态浮动操作栏真相源
- `src/shared/components/ui/FloatingGlassPill.js`：浮动玻璃胶囊真相源
- `src/shared/components/ui/GlassCard.js`：保留中的玻璃卡片基元，读取 `GLASS`
- `src/navigation/AppNavigator.js`：底部导航胶囊，读取 `FLOATING_PILL`
- `src/engines/whiteboard/cards/WhiteboardCard.js`：白板卡片局部变体，基础材质读取 `GLASS`
- `src/features/Warehouse/components/StatusSection.js`：局部悬浮态胶囊，基础材质读取共享 token
- `src/features/Schedule/components/DaseinGlassCard.js`：规划页玻璃卡片局部变体，读取 `GLASS`
- `src/engines/thought-template/MarkdownToolbar.js`：键盘系统 chrome 例外，不纳入页面玻璃合同

---

## 4. 本轮不做什么

为了避免又把健康化做成“顺手大重构”，本轮明确不做：

- 不做全仓 UI 改版
- 不做无边界的 TS 迁移
- 不重写页面交互语义
- 不把所有 `BlurView` 一次性替换掉
- 不碰与本轮真相源无关的数据链路

---

## 5. 当前执行顺序

按下面顺序继续推进：

1. 固化方案文档
2. 完成 Phase 2 的共享玻璃收口
3. 继续 Phase 3 的高频胶囊链路收口
4. 回写 skill
5. 做差异检查并输出剩余入口
