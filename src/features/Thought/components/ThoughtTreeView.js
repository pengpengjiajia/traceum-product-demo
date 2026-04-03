/**
 * ThoughtTreeView — 想法文件夹树视图
 *
 * 递归渲染想法层级：pile = 堆叠，thought = 叶子
 * 采用 Locked-Coordinate 树模式（垂直轴线 + 缩进）
 */

import React, { useState, useCallback, memo } from 'react';
import {
    View, Text, StyleSheet, LayoutAnimation,
    Platform, UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@shared/context/ThemeContext';
import { STATUS_MAP } from '@shared/theme/constants';
import Bounceable from '@shared/components/ui/Bounceable';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ── 单节点行 ──
const TreeNode = memo(({
    node, level, expandedIds, onToggle, onPress, onLongPress,
    isSelectionMode, selectedThoughtIds,
}) => {
    const { theme } = useTheme();
    const COLORS = theme.colors;
    const isPile = node.type === 'pile' || node.type === 'book';
    const isExpanded = expandedIds.has(node.id);
    const hasChildren = isPile && (node.children?.length > 0 || node.child_count > 0);
    const childCount = node.children?.length || node.child_count || 0;
    const isSelected = !isPile && isSelectionMode && selectedThoughtIds?.has(node.id);

    // 图标
    const getIcon = () => {
        if (isPile) {
            if (node.type === 'book') return 'book';
            return 'layers-outline';
        }
        if (node.type === 'diary') return 'book-outline';
        const statusInfo = STATUS_MAP[node.status];
        if (statusInfo) return statusInfo.icon;
        return 'leaf-outline';
    };

    const getIconColor = () => {
        if (isPile) return '#8E8E93';
        if (node.type === 'diary') return '#B0BEC5';
        const statusInfo = STATUS_MAP[node.status];
        if (statusInfo) return statusInfo.color;
        return COLORS.secondaryText;
    };

    return (
        <View>
            <Bounceable
                style={[styles.row, { paddingLeft: 16 + level * 24 }]}
                onPress={() => isPile ? onToggle(node.id) : onPress(node)}
                onLongPress={() => onLongPress?.(node)}
               
            >
                {/* 选择模式勾选圈 */}
                {isSelectionMode && !isPile ? (
                    <View style={{
                        width: 22, height: 22, borderRadius: 11, marginRight: 8,
                        borderWidth: 2,
                        borderColor: isSelected ? '#007AFF' : '#D1D1D6',
                        backgroundColor: isSelected ? '#007AFF' : 'transparent',
                        alignItems: 'center', justifyContent: 'center',
                    }}>
                        {isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
                    </View>
                ) : (
                    <>
                        {/* 展开/收起箭头（仅 pile） */}
                        <View style={styles.arrowBox}>
                            {isPile ? (
                                <Ionicons
                                    name={isExpanded ? 'chevron-down' : 'chevron-forward'}
                                    size={14}
                                    color={COLORS.secondaryText}
                                />
                            ) : (
                                <View style={{ width: 14 }} />
                            )}
                        </View>

                        {/* 图标 */}
                        <Ionicons
                            name={getIcon()}
                            size={18}
                            color={getIconColor()}
                            style={{ marginRight: 8 }}
                        />
                    </>
                )}

                {/* 标题 */}
                <Text
                    style={[
                        styles.title,
                        { color: COLORS.primaryText },
                        isPile && styles.pileTitle,
                    ]}
                    numberOfLines={1}
                >
                    {node.title || '无题'}
                </Text>

                {/* 子项数量 */}
                {isPile && childCount > 0 && (
                    <Text style={[styles.count, { color: COLORS.secondaryText }]}>
                        {childCount}
                    </Text>
                )}

                {/* 迭代次数 / 日志数 */}
                {!isPile && node.log_count > 0 && (
                    <View style={styles.logBadge}>
                        <Ionicons name="layers-outline" size={10} color="#8E8E93" />
                        <Text style={styles.logCount}>{node.log_count}</Text>
                    </View>
                )}

                {/* 置顶标记 */}
                {node.is_pinned ? (
                    <Ionicons name="pin" size={12} color="#3C3C43" style={{ marginLeft: 4 }} />
                ) : null}
            </Bounceable>

            {/* 子节点（递归） */}
            {isPile && isExpanded && node.children?.length > 0 && (
                <View style={styles.childrenContainer}>
                    {/* 垂直轴线 */}
                    <View style={[styles.verticalLine, {
                        left: 16 + level * 24 + 7,
                        backgroundColor: COLORS.line,
                    }]} />
                    {node.children.map(child => (
                        <TreeNode
                            key={child.id}
                            node={child}
                            level={level + 1}
                            expandedIds={expandedIds}
                            onToggle={onToggle}
                            onPress={onPress}
                            onLongPress={onLongPress}
                            isSelectionMode={isSelectionMode}
                            selectedThoughtIds={selectedThoughtIds}
                        />
                    ))}
                </View>
            )}
        </View>
    );
});

// ── 主组件 ──
const ThoughtTreeView = ({ treeData, onPressThought, onLongPressThought, onPressPile, isSelectionMode, selectedThoughtIds }) => {
    const { theme } = useTheme();
    const COLORS = theme.colors;
    const [expandedIds, setExpandedIds] = useState(new Set());

    const handleToggle = useCallback((id) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
        Haptics.selectionAsync();
    }, []);

    const handlePress = useCallback((node) => {
        if (node.type === 'pile' || node.type === 'book') {
            onPressPile?.(node);
        } else {
            onPressThought?.(node);
        }
    }, [onPressThought, onPressPile]);

    if (!treeData || treeData.length === 0) {
        return (
            <View style={styles.empty}>
                <Ionicons name="leaf-outline" size={48} color={COLORS.line} />
                <Text style={[styles.emptyText, { color: COLORS.secondaryText }]}>
                    暂无想法
                </Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {treeData.map(node => (
                <TreeNode
                    key={node.id}
                    node={node}
                    level={0}
                    expandedIds={expandedIds}
                    onToggle={handleToggle}
                    onPress={handlePress}
                    onLongPress={onLongPressThought}
                    isSelectionMode={isSelectionMode}
                    selectedThoughtIds={selectedThoughtIds}
                />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { paddingVertical: 8 },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingRight: 16,
    },
    arrowBox: {
        width: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 4,
    },
    title: {
        fontSize: 14,
        flex: 1,
    },
    pileTitle: {
        fontWeight: '600',
    },
    count: {
        fontSize: 12,
        marginLeft: 6,
        fontVariant: ['tabular-nums'],
    },
    logBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        marginLeft: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        backgroundColor: 'rgba(142, 142, 147, 0.08)',
    },
    logCount: {
        fontSize: 10,
        fontWeight: '600',
        color: '#8E8E93',
    },
    childrenContainer: {
        position: 'relative',
    },
    verticalLine: {
        position: 'absolute',
        top: 0,
        bottom: 8,
        width: 1,
    },
    empty: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: 12,
    },
    emptyText: {
        fontSize: 14,
    },
});

export default ThoughtTreeView;
