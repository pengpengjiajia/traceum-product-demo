---
name: mod-action-detail
description: 涉及行动详情弹窗或行动编辑功能修改时必须参照
---

# 行动详情 (ActionDetailModal)

> **定位**：单个行动的全属性编辑面板 — 频率、时间、灵魂色、关联实体、打卡日历。
>
> **哲学锚点**：`product_philosophy.md` §3.3 根 — 「根是被**发现的**，不是被填写的」

## 模块职责

- ✅ 行动标题编辑（inline + blur 保存）
- ✅ 频率设定（每日/每周N次/每月N次/自定义天数）
- ✅ 量化单位（次/分钟/自定义）
- ✅ 定时时间段设定（开始-结束时间 WheelPicker）
- ✅ 灵魂色选择 (ColorLabelPicker)
- ✅ 关联实体管理（habit_items 表连接 Museum 实体）
- ✅ 创建模式 vs 编辑模式

## 组件树 (Component Tree)

```
<Modal presentationStyle="pageSheet" animationType="slide">
  <View style={container}>

    <View style={header} row>                                  ← 顶部导航
      <TouchableOpacity>[∨ chevron-down]</TouchableOpacity>    ← 下拉关闭
      <TouchableOpacity style={badgeBtn}                       ← 灵魂色胶囊
        bg = soulColor+'15', border = soulColor+'30'
        内容: ✦ {soulLabel} · 行动 ∨
        点击 → setShowColorPicker(true)
      />
      !isCreateMode → <TouchableOpacity>[⋯]</TouchableOpacity>  ← 更多(ActionSheet)
       isCreateMode → <TouchableOpacity>[保存]</TouchableOpacity> ← 创建模式
    </View>

    <ScrollView>
      <View style={card} borderRadius=16>                      ← ⛔ 一卡到底

        === 标题区 ===
        isEditing → <TextInput autoFocus onBlur=save />
        !isEditing → <Text onPress=编辑>{title}</Text>

        === 面包屑（关联项目） ===
        <TouchableOpacity row>
          🏁 {parentProject.title || "关联个人项目"} >
          点击 → ContextPicker(mode='context')
        </TouchableOpacity>

        {habit._visionTitle && <Text>                          ← 根源路径
          🎯 {vision} → 📂 {project} → {action}
        </Text>}

        === 时间安排 Block ===
        <View style={detailBlock}>
          [📅 日期] → 展开: 开始/截止日期选择
          [⏱ 时间] → WheelPicker: HH:MM start/end
          [🔄 频率] → 展开: [待办|每日|每周|间隔] segment
            weekly → 星期选择器 [日|一|二|三|四|五|六]
            interval → TextInput "每 N 天一次"
          [📍 地点] → Alert.prompt 输入
        </View>

        === 行动属性 Block ===
        <View style={detailBlock}>
          [😊 单位] → ActionSheet: [次|km|h|min|页|自定义]
          [🏁 次数] → 只读, 绿色 (calculateTotalTimes)
          {totalHours>0 && [⏱ 累计投入] → 只读, 绿色}        ← 沉默哲学
          {streak>0 && [🔥 连续] → 只读, 绿色}               ← 沉默哲学
        </View>

        === 关联实体 Section ===
        <View>
          <Text>关联实体</Text> + <Ionicons add-circle/>        ← 点击→ContextPicker(mode='item')
          {linkedItems}.map → <View row>
            封面缩略图 + 实体名 + 📏单位 + >
            展开→ 单位选择器 [次|km|h|min|页|自定义]
          </View>
        </View>

      </View>  ← 一卡到底结束
    </ScrollView>

    === 浮动 Modal 层 ===
    <CustomCalendarModal start_date />                         ← 日期选择器
    <CustomCalendarModal end_date />
    <Modal transparent>                                        ← 时间选择器
      <WheelPicker HH /> : <WheelPicker MM />
      [设置开始] [设置结束] tabs
    </Modal>
    <ContextPicker mode={pickerMode} />                        ← 上下文/实体选择器
    <ColorLabelPicker />                                       ← 灵魂色选择器

  </View>
</Modal>
```

## 操作映射 (Interaction Map)

### 顶部区域
- **[∨ 下拉关闭]**：向下拖拽关闭 Modal（pageSheet 手势）
- **[✦ 默认·行动 ∨]**：分类选择器，点击切换行动类型/灵魂色，触发 `onUpdate()`
- **[⋯ 更多]**：编辑模式显示，弹出 ActionSheet 执行完结/归档/删除/同步 Apple 日历
- **[保存]**：`isCreateMode=true` 时替代 ⋯ 按钮，校验表单，调用 `onSave()` 写入数据库并关闭

### 标题与面包屑
- **[标题文字]**：点击进入 inline 编辑，`blur/submit` 时自动保存 `handleSaveTitle()`
- **[项目子标题 P xxx >]**：点击切换关联项目
- **[面包屑路径]**：显示完整层级 `🎯目标 → 📁项目 → 行动`，点击任一节点打开 `ContextPicker` 重新归属，触发 `updatePlanParent()`

### 属性列表（竖向逐行）
- **[📅 日期]**：点击展开日期范围选择器，设定行动的有效期
- **[⏱ 时间]**：点击展开 WheelPicker 选择开始/结束时间 → `handleSaveTime()`；设为空则是非定时行动
- **[🔄 频率]**：点击展开频率选择 daily/weekly/monthly/custom → `updatePlanFrequency()`
- **[📍 地点]**：点击设置行动地点
- **[😊 单位]**：点击选择量化单位（次/分钟/自定义）→ `updatePlanUnit()`
- **[🏁 次数 / ⏱ 累计投入]**：只读统计，绿色高亮显示，有值才显示（沉默哲学）

### 关联实体区
- **[⊕ 按钮]**：打开 `ContextPicker(mode='item')` 选择 Museum 实体，创建 `habit_items` 连接
- **[实体卡片]**：点击跳转到对应实体详情

### 滚动可见区（打卡/统计/危险区）
- **[打卡日历 M/T/W...]**：打卡记录日历视图，点击某天查看/修改
- **[打卡按钮]**：非量化直接 `executeCheckIn()`；量化则打开输入弹窗
- **[🗑️ 删除该行动]**：仅编辑模式，触发 `onDelete(id)` 并处理级联删除

## 关键文件

| 文件 | 职责 |
|------|------|
| `Schedule/components/ActionDetailModal.js` | 弹窗主体（~760 行） |
| `Schedule/components/ActionDetailModal.styles.js` | 样式表 |
| `Schedule/hooks/useActionDetail.js` | 状态逻辑 hook（所有 handler 抽取在此） |
| `shared/components/shared/ColorLabelPicker.js` | 灵魂色选择器 |
| `shared/components/shared/ContextPicker.js` | 上下文选择器（项目/实体） |

## 四象限行动类型模型

> 时间和频率是**正交**的两个维度，由独立 Switch 控制。

| 时间开关 | 频率开关 | 行动性质 | 示例 |
|----------|----------|----------|------|
| ✅ 开 | ✅ 开 | **定时习惯** — 出现在潮汐流时间线 + 需要打卡 | 每天 7:00 跑步 |
| ✅ 开 | ❌ 关 | **定时待办** — 出现在时间线，一次性任务 | 下午 3 点开会 |
| ❌ 关 | ✅ 开 | **不定时习惯** — 不出现在时间线，但需要打卡 | 每天读书（时间不固定）|
| ❌ 关 | ❌ 关 | **纯待办** — 不出现在时间线，不重复 | 买牛奶 |

**UI 规则**：
- Switch 关闭 → 行内显示 `未设定`（`#C7C7CC`），不可点击
- Switch 开启 → 展开选择器，值显示为蓝色可点击
- 创建模式默认：**两个开关都关闭**（最轻量的纯待办）
- 编辑模式：根据 `start_time` 和 `frequency_type` 自动判断开关初始状态
- 关闭开关时同步清空数据库对应字段（`start_time=null` / `frequency_type='none'`）

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **灵魂色一致性** | header 胶囊和左色条使用同一 `getSoulAttribute(colorType)`，不硬编码 | ← 多次用错纯色 |
| 🟡 P1 | **一卡到底** | 所有章节在同一张白卡内，用 `divider` 分割，不拆多卡 | ← borderRadius:24 设计规范 |
| 🟡 P1 | **pageSheet Modal** | `presentationStyle="pageSheet"`，圆角顶部 | ← iOS 标准 |
| 🟡 P1 | **创建/编辑双态** | `isCreateMode=true` 时 header 显示「保存」替代「⋯」 | ← 创建模式缺保存按钮 |
| 🟡 P1 | **频率-单位联动** | 修改频率时同步 `updatePlanFrequency` + `updatePlanUnit` | ← 切频率后单位残留 |
| 🟡 P1 | **沉默哲学** | 累计投入/连续天数/完成率 **有值才显示**，零不展示 | ← product_philosophy 零展示 |
| 🟡 P1 | **四象限开关** | 时间和频率由独立 Switch 控制，互不耦合；创建默认双关 | ← 开关设计规范 |

## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 修改规划首页弹窗编排 | `mod-schedule-homepage` |
| 修改行动打卡/频率逻辑 | `mod-tidal-flow` |
| 涉及灵魂色/UI 样式 | `sys-ui-design` |
| 涉及关联实体 | `mod-warehouse` |

## 核查清单

- [ ] 🔴 灵魂色用了 `getSoulAttribute` 而非硬编码？
- [ ] 🟡 所有内容在同一张卡内（一卡到底）？
- [ ] 🟡 零值字段（累计投入/连续天数）隐藏而非显示 0？
- [ ] 🟡 创建模式 header 显示「保存」？
- [ ] 🟡 时间/频率 Switch 独立控制，互不耦合？
- [ ] 🟡 创建模式两个开关默认关？编辑模式自动检测？
