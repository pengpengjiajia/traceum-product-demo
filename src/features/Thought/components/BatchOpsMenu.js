import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * BatchOpsMenu — 批量操作的下拉菜单
 * 
 * 仅当 isSelectionMode && isBatchMenuVisible 时渲染菜单面板。
 * 包含: 成堆 / 成册 / 移动 / 置顶 / 删除
 */
const BatchOpsMenu = ({
    isBatchMenuVisible,
    setBatchMenuVisible,
    selectedThoughtIds,
    thoughts,
    COLORS,
    // handlers
    onCreatePile,
    onCreateBook,
    onMoveToModal,
    onBatchPin,
    onBatchDelete,
}) => {
    if (!isBatchMenuVisible) return null;

    // Check if all selected items are already pinned
    const selectedItems = Array.from(selectedThoughtIds)
        .map((id) => thoughts.find((t) => t.id === id))
        .filter(Boolean);
    const isAllPinned =
        selectedItems.length > 0 &&
        selectedItems.every((t) => t.is_pinned === 1);

    return (
        <View style={menuStyles.container}>
            <TouchableOpacity
                onPress={() => { setBatchMenuVisible(false); onCreatePile(); }}
                style={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: COLORS.primaryText }]}>
                    成堆 (Group)
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => { setBatchMenuVisible(false); onCreateBook(); }}
                style={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: '#D97706', fontWeight: '600' }]}>
                    📖 成册
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => { setBatchMenuVisible(false); onMoveToModal(); }}
                style={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: COLORS.primaryText }]}>
                    移动到...
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => onBatchPin(!isAllPinned)}
                style={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: COLORS.primaryText }]}>
                    {isAllPinned ? '取消置顶' : '置顶'}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => { setBatchMenuVisible(false); onBatchDelete(); }}
                style={menuStyles.lastItem}
            >
                <Text style={[menuStyles.text, { color: COLORS.delete }]}>
                    删除
                </Text>
            </TouchableOpacity>
        </View>
    );
};

const menuStyles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 44,
        right: 0,
        backgroundColor: '#FFF',
        borderRadius: 14,
        width: 140,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 8,
    },
    item: {
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#F0F0F0',
    },
    lastItem: {
        paddingVertical: 12,
    },
    text: {
        fontSize: 16,
        textAlign: 'center',
    },
});

export default BatchOpsMenu;
