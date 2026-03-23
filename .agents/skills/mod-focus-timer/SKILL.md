---
name: mod-focus-timer
description: 涉及专注计时器修改时必须参照
---

# 专注计时器 (FocusTimer)

> **定位**：全屏沉浸式专注工具 — 正计时/倒计时/番茄钟/补录，关联行动自动打卡。
>
> **哲学锚点**：`product_philosophy.md` §3.5 零摩擦 — 「**做的时刻**零摩擦 1 秒完成，**看的时刻**有深度需要时间」

## 模块职责

- ✅ 四种计时模式：stopwatch / countdown / pomodoro / retroactive
- ✅ 关联行动选择（横滑 chip 列表）
- ✅ 自动打卡（saveFocusSession + onCheckIn）
- ✅ 感悟记录（完成后可选写一句话）
- ✅ 番茄钟多组管理（work/rest 自动切换）

## 组件树 (Component Tree)

### 设置阶段 (phase='setup')

```
常量:
  MINUTE_OPTIONS = [1, 5, 10, 15, ... 120]
  POMODORO_PRESETS = [
    { 经典: 25/5×4 }, { 长专注: 45/10×3 },
    { 深度: 60/15×2 }, { 短专注: 15/3×6 }
  ]

<Modal presentationStyle="pageSheet" animationType="slide">
  <View style={setupCard}>                                   ← 浅色卡片

    <View row>                                                ← Header
      <TouchableOpacity>[×]</TouchableOpacity>
      <Text>专注</Text>
    </View>

    <View style={modeTabs} row>                               ← 4 模式标签
      [正计时] [倒计时] [番茄钟] [补录]
      选中态: 下方 themeColor 横条
    </View>

    <View style={setupContent}>                               ← 模式切换内容区
      mode='countdown'   → <WheelPicker> + "分钟"
      mode='stopwatch'   → <Ionicons infinite/> + "自由计时"
      mode='pomodoro'    → <ScrollView horizontal>            ← 预设卡片横滑
                             {POMODORO_PRESETS}.map → <Card
                               border = isActive ? themeColor : gray
                               bg = isActive ? themeColor+'18' : transparent
                               内容: "25' × 4组 × 5' 休息 / 总计≈115 分钟"
                             />
      mode='retroactive' → <RetroactiveForm start/end WheelPicker />
    </View>

    <View style={actionSection}>                              ← 关联行动区
      <Text>• 关联行动</Text>
      <ScrollView horizontal>                                 ← 横滑 chip 列表
        {availableActions}.map → <TouchableOpacity style={actionChip}
          bg = isSelected ? soulColor+'20' : transparent
          border = isSelected ? soulColor : gray
          子元素: 色点(soulColor) + 行动名 + ✓(已打卡)
        />
      </ScrollView>
    </View>

    <TouchableOpacity style={startBtn} bg={themeColor}>       ← 底部按钮
      补录模式 → "保存补录"
      其他模式 → "开始专注"
    </TouchableOpacity>

  </View>
</Modal>
```

### 计时阶段 (phase='running')

```
<Modal presentationStyle="fullScreen" animationType="fade">
  <SafeAreaView style={runRoot} bg=dark>

    <View row>                                                ← Header
      <TouchableOpacity>[×]</TouchableOpacity>                  退出需确认(elapsed>0)
      <Text>{行动标题}</Text>
    </View>

    <View style={ringContainer}>                              ← 圆环进度
      <View ringBg />                                         ← 灰色底环
      <View ringProgress                                      ← 进度环
        borderColor = themeColor
        rotate = progress * 360 - 45 deg
      />
      <View ringCenter>                                        ← 居中时间
        <Text style={timeText} color={themeColor}>             ← MM:SS
          stopwatch → 已过时间
          countdown → 目标-已过
        </Text>
        <Text>                                                 ← 标签
          pomodoro → "第 N/M 组 · 专注/休息"
          stopwatch → "已专注"  |  countdown → "剩余"
        </Text>
      </View>
    </View>

    {showNoteInput && <View noteArea>                          ← 完成后感悟（条件渲染）
      <Text>"这段沉浸中，浮现了什么？"</Text>
      <TextInput maxLength=200 autoFocus />
      <Button>{有内容 ? "保存感悟并结束" : "跳过，直接结束"}</Button>
    </View>}

    {!showNoteInput && <View controls>                        ← 控制按钮状态机
      isRunning:           [暂停#FF9500] [完成#34C759(仅stopwatch)] [放弃#FF3B30]
      !isRunning && e==0:  [▶ 开始 (大圆按钮,themeColor)]
      !isRunning && e>0:   [继续(themeColor)] [完成#34C759] [放弃#FF3B30]
    </View>}

  </SafeAreaView>
</Modal>
```

## 操作映射 (Interaction Map)

### 设置阶段
- **[模式标签]**：切换 正计时/倒计时/番茄钟/补录，显示对应设置区
- **[滚轮选时]**：倒计时模式，更新 `targetMinutes`（5~120分钟）
- **[番茄预设卡片]**：选择 work/rest/sets 组合（经典25+5×4 / 长专注45+10×3 等）
- **[关联行动 chip]**：横滑选择，主题色跟随灵魂色变化
- **[开始专注]**：进入 running 阶段，启动 1s interval
- **[补录表单]**：填写 retroStart/retroEnd，点击「保存补录」直接存入

### 计时阶段
- **[暂停]**：清除 interval，保留已过秒数
- **[继续]**：重新启动 interval
- **[倒计时归零]**：自动停止 + Haptics.Success + 显示感悟输入
- **[番茄钟 work→rest]**：自动切换 + Haptics.Warning + 重置计时
- **[完成]**：正计时手动结束，显示感悟输入
- **[放弃]**：确认弹窗→ 不满 1 分钟不记录

### 保存逻辑
```
saveFocusSession(actionId, durationSec, targetSec, mode, note, date?)
→ 写入 focus_sessions 表
→ onCheckIn(actionId, today, minutes, 'min') 自动打卡
→ onComplete() 通知父组件刷新
```

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/FocusTimer.js` | 计时器主体（~646 行） |
| `Schedule/components/FocusTimer.styles.js` | 样式表 |
| `Schedule/components/FocusWheelPicker.js` | 滚轮时间选择器 |
| `Schedule/components/RetroactiveForm.js` | 补录时间表单 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **最小 60 秒** | 不足 1 分钟不记录 focus_session | ← 防止 0 秒垃圾数据 |
| 🟡 P1 | **灵魂色** | 主题色从 `getSoulAttribute(action.color_type).color` 获取 | ← 不硬编码颜色 |
| 🟡 P1 | **番茄钟累计** | 只累计 work 阶段秒数，rest 不计入 `totalWorkSecondsRef` | ← 统计偏差 |
| 🟡 P1 | **补录日期** | 允许选择过去日期，直接计算时长差值 | ← 补录需求 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 计时器在 ScheduleScreen 中的弹出 | `mod-schedule-homepage` |
| 打卡回调 `onCheckIn` | `mod-action-detail` |
| 涉及 UI 动画 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 不足 60 秒的 session 未被记录？
- [ ] 🟡 主题色跟随关联行动的灵魂色？
- [ ] 🟡 番茄钟 rest 时间未计入总工作秒数？
