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
- 灵魂色只允许出现在行动色点、当前行动/番茄预设的弱选中边界、运行态进度表达；时间数字和说明文字保持中性色。
- 模式切换与关联行动选择必须复用 `SelectionPill` 的胶囊点亮动效，禁止恢复手写 Tab、下划线、独立 chip 阴影。

## 保存逻辑

```
saveFocusSession(actionId, durationSec, targetSec, mode, note, date?)
→ 写入 focus_sessions 表
→ onCheckIn(actionId, today, minutes, 'min') 自动打卡
→ onComplete() 通知父组件刷新
```

## 铁律

| 级 | 铁律 | 约束 | 来源 |
|----|------|------|------|
| 🔴 | **最小 60 秒** | 不足 1 分钟不记录 focus_session | ← 防 0 秒垃圾数据 |
| 🟡 | **灵魂色** | 主题色从 `getSoulAttribute(action.color_type).color` 获取 | ← 禁硬编码颜色 |
| 🟡 | **番茄钟累计** | 只累计 work 阶段秒数，rest 不计入 `totalWorkSecondsRef` | ← 统计偏差 |
| 🟡 | **无补录入口** | 历史投入只能在当下行动卡横向 scrub 补记/调整；专注面板禁止 `补录` / `retroactive` / `RetroactiveForm` | ← 避免双入口和 UI 分裂 |
