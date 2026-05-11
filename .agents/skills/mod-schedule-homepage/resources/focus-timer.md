# 专注计时器 (FocusTimer)

> **定位**：全屏沉浸式专注工具 — 正计时/倒计时/番茄钟，关联行动自动打卡。
> **文件**：`src/features/Schedule/components/FocusTimer.js` + `src/features/Schedule/components/FocusTimerSetupView.js` + `src/features/Schedule/components/FocusWheelPicker.js`

## 三种计时模式

| 模式 | 设置阶段 | 计时阶段 |
|------|---------|---------|
| stopwatch（正计时） | 显示 ∞ 图标 | 已过时间，手动结束 |
| countdown（倒计时） | WheelPicker 选分钟 | 剩余时间，归零自动结束 |
| pomodoro（番茄钟） | 预设卡片（25+5×4 等） | work/rest 自动切换 |

## UI 合同

- 设置阶段使用浅色中性分段控件与时间面板；主动作按钮使用中性主文字色，禁止用大面积灵魂色做装饰。
- 设置阶段三种模式必须共用同一固定高度内容槽；切换正计时/倒计时/番茄钟不得改变底部弹层顶部位置或「专注」标题 Y 位。
- 倒计时设置只允许左侧数字滚轮承载选中高光；右侧「分钟」是普通单位文本，禁止把数字和单位一起包进大面板或单位胶囊。
- 灵魂色只允许出现在行动色点、当前行动/番茄预设的弱选中边界；运行态圆环使用系统白色高光材质，时间数字和说明文字保持中性色。
- 模式切换与关联行动选择必须复用 `SelectionPill` 的胶囊点亮动效，禁止恢复手写 Tab、下划线、独立 chip 阴影。
- 运行阶段使用真实 SVG 圆环进度，不使用边框旋转伪圆环；倒计时/番茄完整结束后自动保存并退出。
- 运行阶段圆环必须按整屏视觉中心略上方定位，顶部标题和底部控制不能参与挤压居中计算；圆环底座必须和底部暂停按钮同源，复用 `SelectionPillSurface state="selected"` 的白色材质与 selected shadow layers，不允许手写 `View + SHADOW.light` 或另一套阴影；激活弧线只用低透明石墨灰（`COLOR.textPrimary` 低 opacity）作轻进度提示，进度末端必须放置一个复用 `SelectionPillSurface` selected 材质与阴影的小白色浮动胶囊；禁止使用突兀彩色弧段、灰色阴影脏边、手写端点阴影或白色高光叠层。底部控制只做低强调浅色浮卡，禁止用大面积黑色按钮压过计时主体。
- 运行阶段不显示左上角关闭按钮；退出路径统一为先暂停再点「结束」。底部「暂停 / 继续 / 结束」必须复用 `SelectionPillSurface` 的 selected/inactive 胶囊材质和首页胶囊阴影层，禁止手写白卡阴影。
- 倒计时/番茄运行中只显示一个「暂停」主控件；暂停后才显示「继续」和中性弱化的「结束」，禁止红色放弃按钮常驻抢焦点。
- 倒计时运行态不显示「倒计时」或「剩余」这类冗余说明；圆环中心只显示时间。正计时可显示「已专注」，番茄钟可显示组数/专注休息阶段。
- 关联行动允许为空，且每次打开专注面板默认必须为空；用户主动点击行动胶囊后才绑定该行动，点击已选行动必须取消选中。未选行动时结束必须写入一条 `plan_id = NULL` 的纯专注 `focus_sessions`，计入当天总专注时长，但不触发行动打卡、实体量化或行动完成态。
- 当下标题旁沙漏胶囊显示当前日期 `focus_sessions` 总专注时长，格式固定为极简累计时长：不足 1 小时显示 `Nm`，整小时显示 `Nh`，超过 1 小时且有分钟显示 `NhMMm`（如 `5h10m`）；胶囊内数字略重、单位更小更轻，避免 `min` 长文本撑宽。横条补记的 `checkin` 记录和专注计时器记录必须统一计入，禁止写死静态占位或回退成 `HH:MM` 计时器读数。
- 非今天日期上下文标题（如 `5月4日`）旁也必须显示同一个沙漏总时长胶囊；历史日期胶囊只展示该日期汇总，不能误触发把新专注保存到今天。
- 番茄钟保存 `duration` 只累计 work 阶段秒数，`target_duration` 保存整套番茄 work 总目标（work × sets），不是当前单阶段目标。
- 保存动作必须幂等：自动结束、暂停后点「结束」、正计时完成都只能进入同一个 `saveAndClose` 保存入口，并由 `isSavingRef` 一类的保存锁防止快速连点或自动结束竞态写入重复 `focus_sessions`。
- 专注完成后进入记录页：保存成功后 `onComplete({ savedSession, action })` 传递结果给父组件。有关联行动时走 `handleActionRecord(action)` 进入 BioDetail 行动日记（写入 `action_moment`）；无关联行动时走 `handleDiaryPress()` 进入当天普通日记。记录日期使用 `savedSession.date`。`focus_sessions.note` 仅保留为未来扩展字段。

## 保存逻辑

```
saveFocusSession(actionId|null, durationSec, targetSec, mode, null, date?)
→ 写入 focus_sessions 表；未关联行动时 plan_id = NULL
→ actionId 存在时 onCheckIn(actionId, today, { source: 'focusTimer', ensureOnly: true }) 只补打卡
→ onComplete({ savedSession: saved, action: actionToSave }) 传递完成结果
→ resetAndClose() 关闭计时器 UI
→ 父组件根据 action 是否存在决定导航方向
```

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **最小 60 秒** | 不足 1 分钟不记录 focus_session | ← 防 0 秒垃圾数据 |
| 🔴 | **保存幂等** | `saveAndClose` 必须有保存锁；重复点击、自动结束和手动结束竞态不得写入重复记录 | ← 防长期数据污染 |
| 🔴 | **纯专注可保存** | 未关联行动时必须保存 `plan_id = NULL` 的专注记录，计入总时长；只有关联行动时才 ensure 打卡 | ← 防默认不选行动导致专注丢失 |
| 🔴 | **专注只确保打卡** | 专注结束后只允许 ensure 未打卡行动；已打卡行动必须保持完成态，禁止复用 toggle 语义反向取消 `habit_logs` 或删除 `checkin` 记录 | ← 防真实专注后误取消行动 |
| 🟡 | **灵魂色** | 主题色从 `getSoulAttribute(action.color_type).color` 获取 | ← 禁硬编码颜色 |
| 🟡 | **番茄钟累计** | 只累计 work 阶段秒数，rest 不计入 `totalWorkSecondsRef` | ← 统计偏差 |
| 🟡 | **无补录入口** | 历史投入只能在当下行动卡横向 scrub 补记/调整；专注面板禁止 `补录` / `retroactive` / `RetroactiveForm` | ← 避免双入口和 UI 分裂 |
