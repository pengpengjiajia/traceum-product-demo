/**
 * SedimentedItemsScreen — 已沉淀实体查看
 *
 * 【定位】
 *   未分类实体超过用户设定天数后自动「沉淀」（隐藏），不删除。
 *   用户可在此页面查看、恢复或彻底删除沉淀实体。
 *
 * 【操作流】
 *   点击实体          → 导航到 AddItem 编辑
 *   长按实体          → ActionSheet: 恢复 / 删除
 *   空状态            → 显示"没有沉淀的实体"
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  Alert, ActionSheetIOS,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getSedimentedItems, deleteItem, restoreSedimentedItem } from '@shared/database';
import { useTheme } from '@shared/context/ThemeContext';
import Bounceable from '@shared/components/ui/Bounceable';

const SEDIMENT_OPTIONS = [
  { label: '永不沉淀', value: 0 },
  { label: '7 天后', value: 7 },
  { label: '30 天后', value: 30 },
  { label: '90 天后', value: 90 },
];

export default function SedimentedItemsScreen({ navigation }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const [items, setItems] = useState([]);
  const [sedimentDays, setSedimentDays] = useState(0);

  const loadItems = useCallback(async () => {
    const days = await AsyncStorage.getItem('uncategorized_sediment_days');
    const d = days ? parseInt(days, 10) || 0 : 0;
    setSedimentDays(d);
    if (d > 0) {
      const result = await getSedimentedItems(d);
      setItems(result);
    } else {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    loadItems();
    const unsubscribe = navigation.addListener('focus', loadItems);
    return unsubscribe;
  }, [navigation, loadItems]);

  const handleRestore = useCallback(async (item) => {
    await restoreSedimentedItem(item.id);
    loadItems();
  }, [loadItems]);

  const handleDelete = useCallback((item) => {
    Alert.alert(
      '删除确认',
      `永久删除「${item.title}」？此操作不可恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除', style: 'destructive',
          onPress: async () => {
            await deleteItem(item.id);
            loadItems();
          },
        },
      ]
    );
  }, [loadItems]);

  const handleLongPress = useCallback((item) => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ['恢复到未分类', '永久删除', '取消'],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 2,
        title: item.title,
        message: `已沉淀 ${daysSince(item.created_at)} 天`,
      },
      (idx) => {
        if (idx === 0) handleRestore(item);
        else if (idx === 1) handleDelete(item);
      }
    );
  }, [handleRestore, handleDelete]);

  const daysSince = (createdAt) => {
    const diff = Date.now() - createdAt;
    return Math.floor(diff / 86400000);
  };

  const renderItem = useCallback(({ item }) => (
    <Bounceable
      style={[s.itemRow, { backgroundColor: COLORS.card }]}
     
      onPress={() => navigation.navigate('AddItem', { itemId: item.id })}
      onLongPress={() => handleLongPress(item)}
      delayLongPress={400}
    >
      <View style={[s.itemIcon, { backgroundColor: COLORS.background }]}>
        <Ionicons name="cube-outline" size={20} color={COLORS.secondaryText} />
      </View>
      <View style={s.itemContent}>
        <Text style={[s.itemTitle, { color: COLORS.primaryText }]} numberOfLines={1}>{item.title}</Text>
        <Text style={[s.itemMeta, { color: COLORS.secondaryText }]}>
          已沉淀 {daysSince(item.created_at)} 天
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.secondaryText} />
    </Bounceable>
  ), [handleLongPress, navigation, COLORS]);

  return (
    <SafeAreaView edges={['top']} style={[s.container, { backgroundColor: COLORS.background }]}>
      {/* Header */}
      <View style={s.header}>
        <Bounceable onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
        </Bounceable>
        <Text style={[s.headerTitle, { color: COLORS.primaryText }]}>已沉淀实体</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Info banner */}
      {sedimentDays > 0 && (
        <View style={s.banner}>
          <Ionicons name="hourglass-outline" size={16} color={COLORS.secondaryText} />
          <Text style={[s.bannerText, { color: COLORS.secondaryText }]}>
            超过 {sedimentDays} 天的未分类实体 · 长按可恢复或删除
          </Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={items}
        keyExtractor={item => String(item.id)}
        renderItem={renderItem}
        style={{ flex: 1 }}
        contentContainerStyle={items.length === 0 ? s.emptyContainer : { paddingBottom: 40 }}
        initialNumToRender={10}
        maxToRenderPerBatch={6}
        windowSize={5}
        ListEmptyComponent={
          <View style={s.emptyState}>
            <Ionicons name="leaf-outline" size={40} color={COLORS.secondaryText} />
            <Text style={[s.emptyText, { color: COLORS.secondaryText }]}>
              {sedimentDays > 0 ? '没有沉淀的实体' : '未开启沉淀功能'}
            </Text>
            <Text style={[s.emptyHint, { color: COLORS.secondaryText }]}>
              {sedimentDays > 0
                ? '所有未分类实体都还在保鲜期内'
                : '前往设置开启「未分类沉淀」'}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '600' },
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 20, marginBottom: 12, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: 'rgba(142, 142, 147, 0.08)', borderRadius: 20,
  },
  bannerText: { fontSize: 13 },
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 20, marginBottom: 1,
    paddingHorizontal: 16, paddingVertical: 14, borderRadius: 20,
  },
  itemIcon: {
    width: 36, height: 36, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  itemContent: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '500' },
  itemMeta: { fontSize: 13, marginTop: 2 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 15, fontWeight: '500' },
  emptyHint: { fontSize: 13, opacity: 0.6 },
});
