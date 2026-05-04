# 旧物博物馆 (MuseumScreen / MuseumDetailScreen)

> 文件：`src/features/Warehouse/screens/MuseumScreen.js` · `src/features/Warehouse/screens/MuseumDetailScreen.js`

## MuseumScreen（博物馆列表）

```
MuseumScreen:
  数据源：getFarewellMuseumItems()
  ⚠️ 禁止使用 getCategoriesWithItems() 树遍历（会漏掉 Stack 子实体）

  渲染：FlatList numColumns=3
    {farewellItems}.map → <Bounceable>
      封面图 + 标题
      点击 → navigate('MuseumDetail', { item })
    </Bounceable>
```

## MuseumDetailScreen（告别档案）

```
<ScrollView style={bg: '#F3E5AB'}>                             ← 旧纸背景
  <View style={polaroidFrame} sepia>                           ← 宝丽来照片框
    <Image filter=sepia />
  </View>
  <Text fontFamily='Courier'>                                  ← 打字机字体
    档案信息 / 原始档案 / 使用履历 / 记忆碎片
  </Text>
  <TouchableOpacity>[更多]</TouchableOpacity>                   ← 恢复为使用中/冷落期，或软删除到回收站
</ScrollView>
```

数据源：

- `route.params.item`：只读展示实体主档案，包括封面、标题、短描述、`basicProperties`、`customFields`。
- `getItemManualNotes(item.id)`：实体详情页「实体小记」的手动小记，必须进入「记忆碎片」时间线。
- `getMentionsByItemId(item.id)`：日记/想法中的 @提及片段，作为被提及记忆。
- `getItemLogs(item.id)`：告别反思、自动日志等实体日志。

展示约束：

- MuseumDetail 是只读档案页，只补展示，不复用 AddItemScreen 的编辑组件，不改变实体详情保存链路。
- 旧字段 `biography` 仅作兼容；新实体小记以 `links.link_origin='manual'` 关联的 thought 为准。
- 「原始档案」展示从实体详情页带来的短描述、非核心 `basicProperties`（跳过已在档案信息中出现的 canonical「日期」「价格」；历史「开始日期」「开始使用」仅兼容过滤）和自定义区块。
- 右上角更多菜单必须包含删除入口；删除使用实体软删除 `deleteItem(id)`，进入回收站，不在博物馆详情直接硬删。

## 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **博物馆专用告别查询** | `MuseumScreen.loadFarewellItems` 必须走数据库层专用告别查询（当前为 `getFarewellMuseumItems()`），禁止依赖 `getCategoriesWithItems()` 树遍历（树遍历天然过滤掉有 `parent_id` 的 Stack Children） |
| 🔴 P0 | **告别不可逆** | farewell 后只能通过档案页「取出」恢复，无法在 AddItemScreen 内直接切回使用中 |
