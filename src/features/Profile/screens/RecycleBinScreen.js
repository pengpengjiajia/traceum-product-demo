/**
 * RecycleBinScreen — 回收站
 *
 * 【定位】
 *   删除的想法/实体/行动会进入回收站（软删除），30 天后自动永久删除。
 *   用户可在此页面查看、恢复或提前永久删除。
 *
 * 【操作流】
 *   点击条目          → ActionSheet: 恢复 / 永久删除
 *   右上角清空按钮     → 清空回收站（永久删除全部）
 *   空状态            → 显示"回收站为空"
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  Alert, ActionSheetIOS,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  getRecycleBinItems, restoreRecycleItem,
  permanentlyDeleteItem, emptyRecycleBin,
} from '@shared/database';
import { useTheme } from '@shared/context/ThemeContext';
import Bounceable from '@shared/components/ui/Bounceable';

// 类型 → 图标 & 标签映射
const TYPE_MAP = {
  thought:  { icon: 'bulb-outline',      label: '想法',   color: '#8E9EAB' },
  pile:     { icon: 'layers-outline',     label: '想法堆', color: '#8E9EAB' },
  book:     { icon: 'book-outline',       label: '想法册', color: '#8E9EAB' },
  board:    { icon: 'albums-outline',     label: '白板',   color: '#8E9EAB' },
  diary:    { icon: 'journal-outline',    label: '日记',   color: '#8E9EAB' },
  item:     { icon: 'cube-outline',       label: '实体',   color: '#E07A5F' },
  habit:    { icon: 'flash-outline',      label: '行动',   color: '#5C8EBC' },
  goal:     { icon: 'flag-outline',       label: '目标',   color: '#9C27B0' },
  project:  { icon: 'briefcase-outline',  label: '项目',   color: '#2196F3' },
  stage:    { icon: 'git-branch-outline', label: '阶段',   color: '#FF9800' },
};

const getTypeInfo = (type) => TYPE_MAP[type] || { icon: 'help-circle-outline', label: type || '未知', color: '#999' };

export default function RecycleBinScreen({ navigation }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const [items, setItems] = useState([]);

  const loadItems = useCallback(async () => {
    const result = await getRecycleBinItems();
    setItems(result);
  }, []);

  useEffect(() => {
    loadItems();
    const unsubscribe = navigation.addListener('focus', loadItems);
    return unsubscribe;
  }, [navigation, loadItems]);

  const daysSinceDelete = (deletedAt) => {
    const diff = Date.now() - deletedAt;
    return Math.floor(diff / 86400000);
  };

  const daysRemaining = (deletedAt) => {
    const days = 30 - daysSinceDelete(deletedAt);
    return Math.max(0, days);
  };

  const handlePress = useCallback((item) => {
    const typeInfo = getTypeInfo(item.source_type);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ['恢复', '永久删除', '取消'],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 2,
        title: item.title || '无题',
        message: `${typeInfo.label} · 还剩 ${daysRemaining(item.deleted_at)} 天自动清除`,
      },
      async (idx) => {
        if (idx === 0) {
          await restoreRecycleItem(item.source_table, item.id);
          loadItems();
        } else if (idx === 1) {
          Alert.alert(
            '永久删除',
            `确定永久删除「${item.title || '无题'}」？此操作不可恢复。`,
            [
              { text: '取消', style: 'cancel' },
              {
                text: '删除', style: 'destructive',
                onPress: async () => {
                  await permanentlyDeleteItem(item.source_table, item.id);
                  loadItems();
                },
              },
            ]
          );
        }
      }
    );
  }, [loadItems]);

  const handleEmptyAll = useCallback(() => {
    if (items.length === 0) return;
    Alert.alert(
      '清空回收站',
      `确定永久删除全部 ${items.length} 条数据？此操作不可恢复。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空', style: 'destructive',
          onPress: async () => {
            await emptyRecycleBin();
            loadItems();
          },
        },
      ]
    );
  }, [items, loadItems]);

  const renderItem = useCallback(({ item }) => {
    const typeInfo = getTypeInfo(item.source_type);
    const remaining = daysRemaining(item.deleted_at);
    return (
      <Bounceable
        style={[s.itemRow, { backgroundColor: COLORS.card }]}
        onPress={() => handlePress(item)}
      >
        <View style={[s.itemIcon, { backgroundColor: typeInfo.color + '15' }]}>
          <Ionicons name={typeInfo.icon} size={20} color={typeInfo.color} />
        </View>
        <View style={s.itemContent}>
          <Text style={[s.itemTitle, { color: COLORS.primaryText }]} numberOfLines={1}>
            {item.title || '无题'}
          </Text>
          <Text style={[s.itemMeta, { color: COLORS.secondaryText }]}>
            {typeInfo.label} · {remaining} 天后自动删除
          </Text>
        </View>
        <Ionicons name="ellipsis-horizontal" size={18} color={COLORS.secondaryText} />
      </Bounceable>
    );
  }, [handlePress, COLORS]);

  return (
    <SafeAreaView edges={['top']} style={[s.container, { backgroundColor: COLORS.background }]}>
      {/* Header */}
      <View style={s.header}>
        <Bounceable onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
        </Bounceable>
        <Text style={[s.headerTitle, { color: COLORS.primaryText }]}>回收站</Text>
        {items.length > 0 ? (
          <Bounceable onPress={handleEmptyAll} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={[s.clearBtn, { color: COLORS.secondaryText }]}>清空</Text>
          </Bounceable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Info banner */}
      {items.length > 0 && (
        <View style={s.banner}>
          <Ionicons name="trash-outline" size={16} color={COLORS.secondaryText} />
          <Text style={[s.bannerText, { color: COLORS.secondaryText }]}>
            {items.length} 项 · 30 天后自动永久删除 · 点击可恢复
          </Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={items}
        keyExtractor={item => `${item.source_table}_${item.id}`}
        renderItem={renderItem}
        style={{ flex: 1 }}
        contentContainerStyle={items.length === 0 ? s.emptyContainer : { paddingBottom: 40 }}
        initialNumToRender={15}
        maxToRenderPerBatch={8}
        windowSize={5}
        ListEmptyComponent={
          <View style={s.emptyState}>
            <Ionicons name="trash-outline" size={40} color={COLORS.secondaryText} />
            <Text style={[s.emptyText, { color: COLORS.secondaryText }]}>回收站为空</Text>
            <Text style={[s.emptyHint, { color: COLORS.secondaryText }]}>
              删除的想法、实体、行动会在此暂存 30 天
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
  clearBtn: { fontSize: 15 },
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 20, marginBottom: 12, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: 'rgba(142, 142, 147, 0.08)', borderRadius: 12,
  },
  bannerText: { fontSize: 13, flex: 1 },
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 20, marginBottom: 1,
    paddingHorizontal: 16, paddingVertical: 14, borderRadius: 12,
  },
  itemIcon: {
    width: 36, height: 36, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  itemContent: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: '500' },
  itemMeta: { fontSize: 12, marginTop: 2 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 15, fontWeight: '500' },
  emptyHint: { fontSize: 13, opacity: 0.6, textAlign: 'center', paddingHorizontal: 40 },
});
