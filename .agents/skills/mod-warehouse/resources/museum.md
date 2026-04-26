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
    档案信息 / 使用履历 / 记忆碎片
  </Text>
  <TouchableOpacity>[取出]</TouchableOpacity>                   ← 恢复为使用中/冷落期
</ScrollView>
```

## 铁律

| 等级 | 铁律 | 约束 |
|------|------|------|
| 🔴 P0 | **博物馆专用告别查询** | `MuseumScreen.loadFarewellItems` 必须走数据库层专用告别查询（当前为 `getFarewellMuseumItems()`），禁止依赖 `getCategoriesWithItems()` 树遍历（树遍历天然过滤掉有 `parent_id` 的 Stack Children） |
| 🔴 P0 | **告别不可逆** | farewell 后只能通过档案页「取出」恢复，无法在 AddItemScreen 内直接切回使用中 |
