# 实体详情页实现合同 (AddItemScreen / Stack / Farewell)

> 这是实体详情页的受保护合同。
> 除非用户明确提到“实体详情 / AddItem / 实体状态 / 实体小记 / 组合实体 / 告别 / 详情模板 / 封面图 / 实体属性”，否则不得修改本页相关代码或通过共享组件间接改变本页表现。

## 受保护文件清单

| 类型 | 文件 |
|------|------|
| 页面入口 | `src/features/Warehouse/screens/AddItemScreen.js` |
| 页面样式 | `src/features/Warehouse/screens/AddItemScreen.styles.js` |
| 页面弹窗协调 | `src/features/Warehouse/screens/AddItemScreenModals.js` |
| 控制器 | `src/features/Warehouse/hooks/useAddItemScreenController.js` |
| 生命周期 | `src/features/Warehouse/hooks/useItemLifecycle.js` |
| 小记 / 反向引用 | `src/features/Warehouse/hooks/useItemNotes.js` |
| 模板系统 | `src/features/Warehouse/hooks/useItemTemplate.js` |
| Picker / Calendar / Crop 状态 | `src/features/Warehouse/hooks/useItemModalPicker.js` |
| 身份区 | `src/features/Warehouse/components/ItemIdentitySection.js` |
| 状态区 | `src/features/Warehouse/components/StatusSection.js` |
| 详细信息区 | `src/features/Warehouse/components/ItemDetailsSection.js` |
| 属性网格 | `src/features/Warehouse/components/PropertyGrid.js` |
| 模板切换 | `src/features/Warehouse/components/TemplateSwitcher.js` |
| 自定义区块 | `src/features/Warehouse/components/CustomFieldBlock.js` |
| 冷静期 | `src/features/Warehouse/components/CoolingOffSection.js` |
| 小记区 | `src/features/Warehouse/components/ItemNotesSection.js` |
| 小记卡片 | `src/features/Warehouse/components/NotesList.js` |
| 行动记录 | `src/features/Warehouse/components/HabitLogsSection.js` |
| 迭代链 | `src/features/Warehouse/components/IterationLinksSection.js` |
| 组合轮播 | `src/features/Warehouse/components/StackChildrenCarousel.js` |
| 告别弹窗 | `src/features/Warehouse/components/FarewellModal.js` |
| 裁剪弹窗 | `src/features/Warehouse/components/ImageCropModal.js` |
| 分类选择 | `src/features/Warehouse/components/CategoryPickerModal.js` |

共享组件影响门禁：

- `ToolbarIconButton`、`InlineIconButton`、`InlineCreateAction`、`GlassCard`、`Bounceable`、`OptionPickerModal`、`CustomCalendarModal` 若被修改，必须检查实体详情页是否受影响。
- 修改共享视觉 token (`GLASS` / `SHADOW` / `PILL` / `FONT`) 时，必须回看实体详情截图或明确说明不会影响本页。
- 禁止为了其他页面“顺手”改实体详情文件。

## 改动门禁

修改实体详情页前必须先声明：

1. 本次用户明确要求改动实体详情页的哪一块。
2. 本次会修改哪些文件。
3. 本次不触碰哪些区块。
4. 本次不会改变保存、导航、告别、小记、组合实体链路，除非用户明确要求。

未满足以上 4 条，不得写代码。

## 页面根结构

```jsx
<View style={screenRoot}>
  <SafeAreaView edges={["top", "bottom"]}>
    <ScrollView keyboardShouldPersistTaps="handled">
      <InlineHeader />      // 随内容上滑离屏
      <GlassCard>
        <ItemIdentitySection />
        <StatusSection | AddStatusAction | StackChildrenCarousel />
        <ItemDetailsSection />
        <ItemNotesSection />
        <DeleteButton />
      </GlassCard>
    </ScrollView>
    <AddItemScreenModals />
  </SafeAreaView>
</View>
```

根样式合同：

| 元素 | 参数 |
|------|------|
| 页面背景 | `#F4F5F9` |
| Native header | `headerShown: false` |
| SafeArea | `edges={["top", "bottom"]}` |
| ScrollView | `keyboardShouldPersistTaps="handled"` |
| Scroll content | `paddingTop: 4`, `paddingBottom: 120` |
| 主卡 | `GlassCard`, `borderRadius: 20`, `marginHorizontal: 16`, `marginBottom: 20` |
| 主卡内容 | `paddingTop: 20`, `paddingBottom: 36` |

## 顶部工具行

实体详情的返回 / 编辑按钮不是画布级常驻控制，必须放在 `ScrollView` 内容顶部：

| 元素 | 合同 |
|------|------|
| 容器 | `height: 40`, `marginHorizontal: 16`, `marginBottom: 6`, 横向两端对齐 |
| 左按钮 | `ToolbarIconButton icon="chevron-back"`，点击 `navigation.goBack()` |
| 右按钮 | `ToolbarIconButton icon="create-outline"`；编辑态为 `checkmark` |
| 右按钮颜色 | 非编辑 `COLORS.primaryText`；编辑 `#0A84FF` |
| hitSlop | `{ top: 10, bottom: 10, left: 10, right: 10 }` |

禁止：

- 禁止使用 native 固定 header。
- 禁止使用 `position: absolute` 悬浮层。
- 禁止使用 `GlassAddButton`。
- 禁止让按钮停留在屏幕顶部；上滑时必须和内容一起离开屏幕。
- 顶部工具行与主白卡之间只保留轻间距，禁止大块空白缓冲区。

## 身份区

`ItemIdentitySection` 固定承载实体名称、短描述和封面图。

### 标题

| 参数 | 值 |
|------|----|
| 控件 | `TextInput` |
| placeholder | `输入实体名称` |
| fontSize | `32` |
| 对齐 | `textAlign: "center"` |
| 宽度 | `100%` |
| padding | `0`，水平 `20` |
| 颜色 | `theme.colors.primaryText` |
| onChange | 必须同步写入 `nameRef.current` 和 `setName(text)` |

### 短描述胶囊

| 参数 | 值 |
|------|----|
| placeholder | `一句短语描述...` |
| fontSize | `13` |
| padding | `vertical 7`, `horizontal 18` |
| minWidth | `100` |
| borderRadius | `999` |
| 背景 | 浅色 `rgba(255,255,255,0.82)`；深色 `rgba(255,255,255,0.08)` |
| 边界 | 浅色 `rgba(150,150,150,0.16)`；深色 `rgba(255,255,255,0.12)` |
| 阴影 | `SHADOW.medium` + 外层极弱 `shadowOpacity: 0.021` |

### 普通实体封面

| 参数 | 值 |
|------|----|
| 容器 | `marginHorizontal: 35`, `marginBottom: 32` |
| 比例 | `aspectRatio: 1` |
| 圆角 | `20` |
| 无图状态 | 虚线边框 `1.5`，浅底 `rgba(0,0,0,0.02)` |
| 占位文字 | `+` 为 32px；`上传照片` 为 15px |
| 有图状态 | `Image source={image}` 字符串，`contentFit="cover"` |
| 点击 | 调用 `handleAddImage()` → 选择图片 → `ImageCropModal` |

### 组合实体封面

| 参数 | 值 |
|------|----|
| 布局 | 2x2 `stackGrid` |
| 分割线 | `StyleSheet.hairlineWidth` |
| 子项有图 | `Image source={child.image}` 字符串 |
| 子项无图 | `LinearGradient` + `cube-outline` |
| 超过 4 个 | 右下角 `+N` badge |

禁止：

- 禁止把 `expo-image` 改成 `source={{ uri: path }}`。
- 禁止把封面裁剪流程绕过为直接保存临时 URI。
- 禁止在身份区加入额外业务入口。

## 实体状态区

普通实体显示；组合实体不显示。状态为 `null` 且编辑态时，只显示“添加实体状态”。

| 状态 | UI |
|------|----|
| `null` 非编辑 | 不渲染 |
| `null` 编辑 | `InlineCreateAction label="添加实体状态"`，点击设为 `正在使用` |
| 非 `null` | 渲染 `StatusSection` 三按钮 |
| Stack | 永不渲染实体状态 |

状态按钮视觉合同：

| 状态 | 背景 | 阴影 / 边界 | 字体 |
|------|------|-------------|------|
| 未选中 | 读取 `PILL.inactiveFill*` + `BlurView` | 读取 `PILL.inactiveBorder*`，L0/L1 极弱 | emoji `17`，label `11/500/#8E8E93` |
| 选中 | 读取 `PILL.selectedFill*` 白色软浮卡 | 读取 `PILL.selectedBorder*` + 黑色弥散阴影；实体状态按钮可因尺寸更大保留三层弥散实现 | emoji `17`，label `11/600/#1C1C1E` |

固定参数：

- 三按钮横排，`gap: 8`。
- 按钮行 `paddingVertical: 8`, `marginBottom: 4`, `overflow: "visible"`。
- Pressable 内容 `paddingVertical: 12`。
- 视觉质感必须与仓库 / 想法页 `DraggablePillRow` 的普通选中态同源：选中白色软浮卡 + 三层黑色弥散阴影，未选中极淡体块 + 柔和边界。
- 状态说明文案：`13px`, `#8E8E93`, `textAlign: center`, `fontStyle: italic`, `minHeight: 18`。
- 清空状态只在编辑模式显示 `InlineIconButton icon="close-circle-outline"`。

状态功能合同：

| 点击 | 行为 |
|------|------|
| `正在使用` | 直接设为 `正在使用` |
| `冷落期` | 设为 `冷落期`，若无“开始落灰”则注入日期属性 |
| `告别` | 不直接切换，打开 `FarewellModal` |
| 再点当前状态 | 无操作 |

禁止：

- 禁止改成裸文字、硬边框分段控件或普通按钮。
- 禁止使用 `700+` 字重。
- 禁止把“告别”做成直接保存状态。

## 组合内容轮播

仅 `isStack=true` 渲染 `StackChildrenCarousel`。

| 参数 | 值 |
|------|----|
| 卡片尺寸 | `90 x 90` |
| 图片圆角 | `14` |
| 间距 | `ItemSeparator width: 14` |
| FlatList | horizontal，隐藏滚动条，`snapToInterval: 104`, `decelerationRate="fast"` |
| 阴影 | 三层弥散：`0.06*0.3 / 0.06*0.4 / 0.06` |
| 边界 | `GLASS.borderColor`, `GLASS.borderBottomColor` |
| 标题 | `11px`, `#1C1C1E`, `letterSpacing: 0.2`, 居中，1 行 |

交互合同：

- 点击子实体：`navigation.push("AddItem", { item: child, onSave: handleUpdateChild, onDelete })`。
- 长按子实体：弹出确认，仅“从组合中移除”，不是删除实体。
- 子实体状态变为 `告别` 后，必须从当前组合 UI 中 `.filter()` 移除。
- `handleUpdateChild` 必须持久化 `updateItemDB(updatedChild)`。

禁止：

- 禁止 `navigation.navigate("AddItem")` 造成同路由串页。
- 禁止把“移除组合”实现为软删除实体。
- 禁止组合实体显示实体状态、详细信息属性网格。

## 详细信息区

普通实体显示；组合实体不显示。

结构：

```jsx
<DisclosureRow title="详细信息" />
{expanded && (
  <TemplateSwitcher />       // 仅编辑 + status !== "待购买"
  <PropertyGrid />           // status !== "待购买"
  <CustomFieldBlock[] />
  <InlineCreateAction />     // 仅编辑
  <CoolingOffSection />      // status === "待购买"
  <IterationLinksSection />
)}
```

固定合同：

- 容器：`paddingHorizontal: 12`, `paddingBottom: 6`, `paddingTop: 0`。
- 标题：必须走 `DisclosureRow`，标题样式复用 `styles.sectionHeading`。
- 展开动画：`toggleBasicInfo()` 必须使用 `LayoutAnimation.Presets.easeInEaseOut`。
- Android LayoutAnimation 只能通过 `enableLayoutAnimationExperimental()` 共享 helper 开启。

## 属性网格

`PropertyGrid` 管理 `basicProperties`。

| 元素 | 合同 |
|------|------|
| 容器 | row wrap，`justifyContent: space-between`, `paddingLeft: 8` |
| 单项 | `width: "48%"`, `marginBottom: 20` |
| 标签 | `13px #666`，编辑态点击可重命名 |
| 删除标签按钮 | 编辑态显示 `InlineIconButton icon="close-circle"` |
| 日期值 | 有值 `FONT.h3`；无值 `FONT.body/400/#8E8E93` |
| 数字 / 价格 / 文本值 | `20px #1C1C1E` |
| 价格前缀 | `¥`，20px |
| 添加数据项 | 编辑态显示 `InlineCreateAction label="添加数据项"` |

新增数据项合同：

| 类型 | 行为 |
|------|------|
| 日期 | 输入 label 后添加 `{ type: "date" }` |
| 价格 | 全实体只允许一个 price；若已有则 Alert |
| 数字 | 输入 label 后添加 `{ type: "number" }` |
| 文本 | 输入 label 后添加 `{ type: "text" }` |

禁止：

- 禁止绕过 `openPicker` 另写弹窗。
- 禁止多个价格项。
- 禁止删除按钮用自造 icon-only 组件。

## 模板切换

`TemplateSwitcher` 只在编辑态且 `status !== "待购买"` 显示。

视觉合同：

- 属于平面切换胶囊，不接入 `BlurView` / Inner Bevel。
- 使用 `PILL.height`、`PILL.radius`、`PILL.textSize`、`getFlatPillChrome()`。
- 选中态只允许普通 selected，不允许 spotlight 高光态。
- `ScrollView` horizontal，`contentContainerStyle: { paddingHorizontal: 25, gap: 12, paddingVertical: 10 }`。
- “新增模版”按钮高度等于 `PILL.height`，白底，虚线边框，`13/500/#8E8E93`。

功能合同：

- 点击当前激活模板 = 取消选中，回到“当前模板”。
- 切换模板必须保留已有字段值。
- 核心字段保留：`开始使用`，选中模板时还保留 / 注入 `价格`。
- 模板字段合并到 `basicProperties`。
- 模板自定义区块合并到 `customFields`。
- 新模板保存当前 `basicProperties` 和 `customFields` 结构。
- 长按模板删除，删除后刷新模板列表；若删除当前模板则回到“当前模板”。
- 水平滚动时必须用 `isScrollingRef` 防误触。

## 自定义区块

`CustomFieldBlock` 管理单个自定义字段区块。

| 元素 | 合同 |
|------|------|
| 容器 | `marginBottom: 15`, `borderBottomWidth: 1`, `paddingBottom: 5` |
| 标题 | `13px / 500 / secondaryText`, `marginBottom: 8` |
| 删除区块 | 编辑态显示 `InlineIconButton icon="close-circle"`，删除前 Alert |
| 标签容器 | row wrap，`gap: 8`, `marginBottom: 10` |
| 标签 | `paddingHorizontal: 12`, `paddingVertical: 6`, `borderRadius: 20`, `borderWidth: 1` |
| 选中标签 | `fontWeight: 600`，浅色 `#FFFDF5` |
| 新增标签 | 编辑态显示 `+ 添加`，虚线语义 |
| 文本输入 | `fontSize: 15`, `padding: 10`, `borderRadius: 20`, `minHeight: 60`, multiline |

功能合同：

- `presetTags` + 当前字段 tags 合并去重显示。
- 点击标签切换选中。
- 编辑态长按标签可删除，并同步模板库。
- 新建标签自动补 `#` 前缀。
- 添加区块入口只能走 `InlineCreateAction label="添加自定义区块"`。

## 冷静期

仅 `status === "待购买"` 时显示。

| 元素 | 合同 |
|------|------|
| 开关标题 | `开启冷静期?`, `15/500/#333` |
| Switch | false `#E0E0E0`, true `#007AFF` |
| 默认开启 | 若无日期，默认 `7` 天 |
| 快捷天数 | `3 / 7 / 30` |
| 选中天数 | 黑底白字，`15/600` |
| 未选中天数 | `#F4F5F9` 底，`15/400/#333` |
| 提示 | `将在 {coolingOffDate} 解锁购买提醒` |

## 实体小记区

`ItemNotesSection` 在 `status === "待购买"` 时不渲染。

结构顺序固定：

1. `SectionHeaderRow title="实体小记"` + 右侧 `InlineIconButton add-circle-outline`。
2. `HabitLogsSection`。
3. `NotesList`。
4. `被提及` 区块。

禁止：

- 禁止把实体小记同步到想法首页。
- 禁止把实体小记生成独立白板节点。
- 禁止无 backlink 时渲染空标题。

## 实体小记卡片

`NotesList` 是实体内部的“私属记忆摘要”，不是长文阅读卡。

| 元素 | 字号 / 行高 / 字重 | 颜色 |
|------|-------------------|------|
| 标题 | `13 / 18 / 600` | `#1C1C1E` |
| 日期 | `13 / 18 / 500` + `tabular-nums` | `#8E8E93` |
| 正文预览 | `13 / 21 / 500` | `READING.body.color (#2C2C2E)` |
| 自动 badge | `10 / 14 / 500` | `#8E8E93` |

卡片视觉：

- `paddingHorizontal: 14`, `paddingVertical: 12`。
- `borderRadius: 20`。
- `borderWidth: 1`, `borderColor: #EEE`。
- `shadowOpacity: 0.05`, `shadowRadius: 2`, `elevation: 1`。
- 正文最多 3 行。
- 图片缩略图 `60 x 60`, `borderRadius: 8`, 横向滚动。
- 空状态文案：`留白，也是一种记录`，走 `HOME_TEXT.caption`。

## 行动记录区

`HabitLogsSection` 仅当 `habitDetails.length > 0` 渲染。

| 元素 | 合同 |
|------|------|
| 容器 | `borderRadius: 20`, `marginBottom: 14`, `borderWidth: 1` |
| 头部 | `padding: 14`, fitness icon |
| 标题 | `15/600` |
| meta | `13px` |
| 展开卡 | `borderRadius: 20`, `padding: 12` |
| 时间线 | `borderLeftWidth: 1.5`, 最多显示最近 30 条 |
| log date | `13px`, width `80` |
| value chip | `13/600`, 圆角 8 |

功能合同：

- 点击头部折叠 / 展开全部行动记录。
- 点击单个行动摘要只展开该行动。
- 超过 30 条显示“仅显示最近 30 条记录”。

## 被提及区块

`mentionedDiaries.filter(source_type === "thought")` 后渲染。

| 元素 | 合同 |
|------|------|
| 标题 | `SectionHeaderRow title="被提及"` |
| 卡片背景 | `rgba(0,122,255,0.05)` |
| 边界 | `rgba(0,122,255,0.15)` hairline |
| 圆角 | `20` |
| 图标 | `💭`, 15px |
| 标题 | `13px #1C1C1E`, 1 行 |
| 内容 | `13px #8E8E93`, lineHeight 18, 2 行 |
| 来源 | `11px #8E8E93` |

功能合同：

- 点击跳转 `BioDetail`，传 `readOnly: true`。
- 显示内容时必须移除 `@xxx` 文本。
- 数据仍在 `thoughts` 表，实体详情只读引用。

## 迭代链区

`IterationLinksSection` 仅有 predecessor 或 successor 时渲染。

| 元素 | 合同 |
|------|------|
| 容器 | `paddingHorizontal: 20`, `marginBottom: 10` |
| 卡片 | `backgroundColor: #F4F5F9`, `borderRadius: 20`, `padding: 12` |
| 缩略图 | `36 x 36`, `borderRadius: 8` |
| 标签 | `11px #8E8E93` |
| 标题 | `15/600/#1C1C1E`, 1 行 |

功能合同：

- 前任点击：`navigation.push("AddItem", { item: predecessor, categoryTitle: "前任", onSave, onDelete })`。
- 继任点击：`navigation.push("AddItem", { item: successor, categoryTitle: "继任", onSave, onDelete })`。
- 禁止使用 `navigate`，避免同路由详情串页。

## 删除实体

仅 `item && isBasicInfoEditing` 时显示。

| 元素 | 合同 |
|------|------|
| 按钮 | `Bounceable` |
| 文案 | `删除实体` |
| 容器 | `alignItems: center`, `padding: 15` |
| 文字 | `15px`, `COLORS.delete (#D4A5A5)` |

功能合同：

- 点击必须 Alert 二次确认。
- 确认后调用 `onDelete`，再 `navigation.goBack()`。
- 禁止非编辑态显示删除入口。

## 弹窗协调

`AddItemScreenModals` 只负责组合弹窗，不持有业务状态。

| 弹窗 | 触发 | 合同 |
|------|------|------|
| `OptionPickerModal` | 添加数据项 / 添加区块 / 模板 | 由 `pickerConfig` 驱动，禁止业务层新造 Picker |
| `ImageCropModal` | 选择封面图后 | 裁剪确认后必须通过 `persistImageUri(croppedUri, "item")` 写入 app documentDirectory，再 `setImage(permanentPath)` |
| `CategoryPickerModal` | 分类选择 | 选中后 `setSelectedCategory(categoryId)`、关闭弹窗、`setStatus("正在使用")` |
| `CustomCalendarModal` | 日期属性 | `title="选择日期"`，三列年/月/日滚轮，`onDateSelect("YYYY-MM-DD")` 回写当前属性 |
| `FarewellModal` | 点击告别 | 仅通过生命周期 hook 确认告别 / 告别并迭代 |

图片保存铁律：

- 裁剪后的临时 URI 必须通过 `@shared/utils/persistImageUris.persistImageUri` 复制到 app documentDirectory，禁止在页面里重复拼 `FileSystem.documentDirectory`。
- 文件存在才允许 `setImage(permanentPath)`。
- 失败只能记录错误，不得写入无效路径。
- 读取已有实体时必须兼容 `image` / `image_uri` / `imageUri`，但 DB 真相字段是 `items.image`。
- `updateItem` 对未传入图片字段的调用必须保留 DB 现有 `image`；只有显式传入 `image: null` 才代表清除封面。

## 保存生命周期

`saveData()` 是唯一页面保存出口。

保存字段：

```js
{
  id,
  title,
  subtitle,
  image,
  date,
  price,
  status,
  biography,
  customFields,
  basicProperties,
  purchaseReason: "",
  expectedValue: "",
  purchaseTags: [],
  expectedTags: [],
  cooling_off_date,
  categoryId,
  isStack,
  children,
  _deletedChildIds,
}
```

保存铁律：

- `name` 为空时不保存，返回 `null`。
- `isSavingRef` 必须防止双重保存。
- `beforeRemove` 必须触发 `saveData()`。
- `onSave` 必须负责 DB 写入；若返回 id，必须回填 `newItem.id`。
- 组合实体保存时必须带 `children` 和 `_deletedChildIds`。
- 状态、图片、字段、分类必须通过 ref 读取当前值，避免闭包旧值。
- 保存已有实体时不得因为调用方字段不完整而把照片覆盖为空；数据库层必须防御 partial update。

## 告别生命周期

点击状态 `告别` 只打开 `FarewellModal`。

### 仅告别

```txt
setStatus("告别")
statusRef.current = "告别"
注入 basicProperties: 告别日期 = today
saveData()
若有反思/图片 → addItemLog(type="farewell")
关闭 FarewellModal
StackActions.pop(1)
setTimeout(50ms) → navigate("Museum")
```

### 告别并迭代

```txt
setStatus("告别")
statusRef.current = "告别"
注入 告别日期
saveData()
若有反思/图片 → addItemLog(type="farewell")
iterateItem(savedId, categoryId)
关闭 FarewellModal
StackActions.pop(1)
setTimeout(50ms) → navigate("Museum")
```

铁律：

- React state 异步，告别前必须同步写 `statusRef.current` 和 `basicPropertiesRef.current`。
- 失败时必须 Alert，不允许静默丢失。
- 跨 Tab 告别必须先 pop 再 navigate。

## 实体小记写入流程

```txt
insertItem(item)       ← 首次创建时：biography[] → insertThought + createLink，只允许迁移一次
updateItem(item)       ← 后续保存：biography 字段永远是 []，不再处理
goToAddBio/goToEditBio ← 运行时增删小记：insertThought/updateThought/deleteNode + manual link
```

小记来源合并：

| 来源 | source |
|------|--------|
| 本地 biography 临时项 | `user` |
| item_logs 自动日志 | `auto` |
| manual link 关联 thought | `thought` / `diary` |
| mention backlink | `thought` / `diary` |

规则：

- 所有小记按 date 倒序。
- 按 id 去重。
- `goToAddBio` 中若 `newBioItem.id` 已存在，必须 update，不得再次 insert。
- `onSave` 必须返回 thoughtId，保持 `useBioEditor.liveIdRef`。
- 创建小记后必须 `createManualLink(thoughtId, "thought", item.id, "item")`。
- 小记内容中的 @ 提及必须 `syncMentionLinks`。
- 删除 thought 小记必须 `deleteNode`。
- 删除 auto 小记必须 `deleteItemLog`。

## 数据模型

```txt
items:
  id, title, subtitle, category_id, status, template_type
  image, custom_fields, basic_properties, notes
  purchase_date, farewell_date, cooling_off_date
  parent_id / stack relation

thoughts:
  实体小记正文

links:
  link_origin='manual'  → 实体小记
  link_origin='mention' → @ 提及

item_logs:
  auto 行动日志 / farewell 反思

detail_templates / field_templates:
  详情模板和区块标签模板
```

## 普通实体与组合实体差异

| 区块 | 普通实体 | 组合实体 |
|------|----------|----------|
| 顶部工具行 | 显示 | 显示 |
| 名称 / 短描述 | 显示 | 显示 |
| 封面 | 单图上传 | 2x2 stack 预览，可自定义封面 |
| 实体状态 | 显示 | 不显示 |
| 组合内容轮播 | 不显示 | 显示 |
| 详细信息 | 显示 | 不显示 |
| 实体小记 | 显示 | 显示 |
| 删除实体 | 编辑态显示 | 编辑态显示 |

## 未分类实体生命周期

| 触发 | 行为 |
|------|------|
| 设置页选择回收周期 | AsyncStorage `uncategorized_sediment_days` = `0`/`7`/`15`/`30`/`90` |
| 实体进入未分类 | 写入 `uncategorized_since = Date.now()` |
| 未分类实体超过 N 天仍未归类 | 自动软删除，直接进入回收站 |
| 进入回收站后恢复 | `deleted_at = NULL` 且刷新 `uncategorized_since` |

铁律：这里不再是“沉淀隐藏”。未分类到期 = 自动进回收站，但仍保留 30 天恢复窗口。

## 禁止修改清单

未获得用户明确授权时，禁止：

- 改页面背景色、主卡圆角、主卡间距。
- 改顶部工具行固定/悬浮/毛玻璃化。
- 改身份区标题字号和封面比例。
- 改实体状态按钮三态结构、阴影、字重上限。
- 改普通实体 / 组合实体的显示差异。
- 改小记卡片字号、来源合并、排序、去重。
- 改“实体小记不进入想法首页 / 不生成白板节点”的边界。
- 改告别后跳转旧物博物馆的链路。
- 改 `beforeRemove` 自动保存。
- 改 `navigation.push("AddItem")` 为 `navigate`。
- 改图片 `source={path}` 字符串格式。
- 改共享组件导致本页按钮、胶囊、主卡、icon-only 控件视觉漂移。

## 铁律（实体详情专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **受保护页面门禁** | 未明确提及实体详情页时，不得修改受保护文件或通过共享组件改变本页表现 |
| 🔴 P0 | **图片 source 格式** | `source={path}` 字符串，禁止 `source={{ uri: path }}` |
| 🔴 P0 | **分类保存优先级** | `insertItem` 必须用 `item.categoryId !== undefined ? item.categoryId : categoryId` |
| 🔴 P0 | **biography 只迁移一次** | `insertItem` 完成迁移后，`updateItem` 永远不再处理 biography |
| 🔴 P0 | **Stack 子实体告别即剔除** | `handleUpdateChild` 必须 `.filter()` 而非仅 `.map()` |
| 🔴 P0 | **Stack 移除不是删除** | 从组合移除只清关系/从当前 children 移除，禁止软删除实体 |
| 🔴 P0 | **isSavingRef 并发锁** | 防止 beforeRemove + 手动告别双重保存竞态 |
| 🔴 P0 | **跨 Tab 告别导航** | `StackActions.pop(1)` 后 `setTimeout(() => navigate("Museum"), 50)` |
| 🔴 P0 | **顶部工具行随内容滚动** | 返回 / 编辑按钮放在 ScrollView 顶部内联工具行，禁止 fixed header / absolute / GlassAddButton |
| 🔴 P0 | **小记不同步到想法页** | `ThoughtsScreen` 必须过滤 `note_type='item_note'` |
| 🔴 P0 | **被提及只读** | `BacklinksSection` 只读查询，禁止在实体详情内编辑原始想法 |
| 🟡 P1 | **实体状态按钮合同** | 未选中灰玻璃体块 / 选中白色浮卡，字重最高 600 |
| 🟡 P1 | **实体小记预览字号** | 小记卡片正文预览走 `13/21/500`，禁止回退到正文级 15 |
| 🟡 P1 | **模板切换保留核心** | 切换时保留 title/image/notes 和已填写字段值 |
| 🟡 P1 | **白板坐标顺序** | `ensureSubcategoryGroups()` → `ensureItemBoardPositions()` |
| 🟡 P1 | **被提及条件渲染** | 无 backlink 时整个 Section 不渲染 |

## 修改前核查清单

- [ ] 用户是否明确要求修改实体详情页？
- [ ] 是否列出了本次会改的受保护文件？
- [ ] 是否声明了不改保存 / 告别 / 小记 / 组合实体链路？
- [ ] 是否检查共享组件/token 修改会不会影响实体详情？
- [ ] 是否保持普通实体和组合实体差异？
- [ ] 是否保持 `source={path}` 字符串格式？
- [ ] 是否保持 `beforeRemove` 自动保存？
- [ ] 是否保持 `navigation.push("AddItem")`？
- [ ] 是否更新本 skill？
