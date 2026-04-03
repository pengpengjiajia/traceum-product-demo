# 实体详情 (AddItemScreen / Stack / Farewell)

> 文件：`Museum/screens/AddItemScreen.js` · `Museum/hooks/useItemLifecycle.js`

## 普通实体 (AddItemScreen)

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

## 组合实体 (AddItemScreen, isStack=true)

```
AddItemScreen (isStack = true):

  ① 标题 / 副标题 / 图片 → 与普通实体完全一致
  ② 实体状态 → ❌ 不显示
  ③ 组合内容 → 横向轮播 FlatList horizontal
     {stackChildren}.map → <Bounceable scaleTo=0.93>
       三层弥散阴影(0.06*0.3→0.06*0.4→0.06)
       <Image source={child.image} /> 或 <LinearGradient 占位>
       <Text>{child.title}</Text>
       点击 → navigate('AddItem', { item: child, onSave: handleUpdateChild })
       长按 → Alert 移除实体
     </Bounceable>
  ④ 详细信息 → ❌ 不显示
  ⑤ 实体小记 → ✅ 显示（与普通实体一致）
```

### Stack 子实体告别流转

```
handleUpdateChild(updatedChild):
  if (updatedChild.status === '告别'):
    setStackChildren(prev => prev.filter(c => c.id !== updatedChild.id))  // ⚠️ 立即移除
  else:
    setStackChildren(prev => prev.map(c => c.id === updatedChild.id ? updatedChild : c))
  await updateItemDB(updatedChild)  // 持久化 DB
  return updatedChild.id            // 🔴 必须返回 ID，否则导航守卫失败
```

> ⛔ 禁止：仅用 `.map()` 更新告别后的子实体。告别后必须 `.filter()` 从 UI 中移除。

## 告别生命周期流转

```
点击「👋告别」→ FarewellModal 弹出
   ├─ [仅告别] → saveData() → status='告别' → 写 item_log
   └─ [告别并迭代] → setStatus('告别') → saveData() → iterateItem() → 继任实体继承 parent_id
        ↓
  StackActions.pop(1)        ← 🔴 清理当前栈页面
  setTimeout(50ms)
  navigate("Museum")         ← 🔴 跳转旧物博物馆
```

### 告别触发入口

| 入口 | onSave 回调 | 导航上下文 |
|------|------------|----------|
| 仓库首页 → AddItem | `handleSaveItem(catId, item)` | 同 Tab，pop 后 navigate 正常 |
| 组合 → 子实体 AddItem | `handleUpdateChild(child)` | 同 Tab，pop 后 navigate 正常 |
| 图谱 → AddItem | `updateItemDB(item)` | ⚠️ 跨 Tab（Schedule→Museum），必须 pop |

### isSavingRef 并发锁

`AddItemScreen.saveData()` 使用 `isSavingRef` 原子锁防止双重保存：
- `navigation.addListener('beforeRemove', saveData)` 会在 pop 时触发
- 手动告别也调用 `saveData()`
- 无锁则两者竞态导致导航中断

## 实体小记写入流程（禁止绕过）

```
insertItem(item)       ← 首次创建时：biography[] → insertThought+createLink（仅此一次）
    ↓
updateItem(item)       ← 以后所有保存：biography 字段永远是 "[]"，不再处理
    ↓
goToAddBio/goToEditBio ← 运行时增删小记：直接调用 insertThought+createLink / updateThought
```

> ❌ 禁止：在 `updateItem` 里遍历 `biography` 做二次插入。这会让每次保存都重复生成记录。

## 实体小记数据边界铁律（2026-03-29 确立）

> **核心决策**：实体小记属于「物的私属记忆」，其数据边界严格限定在实体内部，不向其他模块蔓延。

| 边界 | 规则 | 禁止行为 |
|------|------|----------|
| **存储** | 小记数据仅存储在 `thoughts` 表，通过 `links` 表的 `link_origin='item_note'` 关联到实体 | 禁止在 `biography` 字段 JSON 中存储全量内容 |
| **同步** | 小记**永不**自动同步到想法页 (`ThoughtsScreen`) | ❌ 禁止在 `insertThought` 后将小记推入想法列表 |
| **展示** | 小记仅在 `AddItemScreen` 的 `NotesList` 区块显示 | ❌ 禁止在 `ThoughtsScreen` 瀑布流中渲染实体小记 |
| **过滤** | 想法页 SQL 查询必须过滤掉 `note_type='item_note'` 的记录 | ❌ 禁止让实体小记出现在沉思列表 |

## 被提及区块（「来自想法」反向链接）

> **场景**：用户在想法页写了一条 `@机械键盘` 的想法，实体详情页应展示这条反向引用。

### 位置

```
<ScrollView>
  ... (标题/封面/状态/属性/小记) ...

  === 被提及 ===           ← 独立 Section，在 NotesList 下方
  <BacklinksSection>
    [💭 今天读它的时候想到...   来自「想法」3月28日]  ← 点击跳转原始想法
    [💭 买这个是为了提高专注...  来自「想法」3月15日]
  </BacklinksSection>

</ScrollView>
```

### 数据来源

```js
// 直接复用已有 API
const backlinks = await getBacklinks(entityId);  // → link[] { sourceId, sourceType, ... }
// 每条 link 从 thoughts 表拉取 { title, content, created_at }
```

### 铁律

- 🔴 **只读引用**：被提及区块不允许编辑，只允许点击跳转到原始想法（`navigate('BioDetail', { bioItem: thought })`）
- 🟡 **条件渲染**：`backlinks.length === 0` 时整个 section 不渲染（零展示哲学）
- 🟡 **不是数据副本**：数据仍在 `thoughts` 表，`BacklinksSection` 只是查询视图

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

## 未分类实体沉淀（自动生命周期）

| 触发 | 行为 |
|------|------|
| 设置页选择沉淀周期 | AsyncStorage `uncategorized_sediment_days` = `0`/`7`/`30`/`90` |
| 未分类实体创建超过 N 天 | 不再显示在"未分类"列表 |
| 设置页 → 查看已沉淀 | SedimentedItemsScreen 展示所有沉淀实体 |
| 长按沉淀实体 → 恢复/删除 | 恢复 = 刷新 created_at；删除 = 永久删除 |

> **铁律**：沉淀 ≠ 删除。实体永远不会被自动删除。

## 铁律（实体详情专属）

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **图片 source 格式** | `source={path}` 字符串，禁止 `source={{ uri: path }}`（Bounceable 内图片不显示） |
| 🔴 P0 | **分类保存优先级** | `insertItem` 必须用 `item.categoryId !== undefined ? item.categoryId : categoryId`；忽略 `item.categoryId` 会导致编辑时选的分类被外部 `categoryId` 覆盖 |
| 🔴 P0 | **biography 只迁移一次** | `insertItem` 完成迁移后，`updateItem` 永远不再处理 biography |
| 🔴 P0 | **Stack 子实体告别即剔除** | `handleUpdateChild` 必须 `.filter()` 而非仅 `.map()` |
| 🔴 P0 | **isSavingRef 并发锁** | 防止 beforeRemove + 手动告别 双重保存竞态 |
| 🔴 P0 | **跨 Tab 告别导航** | `StackActions.pop(1)` 后 `setTimeout(() => navigate('Museum'), 50)` |
| 🟡 P1 | **模板切换保留核心** | 切换时保留 title/image/notes，重置模板专属字段 |
| 🟡 P1 | **白板坐标顺序** | `ensureSubcategoryGroups()` → `ensureItemBoardPositions()`（顺序反则坐标错位） |
| 🔴 P0 | **小记不同步到想法页** | `insertThought` 创建小记后禁止推入 `ThoughtsScreen` 列表；想法页 SQL 必须过滤 `note_type='item_note'` | ← 2026-03-29 |
| 🔴 P0 | **被提及只读** | `BacklinksSection` 仅查询渲染，禁止在实体详情内编辑或删除原始想法 | ← 2026-03-29 |
| 🟡 P1 | **被提及条件渲染** | 无 backlink 时整个 Section 不渲染（零展示哲学） | ← 2026-03-29 |
