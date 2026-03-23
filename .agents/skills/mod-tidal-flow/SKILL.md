---
name: mod-tidal-flow
description: 涉及潮汐流行动列表、意识指针、或当下页面行动渲染时必须参照
---

# 潮汐流 (TidalFlow)

> **定位**：当下页的核心行动渲染区块 — 不只是「你今天做了什么」，还回答「你今天在成为谁」。
>
> **哲学锚点**：`product_philosophy.md` §3.4 四层感知 — 「陪你走完从**被活过去**到**被看见了**的那段路」
>
> 📖 详细设计哲学与技术约束见 `TidalFlowSection.js` 文件头部 docblock。

## 组件树 (Component Tree)

### 当下页 (DaseinView → TidalFlowSection)

```
常量:
  BAR_INSET = 18                   ← actionRow.paddingVertical(14) + bar.marginVertical(4)
  POINTER_PADDING = 24px           ← 指针可延伸的缓冲区域
  Ma(gap) = 2 + 8·log₂(gap+1)     ← 间距压缩公式, cap 32px

<ScrollView vertical>
  === [DaseinView 主容器] ===

  <DawnHeader>                                                 ← 晨曦区（Header）
    [当下 ▾]                                                    点击切换到「朝向」视角
    [⏳ 专注] [📖 日记] [+] [⚙️]                                工具按钮行
  </DawnHeader>

  <TimeRiver                                                   ← 时间河流嵌入
    streamData / focusDailyData / moodDailyData / lifeTextureData
    onDayPress → 切换 selectedDate
    → 详见 mod-time-river 组件树
  />

  <View position=relative, overflow=visible>                   ← 行动容器（⛔ 必须 relative）

    === Layer 1: 行动卡片（底层）===
    {sortedActions}.map → <TidalEnergyRow                      ← 按 start_time 排序
      onLayout → 记录 {y, h} → layoutMapRef                      布局测量
      间距 = Ma(gapMinutes)                                       动态间距
    >
      <View row padding={14}>                                  ← actionRow
        <View col w=50>                                        ← 左侧时间列
          <Text>{start_time}</Text>
          <Text>{duration}m</Text>
        </View>
        <View w=4 marginVertical=4                             ← 灵魂色竖条
          bg={getSoulAttribute(color_type).color}                 ⛔ 不硬编码
          h = percent(logged / target)                            能量填充
        />
        <View col flex=1>                                      ← 右侧信息
          <Text>{action.title}</Text>
          <Text>{🎯 project.title}</Text>
        </View>
        → 左滑: 暴露快捷打卡/取消按钮
        → 点击: 打开 ActionDetailModal
      </View>
    </TidalEnergyRow>

    === Layer 2: 横向时间指针（覆盖层，所有日期）===
    <Animated.View                                             ← ⛔ 必须在行动容器内部
      position = absolute
      top = pointerY (Animated.Value)
      left = 0, right = 0
      zIndex = 100   
    >
      <View row alignItems=center>
        <View 圆点                                              ← 聚光灯 glow（无外环）
          w=8 h=8 borderRadius=4
          bg=gold, shadowColor=gold
        />
        <View flex=1 h=1 bg=gold />                            ← 金色横线
        <View 时间药丸 paddingH=8 paddingV=4 borderRadius=12>   ← 右端
          <Text>{nowStr 或 dragTimeStr}</Text>
        </View>
      </View>
    </Animated.View>

    指针定位函数:
      timeToY(mins)        → 行动内线性插值, 间隙Ma压缩, 行动前/后钳位色条边缘
      yToTimeMins(y)       → 逆映射（拖拽用）
      getPointerBounds()   → {minY, maxY} = 行动区域 ± POINTER_PADDING

    今天 vs 其他天:
      今天:  top=timeToY(nowMins), 松手→弹回+MomentBubble, 点击→打开日记
      其他天: top=固定在第一个行动顶部, 松手→仅弹回, 点击→无操作

    色条对齐公式:
      色条顶部 = layout.y + BAR_INSET = 开始时间
      色条底部 = layout.y + layout.height - BAR_INSET = 结束时间

  </View>

  <MomentBubble />                                             ← 指针松手后的气泡
  
  {isDusk && <Text>黄昏终章：今天，什么留下了？</Text>}           ← 点击打开日记

  <LinkedThoughtsSection>                                       ← 最近沉思 + 白板缩略图
    <WhiteboardPreview cards={...} onPress={...} />
  </LinkedThoughtsSection>

</ScrollView>
```

#### 自动定位 vs 拖拽边界

| | 自动定位 (`timeToY`) | 拖拽边界 (`getPointerBounds`) |
|---|---|---|
| 行动前 | 钳位到色条顶部（不延伸） | 延伸 -POINTER_PADDING |
| 行动后 | 钳位到色条底部（不延伸） | 延伸 +POINTER_PADDING |
| 意义 | 指针不会溢出到白板区 | 拖拽时有柔和的缓冲感 |

#### 实现函数

| 函数 | 入 → 出 | 用途 |
|------|---------|------|
| `timeToY(mins)` | 分钟 → Y(px) | 行动内线性插值；间隙 Ma 压缩；行动前/后延伸到 padding |
| `yToTimeMins(y)` | Y(px) → 分钟 | 拖拽时精确逆映射，含 padding 区 0:00~23:59 外推 |
| `getPointerBounds()` | → {minY, maxY} | 拖拽边界含 ±POINTER_PADDING(24px)，防卡边 |
| `findZoneForMins(mins)` | 分钟 → zoneId | 边界穿越触觉反馈判定 |

#### 边界与边缘案例

| 场景 | 行为 |
|------|------|
| 当前时间 < 第一个行动开始 | 指针钳位在色条顶部，不延伸 |
| 当前时间 > 最后行动结束 | 指针钳位在色条底部，不溢出到白板区 |
| 行动间隙 0 分钟 | Ma spacing = 2px，指针快速穿越 |
| 行动间隙 120+ 分钟 | Ma spacing cap 32px + 标注，指针仍快速穿越 |
| 拖拽超出 padding | 钳位到 bounds.minY / bounds.maxY |
| 拖拽时间显示 | `yToTimeMins` 实时逆映射，rAF 节流 |
| 非今天指针 | 固定在第一个行动顶部，可拖拽探索时间线 |

## 操作映射 (Interaction Map)

### Header 与全局工具
- **[标题「当下」]**：点击切换到「朝向」视角（按愿景分组），`toggle viewMode`
- **[⏳ 专注]**：点击打开专注计时器
- **[📖 日记]**：点击打开沉思日记面板（BottomSheet + DiarySheetContent）
- **[+]**：快速添加新行动
- **[⚙️ 设置]**：点击触发堆选择器（Pile Picker）更换灵感堆

### 定时行动卡片 (TidalEnergyRow)
- **[点击卡片任意处]**：打开 ActionDetailModal 编辑行动详情
- **[左滑卡片]**：暴露快捷打卡/取消按钮
- **[点击能量条空白处]**：打开打卡完成度选择器（`DurationPickerModal`）

### 意识指针 (NowPointerOverlay)
- **[上下拖拽指针]**：指针跟手移动，时间实时更新 (`PanResponder`)，所有日期都可拖
- **[拖过行动边界]**：轻触觉反馈 `selectionAsync`（所有日期）
- **[松手 (拖拽后)]**：`Animated.spring` 弹回；今天弹出 `MomentBubble`，其他天仅弹回
- **[直接点击 (未拖拽)]**：今天打开日记 `onDiaryPress()`，其他天无操作
- **[渲染条件]**：`pointerY !== null`（所有日期，只要有定时行动）

### 行动过滤（四象限模型）
> 参见 `mod-action-detail` §四象限行动类型模型

- **时间线（TidalEnergyRow）仅渲染 `start_time` 非空的行动**
- `timeEnabled=false` 的行动（纯待办 / 不定时习惯）不出现在时间河流中
- 不定时习惯仍然出现在打卡列表中（只是不占时间线位置）


### 终章反馈区
- **[黄昏终章文字]**：当且仅当 `isDusk=true`。点击打开日记。

## 間 (Ma) — 动态间距公式

```
spacing = 2 + 8 · log₂(gap + 1)    // 对数感知，cap 32px
0min → 2px | 30min → ~18px | 60min → ~24px | 120min+ → 32px
```

这也是「间隙飞快流动」的实现：行动间隙在视觉上被压缩，
一个 2 小时的空闲只占 32px，而一个 1 小时的行动可能占 60px+。

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/TidalFlowSection.js` | 主体（含 timeToY/yToTimeMins/指针系统） |
| `Schedule/components/TidalEnergyRow.js` | 单个行动卡片行 |
| `Schedule/components/MomentBubble.js` | 指针松手后的气泡 |
| `Schedule/components/DaseinView.js` | 父容器，传入行动数据 |
| `Schedule/components/DaseinView.styles.js` | 所有样式定义 |
| `Schedule/components/DawnHeader.js` | 晨曦区域 |
| `Schedule/components/LinkedThoughtsSection.js` | 关联想法 + 白板缩略图 |
| `Schedule/components/DiarySheetContent.js` | 日记底部弹出内容 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **指针父容器** | 指针 `position: absolute` 必须在行动容器 `position: relative` **内部** | ← 指针放兄弟节点导致 top 偏移 |
| 🔴 P0 | **Ref-Sync** | PanResponder 回调中读 props/state 必须通过 ref 同步 | ← 闭包读到旧 state，指针跳位 |
| 🔴 P0 | **单一指针** | 禁止同时渲染多个指针实例 | ← 独立日记指针 + 浮动指针并存导致冲突 |
| 🟡 P1 | **灵魂色着色** | 使用 `getSoulAttribute(color_type).color`，不硬编码 | ← 多次直接写 `#FF9500` |
| 🟡 P1 | **指针方向** | 圆点在左，横线居中，时间药丸在右 | ← 曾放反导致视觉错乱 |
| 🟡 P1 | **POINTER_PADDING** | = 24px，指针可在行动区域外延伸，防止卡边 | ← 指针手势无法触达第一个/最后一个行动边缘 |
| 🟡 P1 | **BAR_INSET 同步** | 修改 `actionRow.paddingVertical` 或 `bar.marginVertical` 后必须同步更新 `BAR_INSET=18` | ← 色条位置偏移 |
| 🟢 P2 | **能量条** | 背景填充宽度 = 当前记录分钟 / 目标分钟 | ← 百分比公式 |

## 已知优化方向

1. **布局测量批量化** — `onLayout` 单独触发 `setLayoutVersion` 导致多次 re-render，可用 rAF 批量
2. **指针动画化** — 当前离散跳位(每分钟)，可用 `Animated.timing` 平滑滑动
3. **拖拽 rAF 合并** — `pointerDragY.setValue` 仍同步，已足够流畅但可进一步优化

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改当下页整体编排 / 弹窗逻辑 | `mod-schedule-homepage` |
| 修改 TimeRiver 组件 | `mod-time-river` |
| 涉及拖拽手势（指针） | `sys-gesture-principles` |
| 涉及 UI 样式 | `sys-ui-design` |

## 核查清单

- [ ] 🔴 指针是行动容器的 absolute 子级（非兄弟节点）？
- [ ] 🔴 PanResponder 回调用 ref 而非闭包读 state？
- [ ] 🔴 只有一个指针实例？
- [ ] 🟡 行动卡片颜色用了 `getSoulAttribute` 而非硬编码？
- [ ] 🟡 修改 padding/margin 后同步更新 `BAR_INSET`？
