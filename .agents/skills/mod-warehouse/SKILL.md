---
name: mod-warehouse
description: 涉及仓库/实体系统修改时必须参照
---

# 仓库 (Warehouse)

> **定位**：万物陈列室 — 管理「物」：工具、书籍、设备，追踪使用状态与生命周期。
>
> **哲学锚点**：`product_philosophy.md` §2.4 照面 — 「仓库 = 我与世界接触的证据。意识总是**关于**什么的意识」
>
> 代码目录：`features/Home/`（仓库首页 Tab）+ `features/Museum/`（实体管理子页面）。

## 模块职责

- ✅ 仓库首页 (HomeScreen) — 分类胶囊筛选 + 实体卡片列表
- ✅ 实体详情 — 属性网格、模板切换、自定义字段、图片
- ✅ 新增/编辑实体 (AddItemScreen)
- ✅ 堆叠详情 (StackDetailScreen) — 同类实体合并展示
- ✅ 状态生命周期 — active → cooling → farewell
- ✅ 关联行动 (HabitLogsSection) — 实体与行动的打卡关联
- ✅ 迭代链接 (IterationLinksSection) — 新旧版本链
- ✅ 告别档案 (MuseumDetailScreen) — 复古档案风格展示

## 组件树 (Component Tree)

### 仓库首页 (HomeScreen)

```
<View style={container}>

  <View row>                                                   ← Header
    [头像]  仓库                              [⚙️]
  </View>

  <DraggablePillRow                                            ← 分类胶囊行（可拖拽排序）
    [全部] [数码] [书籍] [工具] [自定义..]
    选中态: 毛玻璃 + 紫色聚光灯背景
    点击 → 切换筛选 selectedCategory
  />

  <FlatList numColumns=3>                                      ← 实体卡片网格
    {filteredItems}.map →
      <ItemCard                                                ← 普通实体
        封面图 (Image / 占位图标)
        标题 (1行截断)
        点击 → navigate('AddItem', { itemId })
      /> 或
      <StackCard                                               ← 堆叠卡片(同类×N)
        左上角 📚×{count} 标记
        点击 → navigate('StackDetail')
      />
  </FlatList>

  <FAB position=absolute bottom-right>                         ← 浮动添加按钮
    [+] → navigate('AddItem', { categoryId })
  </FAB>

</View>
```

### 实体编辑 (AddItemScreen)

```
<ScrollView>
  <View style={card}>                                          ← 白卡

    === 标题区 ===
    <TextInput center bold large>{title}</TextInput>
    <TextInput center>{subtitle/描述}</TextInput>

    === 封面图 ===
    <TouchableOpacity style={coverArea}>                       ← 大尺寸封面
      <Image source={imageUri} />
      点击 → ImagePicker → ImageCropModal → 裁剪保存
    </TouchableOpacity>

  </View>

  === 状态切换 ===
  <View row>                                                   ← 三态横排
    [✨使用中]  [🍂落灰期(倒计时)]  [👋告别(FarewellModal)]
    选中态: bg=themeColor+'15', border=themeColor
  </View>

  === 详细信息 ===
  <PropertyGrid numColumns=2>                                  ← 属性网格
    {templateFields}.map → <Cell>
      标签 + 值(text/number/date/enum)
    </Cell>
  </PropertyGrid>

  === 附加区块 ===
  <NotesList />                                                ← 实体小记
  <HabitLogsSection />                                         ← 被哪些行动引用
  <IterationLinksSection />                                    ← 前代→后代版本链
  <CustomFieldBlock />                                         ← 自定义字段

  === 模板切换 ===
  <TemplateSwitcher                                            ← 切换时保留 title/image/notes
    templateTypes → 重置模板专属字段
  />

</ScrollView>
```

### 告别档案 (MuseumDetailScreen)

```
<ScrollView style={bg: '#F3E5AB'}>                             ← 旧纸背景
  <View style={polaroidFrame} sepia>                           ← 宝丽来照片框
    <Image filter=sepia />
  </View>
  <Text fontFamily='Courier'>                                  ← 打字机字体
    档案信息 / 使用履历 / 记忆碎片
  </Text>
  <TouchableOpacity>[取出]</TouchableOpacity>                   ← 恢复为使用中/冷落期
</ScrollView>
```

## 操作映射 (Interaction Map)

### 仓库首页 (HomeScreen)
- **[分类胶囊]**：点击切换筛选 → 毛玻璃 + 紫色聚光灯选中态
- **[实体卡片]**：点击 → `navigate('AddItem')` 进入编辑
- **[堆叠卡片]**：点击 → `navigate('StackDetail')` 查看同类
- **[+ FAB]**：创建实体 → `navigate('AddItem', { categoryId })`
- **[⚙️]**：导航到设置页

### 实体编辑 (AddItemScreen)
- **[封面图]**：ImagePicker → ImageCropModal → 裁剪保存
- **[模板 ▾]**：TemplateSwitcher 切换模板，保留核心字段
- **[分类 ▾]**：CategoryPickerModal — 预设 + 自定义
- **[状态切换]**：使用中/冷落期/告别 三态；冷落期显示倒计时，告别触发 FarewellModal
- **[属性网格]**：PropertyGrid 2列，文本/数字/日期/枚举
- **[关联行动]**：HabitLogsSection — 被哪些行动引用
- **[迭代链接]**：IterationLinksSection — 前代/后代

### 告别档案 (MuseumDetailScreen)
- **[查看档案]**：复古风（旧纸+打字机+褐色墨水），宝丽来照片框
- **[取出按钮]**：恢复为使用中 or 冷落期

## 实体数据模型

```
items 表:
  id, title, category_id, status, template_type
  image_uri, custom_fields (JSON), notes
  purchase_date, farewell_date
  stack_id → 堆叠分组

detail_templates / field_templates → 模板系统

habit_items 表（关联行动）:
  habit_id → plans.id, item_id → items.id
  link_unit: 关联单位
```

### 未分类实体沉淀（自动生命周期）

| 触发 | 行为 |
|------|------|
| 设置页选择沉淀周期 | AsyncStorage `uncategorized_sediment_days` = `0`/`7`/`30`/`90` |
| 未分类实体创建超过 N 天 | 不再显示在"未分类"列表 |
| 设置页 → 查看已沉淀 | SedimentedItemsScreen 展示所有沉淀实体 |
| 长按沉淀实体 → 恢复/删除 | 恢复 = 刷新 created_at；删除 = 永久删除 |

> **铁律**：沉淀 ≠ 删除。实体永远不会被自动删除。

## 关键文件

| 文件 | 职责 |
|------|------|
| `Home/screens/HomeScreen.js` | 仓库首页 Tab |
| `Home/components/DraggablePillRow.js` | 分类胶囊行（拖拽排序） |
| `Museum/screens/AddItemScreen.js` | 实体新增/编辑 |
| `Museum/screens/MuseumScreen.js` | 实体画廊（二级入口） |
| `Museum/screens/MuseumDetailScreen.js` | 告别档案 |
| `Museum/screens/StackDetailScreen.js` | 堆叠详情 |
| `Museum/components/PropertyGrid.js` | 属性网格 |
| `Museum/components/TemplateSwitcher.js` | 模板切换 |
| `Museum/components/FarewellModal.js` | 告别仪式 |
| `Museum/components/StatusSection.js` | 状态切换区 |
| `Profile/screens/SedimentedItemsScreen.js` | 已沉淀实体 |

## 铁律

| 等级 | 铁律 | 约束 | 来源 |
|------|------|------|------|
| 🔴 P0 | **叶子分类** | `category_id` 必须指向叶子分类，非叶子禁止添加实体 | ← 添加到父分类导致列表混乱 |
| 🔴 P0 | **SQL NULL 处理** | `WHERE (status IS NULL OR status != '待购买')` 不能省略 NULL | ← 过滤遗漏无状态实体 |
| 🔴 P0 | **biography 只迁移一次** | `insertItem` 完成 biography→Thought 迁移后，`updateItem` 永远不再处理 biography。运行时增删小记只走 `insertThought`+`createLink` via `goToAddBio/goToEditBio` | ← updateItem 重复遍历 biography 导致"1条变4条" |
| 🟡 P1 | **白板坐标** | 先 `ensureSubcategoryGroups()` → 再 `ensureItemBoardPositions()` | ← 顺序反导致坐标错位 |
| 🟡 P1 | **模板切换保留核心** | 切换时保留 title/image/notes，重置模板专属字段 | ← 切模板丢数据 |
| 🟡 P1 | **告别不可逆** | farewell 后只能通过档案页「取出」恢复 | ← 误告别无法回退 |
| 🟡 P1 | **沉淀 ≠ 删除** | 实体永远不会被自动删除，沉淀默认关闭(0) | ← 自动清理误删 |
| 🟢 P2 | **编辑模式** | 底栏直接读 `selectedItemIds` state，禁止用 ref | ← ref 不触发重渲染 |

### 实体小记写入流程（禁止绕过）

```
insertItem(item)       ← 首次创建时：biography[] → insertThought+createLink（仅此一次）
    ↓
updateItem(item)       ← 以后所有保存：biography 字段永远是 "[]"，不再处理
    ↓
goToAddBio/goToEditBio ← 运行时增删小记：直接调用 insertThought+createLink / updateThought
```

> ❌ 禁止：在 `updateItem` 里遍历 `biography` 做二次插入。这会让每次保存都重复生成记录。


## 交叉引用

| 场景 | 参照 Skill |
|------|-----------|
| 实体白板（分类画布） | `mod-whiteboard` / `eng-whiteboard` |
| 实体关联链接 | `eng-relationship-graph` |
| 涉及 UI 样式 | `sys-ui-design` |
| 行动关联实体 | `mod-action-detail` |

## 核查清单

- [ ] 🔴 category_id 指向叶子分类？
- [ ] 🔴 SQL 查询正确处理 NULL？
- [ ] 🟡 白板初始化顺序正确（groups → positions）？
- [ ] 🟡 模板切换保留核心字段？
- [ ] 🟡 沉淀实体未被自动删除？
