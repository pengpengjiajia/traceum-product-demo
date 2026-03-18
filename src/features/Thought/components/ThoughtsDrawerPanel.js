/**
 * ThoughtsDrawerPanel — 想法页下拉抽屉 · 容器Tab过滤器
 *
 * 下拉弹出，展示所有根级容器（默认 / 日记本 / 堆 / 册 / 白板）。
 * 选中某个 Tab → 下方瀑布流显示对应内容。
 * 白板 → 点击跳转（不切换内容）。
 *
 * 支持两段式：
 *   expandLevel=1 → 单行横滚
 *   expandLevel=2 → 多行 flexWrap 网格
 */

import React from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    Animated,
    StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CONTAINER_ICONS = {
    __default__: { icon: 'layers-outline', color: '#F59E0B', bg: '#FFFBEB', border: 'rgba(245,158,11,0.15)' },
    __diary__: { icon: 'book-outline', color: '#F59E0B', bg: '#FFFBEB', border: 'rgba(245,158,11,0.15)' },
    pile: { icon: 'folder-outline', color: '#6B7280', bg: '#F9FAFB', border: 'rgba(107,114,128,0.12)' },
    book: { icon: 'library-outline', color: '#92400E', bg: '#FEF3C7', border: 'rgba(146,64,14,0.12)' },
    board: { icon: 'easel-outline', color: '#6366F1', bg: '#F5F3FF', border: 'rgba(99,102,241,0.1)' },
    warehouse_board: { icon: 'cube-outline', color: '#8B5CF6', bg: '#F5F3FF', border: 'rgba(139,92,246,0.12)' },
};

const ThoughtsDrawerPanel = ({
    panelAnim,
    expandLevel = 1,
    onClose,
    onToggleExpand,
    containers = [],
    warehouseBoards = [],
    activeTab = '__default__',
    onTabPress,
}) => {
    const isExpanded = expandLevel >= 2;
    const hasWarehouse = warehouseBoards.length > 0;

    return (
        <Animated.View style={[panelStyles.container, {
            maxHeight: panelAnim.interpolate({
                inputRange: [0, 340], outputRange: [0, 340],
                extrapolate: 'clamp',
            }),
            opacity: panelAnim.interpolate({
                inputRange: [0, 40, 120], outputRange: [0, 0.6, 1],
                extrapolate: 'clamp',
            }),
        }]}>
            <View style={panelStyles.inner}>
                {/* 头部 */}
                <View style={panelStyles.header}>
                    <Text style={panelStyles.headerText}>
                        {isExpanded ? '所有容器' : '快捷入口'}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <TouchableOpacity
                            onPress={onToggleExpand}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Ionicons
                                name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                size={16}
                                color="#C7C7CC"
                            />
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={onClose}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Ionicons name="close" size={16} color="#C7C7CC" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* 内容区域：单行横滚 or 多行网格 */}
                {isExpanded ? (
                    /* ── 完全展开：多行 flexWrap ── */
                    <View style={panelStyles.gridContent}>
                        {containers.map(c => (
                            <TabItem
                                key={c.id}
                                container={c}
                                isActive={activeTab === c.id}
                                onPress={() => onTabPress(c)}
                            />
                        ))}
                    </View>
                ) : (
                    /* ── 单行横滚 ── */
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={panelStyles.scrollContent}
                    >
                        {containers.map(c => (
                            <TabItem
                                key={c.id}
                                container={c}
                                isActive={activeTab === c.id}
                                onPress={() => onTabPress(c)}
                            />
                        ))}
                    </ScrollView>
                )}

                {/* ── 仓库白板分区 ── */}
                {hasWarehouse && (
                    <>
                        <View style={panelStyles.sectionHeader}>
                            <Ionicons name="cube-outline" size={13} color="#8B5CF6" />
                            <Text style={panelStyles.sectionHeaderText}>仓库白板</Text>
                        </View>
                        {isExpanded ? (
                            <View style={panelStyles.gridContent}>
                                {warehouseBoards.map(c => (
                                    <TabItem
                                        key={c.id}
                                        container={c}
                                        isActive={false}
                                        onPress={() => onTabPress(c)}
                                    />
                                ))}
                            </View>
                        ) : (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={panelStyles.scrollContent}
                            >
                                {warehouseBoards.map(c => (
                                    <TabItem
                                        key={c.id}
                                        container={c}
                                        isActive={false}
                                        onPress={() => onTabPress(c)}
                                    />
                                ))}
                            </ScrollView>
                        )}
                    </>
                )}
            </View>
        </Animated.View>
    );
};

// ─── 单个Tab入口 ───
const TabItem = ({ container, isActive, onPress }) => {
    const config = CONTAINER_ICONS[container.tabType] || CONTAINER_ICONS.pile;

    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            style={[
                panelStyles.entryCard,
                {
                    backgroundColor: isActive ? config.bg : '#FAFAFA',
                    borderColor: isActive ? config.color : 'rgba(0,0,0,0.04)',
                    borderWidth: isActive ? 1.5 : 1,
                },
                isActive && {
                    shadowColor: config.color,
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 8,
                },
            ]}
        >
            <Ionicons
                name={config.icon}
                size={20}
                color={isActive ? config.color : '#9CA3AF'}
            />
            <Text
                numberOfLines={1}
                style={[
                    panelStyles.entryTitle,
                    isActive && { color: config.color, fontWeight: '700' },
                ]}
            >
                {container.title}
            </Text>
            {container.count != null && (
                <Text style={panelStyles.entryCount}>
                    {container.count} {container.countUnit || '项'}
                </Text>
            )}
        </TouchableOpacity>
    );
};

const panelStyles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        backgroundColor: 'rgba(255,255,255,0.92)',
        borderRadius: 18,
        marginHorizontal: 10,
        marginTop: 4,
        marginBottom: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 8,
    },
    inner: {
        paddingTop: 8,
        paddingBottom: 12,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    headerText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
        letterSpacing: 0.3,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 20,
        marginTop: 10,
        marginBottom: 8,
    },
    sectionHeaderText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#8B5CF6',
        letterSpacing: 0.3,
    },
    scrollContent: {
        paddingHorizontal: 16,
        gap: 8,
    },
    gridContent: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 16,
        gap: 8,
    },
    entryCard: {
        width: 100,
        height: 72,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    entryTitle: {
        fontSize: 11,
        fontWeight: '500',
        color: '#6B7280',
        marginTop: 3,
        maxWidth: 88,
        textAlign: 'center',
    },
    entryCount: {
        fontSize: 9,
        color: '#9CA3AF',
        marginTop: 1,
    },
});

export default ThoughtsDrawerPanel;

