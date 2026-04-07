/**
 * WarehouseHeader — 仓库 & 想法页共用顶部 Header
 *
 * Props:
 *   title?        string   — 显示标题，默认「仓库」
 *   page?         string   — 'warehouse' | 'thought'，预留（当前未用于样式分支）
 *   onSearch      () => void
 *   isEditing     boolean
 *   onToggleEdit  () => void
 */
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@shared/context/ThemeContext';
import Bounceable from '@shared/components/ui/Bounceable';

export default function WarehouseHeader({
  title = '仓库',
  page,
  onSearch,
  isEditing,
  onToggleEdit,
}) {
  const { theme } = useTheme();
  const COLORS = theme.colors;

  return (
    <View style={s.row}>
      {/* 左侧标题 */}
      <Text style={[s.title, { color: '#1C1C1E' }]}>{title}</Text>

      {/* 右侧操作区 */}
      <View style={s.actions}>
        {/* 编辑/完成按钮 */}
        <Bounceable
          onPress={onToggleEdit}
          scaleTo={0.85}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={[
            s.editBtn,
            isEditing && { backgroundColor: 'rgba(108, 92, 231, 0.12)' },
          ]}
        >
          <Ionicons
            name={isEditing ? 'checkmark' : 'create-outline'}
            size={22}
            color={isEditing ? '#1C1C1E' : COLORS.primaryText}
          />
        </Bounceable>

        {/* 搜索按钮 */}
        <Bounceable
          onPress={onSearch}
          scaleTo={0.85}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={s.searchBtn}
        >
          <Ionicons name="search-outline" size={22} color={COLORS.primaryText} />
        </Bounceable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  title: {
    fontSize: 25,
    fontWeight: '600',
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
