# 实体详情页实现合同 (AddItemScreen / Stack / Farewell)

> 这是实体详情页的受保护合同。
> 除非用户明确提到“实体详情 / AddItem / 实体状态 / 实体小记 / 组合实体 / 告别 / 详情模板 / 封面图 / 实体属性”，否则不得修改本页相关代码或通过共享组件间接改变本页表现。

## 封版保护

实体详情页已完成收尾，默认视为稳定模块。

- 后续开发若不是用户明确要求修复实体详情页，不得修改下方受保护文件清单。
- 仓库首页、旧物博物馆、想法、图谱、白板、目标、当下行动等模块的需求，不得“顺手”改实体详情页实现。
- 修改共享组件或共享 token 时，若可能影响实体详情页，必须在动手前声明影响面；无法证明无影响时，必须回看实体详情页或跑 `npm run audit:warehouse-detail`。
- 若确实需要改实体详情页，必须把本文件作为合同来源，并在最终说明中列出改动原因、触碰文件、验证命令。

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

- `ToolbarIconButton`、`InlineIconButton`、`InlineCreateAction`、`GlassCard`、`Bounceable`、`CustomCalendarModal` 若被修改，必须检查实体详情页是否受影响。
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
  <SafeAreaView edges={["left", "right"]}>
    <View style={{ paddingTop: insets.top }}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        keyboardShouldPersistTaps="handled"
      >
        <InlineHeader />      // 随内容上滑离屏
        <GlassCard>
          <ItemIdentitySection />
          <StatusSection | AddStatusAction | StackChildrenCarousel />
          <ItemDetailsSection />
          <ItemNotesSection />
          <DeleteButton />
        </GlassCard>
      </ScrollView>
    </View>
    <AddItemScreenModals />
  </SafeAreaView>
</View>
```

根样式合同：

| 元素 | 参数 |
|------|------|
| 页面背景 | `#F4F5F9` |
| Native header | `headerShown: false` |
| SafeArea | 只保留左右 `edges={["left", "right"]}`，禁止用上下 SafeArea 裁切内容 |
| ScrollView | `keyboardShouldPersistTaps="handled"`, `contentInsetAdjustmentBehavior="never"`, `automaticallyAdjustContentInsets={false}` |
| Top boundary | ScrollView 外层 `screenTopBoundary` 加 `paddingTop: insets.top` |
| Scroll content | `paddingTop: 12`, `paddingBottom: 28` |
| 主卡 | `GlassCard`, `borderRadius: 20`, `marginHorizontal: 16`, `marginBottom: 20` |
| 主卡内容 | 必须读取 `ENTITY_DETAIL_SPACING.cardTop/cardBottom`，当前为 `paddingTop: 32`, `paddingBottom: 22` |

边界合同：

- 实体详情页顶部必须保留 safe-area 边界，避免内联 header 或主卡滑到状态栏下。
- 底部不叠加 `insets.bottom` 形成硬边界，只保留轻收尾 padding，让内容自然靠近 Home 指示条。
- 禁止恢复 `edges={["top", "bottom"]}` 造成顶部灰条或底部灰色安全区硬截断。
- 主白卡高度由内容自然决定；禁止强行设置 `minHeight` 或负 `marginBottom` 拉长卡片，避免短内容下出现莫名底部空白。

### 实体详情间距规范

实体详情页间距必须以 `src/features/Warehouse/screens/AddItemScreen.styles.js` 的 `ENTITY_DETAIL_SPACING` 为单一来源，禁止在身份区、状态区、详细信息区继续新增散落 magic number。

| Token | 用途 | 当前值 |
|------|------|------|
| `cardTop` | 主白卡内容顶部到实体标题 | `32` |
| `cardBottom` | 主白卡自然收尾 | `22` |
| `sectionX` | 主卡内 section 横向内边距 | `16` |
| `sectionGap` | 身份/状态/详情等主 section 之间的纵向间距 | `24` |
| `sectionHeaderGap` | section 标题到内容 | `12` |
| `identityTitleLine` | 实体标题行高，防止大字号贴顶或高度塌陷 | `38` |
| `identityTitleBottom` | 实体标题到短描述 | `8` |
| `identityToMedia` | 身份文字块到封面图 | `18` |
| `mediaToNextSection` | 封面图到后续 section | `30` |

视觉判定：

- 实体标题不能贴住主白卡顶部；短标题、长标题、空封面和有封面状态都必须保留可感知呼吸。
- section 横向内容必须与状态区/详情区对齐，避免 `12/16/20/35` 混用导致左右节奏乱。
- 只允许内容自然撑高卡片；不要用 `minHeight`、负 margin 或额外底部空白模拟高度。

## 顶部工具行

实体详情的返回 / 编辑按钮不是画布级常驻控制，必须放在 `ScrollView` 内容顶部：

| 元素 | 合同 |
|------|------|
| 容器 | `height: 40`, `marginHorizontal: 16`, `marginBottom: 6`, 横向两端对齐 |
| 左按钮 | `ToolbarIconButton icon="chevron-back"`，点击 `navigation.goBack()` |
| 右按钮 | `ToolbarIconButton icon="create-outline"`；编辑态为 `checkmark` |
| 右按钮颜色 | 始终 `COLORS.primaryText`，禁止编辑态蓝色高亮 |
| 退出编辑 | 点击编辑态 `checkmark` 必须先 `await saveData()`，保存成功后再退出编辑态；不能只切换本地 UI |
| 顶部返回 | 必须先 `await saveData()` 再 `navigation.goBack()`，避免刚编辑完返回后首页拿旧数据 |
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
| lineHeight | `ENTITY_DETAIL_SPACING.identityTitleLine`，当前 `38` |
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
| onChange | 必须同步写入 `subtitleRef.current` 和 `setSubtitle(text)`，避免刚改短描述就点保存时读到旧值 |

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

裁剪手势合同：

- `ImageCropModal` 必须使用 `react-native-gesture-handler` + `react-native-reanimated` 的 UI 线程手势。
- 单指拖动与双指缩放必须拆分为独立手势；双指缩放必须按手指焦点补偿位移，避免图片在缩放时漂移。
- 禁止退回 `PanResponder` + JS `Animated.Value` 实现自由裁剪拖拽/缩放。
- 裁剪页顶部 `取消` / `完成` 是黑底上的可用文字按钮，必须保持白色亮态；只有真实禁用状态才允许降亮。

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
| `告别` | 渲染 `StatusSection` 三按钮但只读，不允许切换或清空 |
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
- 清空状态只在编辑模式且 `status !== "告别"` 时显示 `InlineIconButton icon="close-circle-outline"`。

状态功能合同：

| 点击 | 行为 |
|------|------|
| `正在使用` | 直接设为 `正在使用` |
| `冷落期` | 设为 `冷落期`，若无“开始落灰”则注入日期属性 |
| `告别` | 不直接切换，打开 `FarewellModal` |
| 已是 `告别` 后点击任意状态 | 无操作，禁止从告别实体改回其他状态 |
| 再点当前状态 | 无操作 |

禁止：

- 禁止改成裸文字、硬边框分段控件或普通按钮。
- 禁止使用 `700+` 字重。
- 禁止把“告别”做成直接保存状态。
- 禁止状态切换只调用 `setStatus()`；必须同步写 `statusRef.current`，避免快速点右上角保存时持久化旧状态。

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
- 标题：必须走 `DisclosureRow`，标题样式复用 `styles.sectionHeading`，点击时 `pressScaleTo={1}` 禁止缩放。
- 展开动画：`toggleBasicInfo()` 必须使用 `LayoutAnimation.Presets.easeInEaseOut`。
- Android LayoutAnimation 只能通过 `enableLayoutAnimationExperimental()` 共享 helper 开启。

## 属性网格

`PropertyGrid` 管理 `basicProperties`。新增数据项入口只暴露 `日期 / 价格 / 自定义`；历史 `number` 类型仍兼容渲染，但不再作为新增入口展示。

编辑态 / 内容态边界：

- 编辑态只编辑结构：显示字段 label、删除按钮、添加数据项入口；禁止显示或填写具体值。
- 非编辑态才显示 / 填写具体值（日期选择、价格输入、自定义文本输入）。
- 模板切换发生在编辑态，所以模板只决定字段结构，不携带或展示实体数据内容。
- 若当前选中了具体模板，编辑态新增 / 重命名 / 删除数据项必须同步写回该模板的 `detail_templates.info_fields`，并立即保存当前实体的 `basic_properties`；否则模板只是临时套用，不算真正保存。
- 非编辑态填写日期 / 价格 / 自定义文本值后，必须防抖自动保存当前实体；具体值只写入实体 `basic_properties.value`，禁止写回模板库。
- `saveData()` 不能每次保存都调用 `syncActiveTemplateInfoFields(basicPropertiesRef.current)`；模板结构写回只允许由明确的结构变更触发，并通过 `pendingTemplateStructureRef` / `flushTemplateStructureSync()` 等待未完成的结构同步。
- 默认日期字段统一命名为 `日期`；历史字段名 `开始日期` / `开始使用` 只能作为兼容输入，进入实体详情 / 模板切换 / 模板写回时必须归一化为 `日期`。
- `日期` 是全实体唯一的 canonical 日期字段；除生命周期字段外，`basicProperties` 中只能存在一个 `type='date'`。保存 `items.date` 时必须读取这个 canonical 日期，禁止把 `开始落灰` / `告别日期` 当成持有成本起算日期。
- `价格` 是全实体唯一的 canonical 价格字段；`basicProperties` 中只能存在一个 `type='price'`。保存 `items.price` 时必须读取这个唯一价格字段，用于后续回望持有成本统计。
- `价格` 的 `0` / `0.00` 是有效值，读取、展示、告别并更新和历史兼容补齐时都不得被 `|| ""` 当成空值清掉。
- `开始落灰`、`告别日期` 是生命周期系统字段，只能由状态切换 / 告别流程注入；用户不得通过“添加数据项”或重命名手动制造这些字段。
- `basicProperties` 的 setter 必须同步更新 `basicPropertiesRef.current`；退出编辑后保存读取 ref，禁止只靠 render 后的 `useEffect` 同步，否则刚输入完点勾会丢字段或值。
- 历史实体若 `basic_properties` 为空但 `items.date` / `items.price` 有值，进入详情时必须补齐 canonical `日期` / `价格` 兼容字段；禁止只补 `日期` 导致下一次保存把旧价格清空。
- 历史 `basic_properties` 字段缺失或重复 `id` 时，进入详情归一化必须补唯一 `id`；`PropertyGrid` 禁止用 `null/undefined` key 渲染多条数据项。
- 自动保存必须具备并发保护：若保存进行中又发生新的输入或结构变更，必须排队进行下一次保存，禁止直接复用旧 `inFlightSave` 导致后一次更改丢失。

| 元素 | 合同 |
|------|------|
| 容器 | row wrap，`justifyContent: space-between`, `alignItems: flex-start`, `paddingLeft: 8` |
| 单项 | `width: "48%"`, 非编辑态固定 `height: 48`, `marginBottom: 10` |
| 编辑态单项 | `height: 20`；字段项和“添加数据项”必须复用同一单元高度 |
| 标签行 | 固定 `height: 20`, `marginBottom: 2`, row center |
| 标签 | `FONT.caption / lineHeight 18 / #666`，编辑态点击可重命名 |
| 删除标签按钮 | 编辑态显示 `InlineIconButton icon="close-circle"` |
| 值行 | 固定 `height: 26`；日期 / 价格 / 自定义文本 / 历史数字必须共用同一 `valueRow`，禁止裸 `TextInput` 或各类型单独写高度 |
| 日期值 | 有值 `15px / lineHeight 21 / 600 / #1C1C1E`；无值 `15px / lineHeight 21 / 500 / #8E8E93`；`includeFontPadding: false` |
| 历史数字 / 价格 / 自定义文本值 | `15px / lineHeight 21 / 600 / #1C1C1E`, `padding: 0`, `includeFontPadding: false`, `textAlignVertical: center`；输入型值必须做 `translateY: -1` 基线补偿，保证价格/文本与日期值同一视觉基线 |
| 价格 / 历史数字光学补偿 | iOS `TextInput` 数字字形视觉偏矮，价格 / 历史数字输入允许在同一值行内使用 `16px / lineHeight 22`，只用于补偿字面高度，禁止扩大行高或影响自定义文本 |
| 价格值 | 输入仍必须由单个透明文本 `TextInput` 承接键盘和保存，屏幕显示用同规格 `Text` 覆盖渲染 `0.00` / `value`，规避 iOS `TextInput` 数字字形偏矮；显示值不带 `¥/￥` 符号；输入清洗仍需兼容用户粘贴 `¥/￥` 并只保存数字；禁止拆成 `Text(¥)` + `TextInput`，否则基线会错位 |
| 添加数据项 | 编辑态显示 `InlineCreateAction label="添加数据项"`；系统 ActionSheet 只显示纯文本选项，不拼 emoji 图标；必须包在同样 `width: "48%"` 的单元里，高度 `20`，左对齐当前列，颜色使用次文字灰，禁止蓝色 |

新增数据项合同：

| 类型 | 行为 |
|------|------|
| 日期 | 只允许直接添加一个 canonical `{ label: "日期", type: "date" }`；若已存在则静默无操作；不得再弹输入名称 |
| 价格 | 只允许直接添加一个 canonical `{ label: "价格", type: "price" }`；若已有则静默无操作；不得再弹输入名称 |
| 自定义 | 输入 label 后添加 `{ type: "text" }` |

禁止：

- 禁止绕过 `openPicker` 另写弹窗。
- 禁止在 `ActionSheetIOS` 选项文案里拼 emoji 图标；简单系统选项保持纯文本。
- 禁止多个普通日期项；历史重复日期必须降级为普通文本字段（优先标为 `历史日期`）以保留值，但不得继续作为日期参与回望统计。
- 禁止多个价格项；历史重复价格必须降级为普通文本字段（优先标为 `历史价格`）以保留值，但不得继续作为价格参与回望统计。
- 禁止对重复添加 `日期` / `价格` 或点击已有 `日期` / `价格` 标签弹说明；这类点击必须静默无操作。
- 禁止把自定义字段命名为 `日期` / `价格` / `开始日期` / `开始使用`。
- 禁止手动添加或重命名出 `开始落灰` / `告别日期`；这些字段只由生命周期流程写入。
- 禁止删除按钮用自造 icon-only 组件。
- 禁止在属性网格内重新堆内联样式；新增类型必须复用固定标签行和值行，避免编辑态错位。
- 禁止编辑态渲染 `TextInput` / 日期值；模板结构编辑和数据内容填写必须分离。

## 模板切换

`TemplateSwitcher` 只在编辑态且 `status !== "待购买"` 显示。

视觉合同：

- 属于平面切换胶囊，不接入 `BlurView` / Inner Bevel。
- 使用 `PILL.height`、`PILL.radius`、`PILL.textSize`、`getFlatPillChrome()`。
- 选中态只允许普通 selected，不允许 spotlight 高光态。
- `ScrollView` horizontal，`contentContainerStyle: { paddingHorizontal: 25, gap: 12, paddingVertical: 10 }`。
- 禁止渲染“模板 / 模版”说明文字；模板区只显示一行胶囊。
- 胶囊顺序固定：`自定义`、内置详情模板、用户新增详情模板、`新增模板`。
- 内置详情模板只保留 `书籍`（`id='dt_book'`）；旧内置 `电子产品(dt_electronics)`、`服饰(dt_fashion)`、`dt_daily` 必须从读取层过滤并由迁移清理，禁止再显示。
- “自定义”是默认模式，不是模板记录；实体落库时必须写为 `items.detail_template_id = NULL`，不得在 `detail_templates` 中创建“自定义”模板。
- 右侧胶囊才是真实详情模板；选中态必须以 `detail_template_id` / template `id` 为准，禁止用模板名称或字段结构反推当前模板。
- 点击“自定义”只解除模板绑定，不重置字段；字段删除必须由用户显式删除。
- “新增模板”按钮高度等于 `PILL.height`，白底，虚线边框，`13/500/#8E8E93`。
- 点击“新增模板”使用 `@shared/services/platformDialogs.prompt` 系统输入；禁止自造输入弹窗或复用底部 sheet。

功能合同：

- 点击当前激活模板为无操作，禁止因为二次点击误清空字段。
- 切换模板只替换结构并立即保存实体：`basicProperties` 必须精确来自 `tpl.infoFields`，禁止额外注入 `价格` 或其它“核心字段”。
- 同名字段已有值可以留在 state 中，但编辑态不得展示；退出编辑态后才显示/填写数据内容。
- 模板自定义区块由 `tpl.customBlocks` 精确生成；仅同名已有内容可保留。
- 新模板只保存当前 `basicProperties` 和 `customFields` 的结构（label/type/title/presetTags），禁止保存 value/content 作为模板数据；模板创建成功后必须刷新模板列表并触发实体自动保存。
- 选中某模板后修改数据项结构（新增 / 重命名 / 删除）必须即时更新该模板并自动保存实体；值输入只自动保存实体，不写回模板。
- 选中模板后，数据项结构的真相源是当前模板的 `detail_templates.info_fields`；实体自己的 `basicProperties.value` 只保存该实体的值，禁止把模板字段值写进模板。
- 选中某模板后添加 / 删除自定义区块必须与数据项同级同步更新该模板的 `detail_templates.custom_blocks`；自定义区块正文 `content` 和当前实体勾选的 `tags` 仍只保存到实体 `items.custom_fields`，禁止污染模板默认数据。
- 选中模板后，自定义区块结构的真相源是当前模板的 `detail_templates.custom_blocks`；切换到其他实体再选该模板时必须出现相同区块结构。
- 模板结构持久化必须串行写入最新快照：`info_fields` 与 `custom_blocks` 任一方变更时，都要用当前 `detailTemplatesRef` 中最新的二者一起 `updateDetailTemplate`，避免数据项写回和自定义区块写回互相覆盖。
- `开始落灰`、`告别日期` 是实体生命周期字段，不属于详情模板结构；保存、告别、新增模板、模板写回时都不得写入 `detail_templates.info_fields`。
- `detail_templates.info_fields` 中普通日期和价格同样必须唯一：第一个普通 `date` 归一化为 `日期`，第一个 `price` 归一化为 `价格`，重复 date/price 降级为 text；生命周期字段直接过滤。
- `activeTemplateId` / `detailTemplates` / `customFields` 必须有 ref 真相源；模板选择后立刻点右上角勾保存或自动保存时，`saveData()` 必须读到刚套用的 `detailTemplateId`、`basicProperties` 和 `customFields`，禁止只靠 render 后的 `useEffect` 同步。
- 右上角勾保存、返回保存、模板切换自动保存都必须持久化 `detailTemplateId`；重新进入实体详情后必须按该 id 恢复模板选中态和对应数据项结构。
- 首页 `getCategoriesWithItems()` 是从仓库首页进入详情的水合入口，必须把 `basic_properties/custom_fields/detail_template_id` 转为 `basicProperties/customFields/detailTemplateId`；否则详情页会误判为新实体默认结构，只剩 `日期`。
- 任何入口传入 AddItem 的 `route.params.item` 若只有 `id/title/image/status` 等半截数据，AddItem 必须先 `getItem(id)` 补全 `basicProperties/customFields/detailTemplateId` 再展示；空 `basicProperties/customFields` 数组不能被当成完整详情 payload。`saveData()` 必须等待该水合 Promise 完成后才能写库；水合失败时禁止保存当前默认字段。禁止用半截 item 初始化详情页后保存，避免把完整实体覆盖成默认“日期”。
- 新模板名称必须 `trim()`；空名称不可保存；重名必须提示并阻止保存。
- 长按模板删除，删除后刷新模板列表；数据库层必须同时清空所有实体上的 `detail_template_id` 绑定，当前页若选中该模板则回到“自定义”并自动保存解除绑定。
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
- 真实模板选中时，添加 / 删除区块要同步写回当前模板 `custom_blocks`；正文输入和标签勾选只改当前实体，不作为模板结构写入。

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

容器固定 `paddingHorizontal: ENTITY_DETAIL_SPACING.sectionX`, `paddingTop: 6`, `paddingBottom: 4`。它必须与 `详细信息` 区块左边界一致，禁止手写 `12/14/16` 等散落缩进。空态时禁止在“留白，也是一种记录”下方继续堆叠大底部留白。

结构顺序固定：

1. `SectionHeaderRow title="实体小记"` + 右侧 `InlineIconButton add-circle-outline`。
2. `HabitLogsSection`。
3. `NotesList`：只显示本地临时 biography、`item_logs` 自动日志、`link_origin='manual'` 的手动小记。
4. `被提及` 区块：只显示 `link_origin='mention'` 的 @ 提及反链。

禁止：

- 禁止把实体小记同步到想法首页。
- 禁止把实体小记生成独立白板节点。
- 禁止把 @ 提及反链塞进 `combinedNotes` / `NotesList`，否则同一想法会同时出现在“实体小记”和“被提及”。
- 禁止无 backlink 时渲染空标题。

## 实体小记卡片

`NotesList` 是实体内部的“私属记忆摘要”，不是长文阅读卡。

key 合同：`NotesList` 禁止直接使用 `noteItem.id` 作为唯一 key。legacy biography / 临时小记可能没有 id，必须通过 `source:id`，并在 id 缺失时用 `source/date/title/content/index` 兜底生成稳定唯一 key，避免多个 `null` key 触发 LogBox。

编辑合同：实体小记本质上是一个 thought，只是通过 `link_origin='manual'` 归属到实体。旧版 `items.biography[]` 只允许作为迁移来源；如果 legacy biography 没有真实 thought id，进入编辑时必须按 `_legacyBioIndex/_legacyBioKey` 锁定单条记录，首次保存迁移成 `thought + manual link`，随后从 `biography[]` 删除该单条并持久化。禁止用 `b.id === updatedBioItem.id` 或 `b.id !== bioId` 处理 legacy 小记，因为多个 `undefined/null` id 会导致一改全改或一删全删。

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
- 空状态文案：`留白，也是一种记录`，走 `HOME_TEXT.caption`；容器 `paddingTop: 24`, `paddingBottom: 4`，避免主卡底部空白过大。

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

- 数据源只能是 `habit_items -> plans -> habit_logs`：`habit_items` 定义行动与实体关联，`habit_logs` 定义每次完成记录，禁止从 `item_logs` 或通用 `links` 推断行动记录。
- 查询行动记录时必须过滤 `plans.deleted_at IS NULL`；软删除行动不再显示，但不得删除对应 `habit_items` / `habit_logs` 历史数据。
- 点击头部折叠 / 展开全部行动记录。
- 点击单个行动摘要只展开该行动。
- 超过 30 条显示“仅显示最近 30 条记录”。

## 被提及区块

`mentionedDiaries.filter(source_type === "thought")` 后渲染；若同一 thought 已经有 `link_origin='manual'`，它属于实体小记，必须从被提及结果中过滤掉。

| 元素 | 合同 |
|------|------|
| 标题 | `SectionHeaderRow title="被提及"` |
| 卡片视觉 | 必须与 `NotesList` 实体小记卡一致：白底、`#EEE` 轻边界、`borderRadius: 20`、`shadowOpacity: 0.05`、`shadowRadius: 2` |
| 标题 | `13 / 18 / 600 / #1C1C1E`，1 行 |
| 日期 | `HOME_TEXT.caption / #8E8E93 / tabular-nums` |
| 内容 | `13 / 21 / 500 / READING.body.color`，最多 3 行 |

功能合同：

- 点击跳转 `BioDetail`，传 `readOnly: true`。
- `BioDetail` 必须真正执行只读：正文 `contenteditable=false`，自动保存直接返回，不能通过被提及入口修改原想法。
- 显示内容时必须移除 `@xxx` 文本。
- 数据仍在 `thoughts` 表，实体详情只读引用。
- 禁止在被提及卡片引入蓝色背景、蓝色边框、蓝色箭头、额外 emoji 图标或“来自「想法」”来源行；它和实体小记卡只通过分区标题区分。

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

- predecessor 用户侧显示为「旧物」，点击：`navigation.push("AddItem", { item: predecessor, categoryTitle: "旧物", onSave, onDelete })`。
- successor 用户侧显示为「接替」，点击：`navigation.push("AddItem", { item: successor, categoryTitle: "接替", onSave, onDelete })`。
- 禁止使用「继任」作为用户可见标签，也禁止为接替实体自动追加 `（继任）` 标题后缀；实体标题保持真实物品名，接替语义由关系表达。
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

`AddItemScreenModals` 只负责组合弹窗，不持有业务状态。单行输入 / 简单选项选择不再渲染业务自造底部 sheet，统一走 `@shared/services/platformDialogs`。

| 弹窗 | 触发 | 合同 |
|------|------|------|
| `platformDialogs.showActionSheetWithOptions` | 添加数据项 / 添加区块选项 | iOS 走系统 `ActionSheetIOS`；fallback 由共享平台宿主负责 |
| `platformDialogs.prompt` | 新增详情模板 / 新建区块 / 命名数据项 | iOS 走系统 `Alert.prompt`；输入必须 `trim()`，空名称不保存 |
| `ImageCropModal` | 选择封面图后 | 裁剪确认后必须通过 `persistImageUri(croppedUri, "item")` 写入 app documentDirectory，再 `setImage(permanentPath)` |
| `CategoryPickerModal` | 分类选择 | 选中后 `setSelectedCategory(categoryId)`、关闭弹窗、`setStatus("正在使用")` |
| `CustomCalendarModal` | 日期属性 | `title="选择日期"`，三列年/月/日滚轮，`onDateSelect("YYYY-MM-DD")` 回写当前属性 |
| `FarewellModal` | 点击告别 | 仅通过生命周期 hook 确认告别 / 告别并更新 |

`FarewellModal` 按钮合同：

- 必须同时显示「告别并更新」和「仅告别」。
- 「告别并更新」不得用 `item?.id` 等 route 参数条件隐藏；生命周期 hook 会先 `saveData()` 获取真实 id，失败时由 hook `Alert`。
- 「告别并更新」是主动作，黑底白字；「仅告别」是次动作，浅灰底。

图片保存铁律：

- 裁剪后的临时 URI 必须通过 `@shared/utils/persistImageUris.persistImageUri` 复制到 app documentDirectory，禁止在页面里重复拼 `FileSystem.documentDirectory`。
- 文件存在才允许调用控制器返回的 `setImage(permanentPath)`；该 setter 必须同步更新 `imageRef.current` 并触发即时自动保存，禁止只更新 React 本地 state。
- 封面图 setter 若 `saveDataRef.current` 可用，必须直接调用保存；`scheduleImmediateAutoSave()` 只能作为保存函数尚未就绪时的回退，避免页面快速返回时 timer 被卸载清理后首页先刷新旧封面。
- 失败只能记录错误，不得写入无效路径。
- 读取已有实体时必须兼容 `image` / `image_uri` / `imageUri`，但 DB 真相字段是 `items.image`。
- `updateItem` 对未传入图片字段的调用必须保留 DB 现有 `image`；只有显式传入 `image: null` 才代表清除封面。
- 仓库首页实体卡片的 `EntityCoverImage` 必须在 `source` 变化时清空失败态，并对同一 `source` 的瞬时解码失败做有限重试；禁止一次 `onError` 后永久显示占位，导致详情页已保存封面但首页延迟到重挂载才显示。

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
- `beforeRemove` 只做兜底 `void saveData()`；native-stack 下禁止 `preventDefault()` 后异步 dispatch 原 action，否则会触发 “screen was removed natively” 警告。
- `onSave` 必须负责 DB 写入；若返回 id，必须回填 `newItem.id`。
- 若详情页由非首页入口打开导致 `onSave` 缺失，已有实体保存必须 fallback 到 `updateItemDB(newItem)`，禁止出现“返回 id 但未写库”的假保存。
- `saveData()` 遇到并发保存时必须返回并等待当前 in-flight promise，禁止直接返回旧 id；否则点勾保存未完成又返回首页会丢失刚新增的数据项。
- 首次保存新实体后必须把返回 id 写入 `savedItemIdRef`，同一详情页后续保存必须 update 同一实体，禁止因为 `route.params.item` 仍为空而重复 insert 或丢结构。
- 组合实体保存时必须带 `children` 和 `_deletedChildIds`。
- 状态、图片、短描述、字段、分类、冷静期（`cooling_off_date`）必须通过 ref 读取当前值，避免闭包旧值。
- 封面图上传后，详情页和首页卡片共用 `items.image`；裁剪确认后必须先写 `imageRef.current` 再自动保存，避免详情页显示本地图、首页仍读到旧 DB 空图。
- `biography` 也必须走同步 setter 更新 `biographyRef.current`；实体小记迁移或删除后，外层 `saveData()` 不能再用旧 `biography[]` 覆盖数据库。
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

### 告别并更新

```txt
setStatus("告别")
statusRef.current = "告别"
注入 告别日期
saveData()
若有反思/图片 → addItemLog(type="farewell")
iterateItem(savedId, categoryId, undefined, {
  basicProperties: basicPropertiesRef.current,
  customFields: customFieldsRef.current,
  detailTemplateId: activeTemplateIdRef.current === CUSTOM_DETAIL_MODE ? null : activeTemplateIdRef.current,
})
旧物必须保留当前 ref 快照里的全部 basicProperties/customFields/detailTemplateId，只额外补齐 basicProperties: 告别日期 = today
禁止 iterateItem 重新读取旧 DB 快照后覆盖原实体详情；DB 读值只能作为无快照时的 fallback
接替实体继承旧物的数据项/自定义区块结构，但不继承具体 value/content；日期可自动填 today
新实体 title 默认沿用真实物品名，不追加（继任）
links 写入 source=旧物、target=接替实体、link_origin='system'
关闭 FarewellModal
StackActions.pop(1)
setTimeout(50ms) → navigate("Museum")
```

铁律：

- React state 异步，告别前必须同步写 `statusRef.current` 和 `basicPropertiesRef.current`。
- `iterateItem` 必须在同一 transaction 内完成旧物更新、接替实体创建、system link 写入；任一步失败不得留下半条迭代链。
- 旧物详情数据是数据生命周期红线：告别并更新不得丢失原实体已保存或当前页面 ref 中的任何数据项值、模板绑定、自定义区块内容。
- `iterateItem` 的生命周期归一化必须和详情页同源：普通日期 canonical label 只能是 `日期`；历史 `开始日期` / `开始使用` 只能兼容读入并归一化为 `日期`，禁止在告别并更新后把继任实体写回旧 label。
- `getItemIterationLinks()` 必须返回完整实体记录并经过 `mapItemRecord()` 水合；禁止只查询 `id/title/image/status` 后直接传给 AddItem，否则点击“旧物/接替”会丢失详情字段显示。
- 从“旧物/接替”卡片进入 AddItem 时，即使传入对象已被历史代码裁剪，页面也必须二次 `getItem(id)` 水合，并且所有自动保存、返回保存、右上角保存都必须等待水合完成；水合失败时宁可不保存，也不能把默认结构写回旧物。
- 失败时必须 Alert，不允许静默丢失。
- 跨 Tab 告别必须先 pop 再 navigate。

## 实体小记写入流程

```txt
insertItem(item)       ← 首次创建时：biography[] → insertThought + createLink，只允许迁移一次，落库 biography 为 []
updateItem(item)       ← 后续保存：默认保留已有 legacy biography；只有调用方显式传 biography 时才更新，禁止无条件清空
goToAddBio/goToEditBio ← 运行时增删小记：insertThought/updateThought/deleteNode + manual link
```

小记来源合并：

| 来源 | source |
|------|--------|
| 本地 biography 临时项 | `user` |
| item_logs 自动日志 | `auto` |
| manual link 关联 thought | `thought` / `diary` |
| mention backlink | 不进入 `combinedNotes`，只进入“被提及” |

规则：

- 所有小记按 date 倒序。
- 按 id 去重。
- `combinedNotes` 只能合并本地 biography、autoLogs、`getItemManualNotes()`；禁止合并 `getBacklinks()` 的 mention 反链。
- `getBacklinks(itemId, "item")` 只用于“被提及”；加载后必须排除同 id 的 manual 小记，保证两个区块互斥。
- `goToAddBio` 中若 `newBioItem.id` 已存在，必须 update，不得再次 insert。
- `onSave` 必须返回 thoughtId，保持 `useBioEditor.liveIdRef`。
- 创建小记后必须 `createManualLink(thoughtId, "thought", item.id, "item")`。
- 小记内容中的 @ 提及必须 `syncMentionLinks`。
- 删除 thought 小记必须 `deleteNode`。
- 删除 auto 小记必须 `deleteItemLog`。
- legacy `source="user"` 小记进入编辑时不得把本地临时 id 传给 `BioDetail.liveIdRef`；必须先传 `id: null`，由首次保存返回真实 thoughtId。
- legacy 小记迁移后必须立即 `updateItem({ id, biography: nextBiography })` 持久化删除后的 `biography[]`，避免返回首页再进入时旧 legacy 与新 manual thought 重复或覆盖。
- `BioDetail` 删除时必须优先使用 `liveIdRef.current`，因为新建 / 迁移的小记在当前页面内已经获得真实 id，不能继续拿初始 `bioItem.id`。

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
| 设置页选择保留期限 | AsyncStorage `uncategorized_sediment_days` = `0`/`7`/`15`/`30`/`90` |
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
| 🔴 P0 | **biography 只迁移一次** | `insertItem` 完成迁移后存空；`updateItem` 必须保留 legacy biography，禁止因为普通保存把旧小记清空 |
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
| 🟡 P1 | **白板坐标顺序** | `ensureSubcategoryGroups(boardId, categoryId)` → `ensureItemBoardPositions(categoryId, boardId)` |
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
