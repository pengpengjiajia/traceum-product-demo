import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Alert,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';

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
            <Bounceable
                onPress={() => { setBatchMenuVisible(false); onCreatePile(); }}
                scaleTo={0.95}
                contentStyle={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: COLORS.primaryText }]}>
                    成堆 (Group)
                </Text>
            </Bounceable>

            <Bounceable
                onPress={() => { setBatchMenuVisible(false); onCreateBook(); }}
                scaleTo={0.95}
                contentStyle={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: '#D97706', fontWeight: '600' }]}>
                    📖 成册
                </Text>
            </Bounceable>

            <Bounceable
                onPress={() => { setBatchMenuVisible(false); onMoveToModal(); }}
                scaleTo={0.95}
                contentStyle={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: COLORS.primaryText }]}>
                    移动到...
                </Text>
            </Bounceable>

            <Bounceable
                onPress={() => onBatchPin(!isAllPinned)}
                scaleTo={0.95}
                contentStyle={menuStyles.item}
            >
                <Text style={[menuStyles.text, { color: COLORS.primaryText }]}>
                    {isAllPinned ? '取消置顶' : '置顶'}
                </Text>
            </Bounceable>

            <Bounceable
                onPress={() => { setBatchMenuVisible(false); onBatchDelete(); }}
                scaleTo={0.95}
                contentStyle={menuStyles.lastItem}
            >
                <Text style={[menuStyles.text, { color: COLORS.delete }]}>
                    删除
                </Text>
            </Bounceable>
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
