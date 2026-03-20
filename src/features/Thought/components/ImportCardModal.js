/**
 * ImportCardModal — 搜索并导入已有卡片到白板
 *
 * 支持五种类型：想法 | 实体 | 目标 | 项目 | 行动
 * 每种类型查不同数据源，导入到白板后关联 board。
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View, Text, TextInput, FlatList, TouchableOpacity,
    Modal, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
    searchThoughts, importCardToBoard,
    importPlanToBoard,
} from '@shared/database';
import { db } from '@shared/database/core';
import {
    getAllGoals,
} from '@shared/database/plans/projects';
import {
    getAllStages,
} from '@shared/database/plans/stages';
import {
    getAllPlans,
} from '@shared/database/plans/planCrud';

const TABS = [
    { key: 'thought', label: '想法', icon: 'bulb-outline', color: '#6366F1' },
    { key: 'entity', label: '实体', icon: 'cube-outline', color: '#F59E0B' },
    { key: 'goal', label: '目标', icon: 'flag-outline', color: '#8B5CF6' },
    { key: 'project', label: '项目', icon: 'layers-outline', color: '#3B82F6' },
    { key: 'action', label: '行动', icon: 'flash-outline', color: '#10B981' },
];

const ImportCardModal = ({ visible, onClose, boardId, existingCardIds = [], onImported }) => {
    const [activeTab, setActiveTab] = useState('thought');
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const inputRef = useRef(null);

    // 搜索/加载数据
    const loadData = useCallback(async (tab, text) => {
        try {
            let data = [];
            switch (tab) {
                case 'thought': {
                    const all = await searchThoughts(text);
                    data = all.filter(t =>
                        !existingCardIds.includes(t.id) &&
                        t.type === 'thought' &&
                        !t.parent_id
                    );
                    break;
                }
                case 'entity': {
                    // 从 items 表搜索实体
                    const items = text
                        ? await db.getAllAsync(
                            "SELECT * FROM items WHERE title LIKE ? AND status != '待购买' ORDER BY created_at DESC",
                            `%${text}%`
                        )
                        : await db.getAllAsync(
                            "SELECT * FROM items WHERE status != '待购买' ORDER BY created_at DESC LIMIT 50"
                        );
                    data = items.filter(i => !existingCardIds.includes(`entity_${i.id}`));
                    break;
                }
                case 'goal': {
                    const goals = await getAllGoals();
                    data = text
                        ? goals.filter(g => g.title?.toLowerCase().includes(text.toLowerCase()))
                        : goals;
                    data = data.filter(g => !existingCardIds.includes(`plan_${g.id}`));
                    break;
                }
                case 'project': {
                    const all = await getAllPlans();
                    const projects = all.filter(p => p.type === 'project');
                    data = text
                        ? projects.filter(p => p.title?.toLowerCase().includes(text.toLowerCase()))
                        : projects;
                    data = data.filter(p => !existingCardIds.includes(`plan_${p.id}`));
                    break;
                }
                case 'action': {
                    const all = await getAllPlans();
                    const actions = all.filter(p => p.type === 'habit');
                    data = text
                        ? actions.filter(a => a.title?.toLowerCase().includes(text.toLowerCase()))
                        : actions;
                    data = data.filter(a => !existingCardIds.includes(`plan_${a.id}`));
                    break;
                }
            }
            setResults(data);
        } catch (e) {
            console.error('ImportCardModal loadData error:', e);
            setResults([]);
        }
    }, [existingCardIds]);

    // Tab 切换 / 搜索文本变化
    useEffect(() => {
        if (visible) {
            loadData(activeTab, query);
        }
    }, [visible, activeTab, query, loadData]);

    useEffect(() => {
        if (visible) {
            setQuery('');
            setActiveTab('thought');
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [visible]);

    // 选中导入
    const handleSelect = useCallback(async (item) => {
        const x = 900 + Math.random() * 200;
        const y = 900 + Math.random() * 200;

        switch (activeTab) {
            case 'thought':
                await importCardToBoard(item.id, boardId, x, y);
                break;
            case 'entity': {
                // 实体：更新 board_x, board_y
                await db.runAsync(
                    "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
                    x, y, item.id
                );
                break;
            }
            case 'goal':
            case 'project':
            case 'action':
                await importPlanToBoard(item.id, boardId, x, y);
                break;
        }

        onImported?.();
        onClose();
    }, [activeTab, boardId, onImported, onClose]);

    // 获取显示信息
    const getItemInfo = useCallback((item) => {
        switch (activeTab) {
            case 'thought': {
                const preview = item.content
                    ? item.content.replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 50)
                    : '';
                return { title: item.title || '无题', preview };
            }
            case 'entity':
                return { title: item.title || '无名实体', preview: item.subtitle || item.status || '' };
            case 'goal':
                return { title: item.title || '未命名目标', preview: item.status === 'done' ? '已完成' : '' };
            case 'project':
                return { title: item.title || '未命名项目', preview: item.status === 'done' ? '已完成' : '' };
            case 'action':
                return { title: item.title || '未命名行动', preview: item.status === 'done' ? '已完成' : '' };
            default:
                return { title: item.title || '', preview: '' };
        }
    }, [activeTab]);

    const currentTab = TABS.find(t => t.key === activeTab);

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <View style={styles.sheet}>
                    {/* 标题栏 */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>导入卡片</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close-circle" size={28} color="#C7C7CC" />
                        </TouchableOpacity>
                    </View>

                    {/* Tab 栏 */}
                    <View style={styles.tabBar}>
                        {TABS.map(tab => (
                            <TouchableOpacity
                                key={tab.key}
                                style={[
                                    styles.tab,
                                    activeTab === tab.key && [styles.tabActive, { backgroundColor: tab.color + '15' }],
                                ]}
                                onPress={() => setActiveTab(tab.key)}
                            >
                                <Ionicons
                                    name={tab.icon}
                                    size={16}
                                    color={activeTab === tab.key ? tab.color : '#9CA3AF'}
                                />
                                <Text style={[
                                    styles.tabLabel,
                                    activeTab === tab.key && { color: tab.color, fontWeight: '600' },
                                ]}>
                                    {tab.label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* 搜索框 */}
                    <View style={styles.searchBar}>
                        <Ionicons name="search" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
                        <TextInput
                            ref={inputRef}
                            style={styles.searchInput}
                            placeholder={`搜索${currentTab?.label || ''}...`}
                            placeholderTextColor="#9CA3AF"
                            value={query}
                            onChangeText={setQuery}
                            returnKeyType="search"
                        />
                        {query.length > 0 && (
                            <TouchableOpacity onPress={() => setQuery('')}>
                                <Ionicons name="close-circle" size={18} color="#C7C7CC" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* 结果列表 */}
                    <FlatList
                        data={results}
                        keyExtractor={item => item.id}
                        style={styles.listContainer}
                        contentContainerStyle={styles.listContent}
                        initialNumToRender={10}
                        maxToRenderPerBatch={5}
                        ListEmptyComponent={
                            <Text style={styles.empty}>{query ? '无匹配结果' : '暂无可导入的卡片'}</Text>
                        }
                        renderItem={({ item }) => {
                            const info = getItemInfo(item);
                            return (
                                <TouchableOpacity style={styles.resultItem} onPress={() => handleSelect(item)}>
                                    <View style={[styles.typeDot, { backgroundColor: currentTab?.color || '#6366F1' }]} />
                                    <View style={styles.flex1}>
                                        <Text style={styles.resultTitle} numberOfLines={1}>{info.title}</Text>
                                        {info.preview ? <Text style={styles.resultPreview} numberOfLines={1}>{info.preview}</Text> : null}
                                    </View>
                                    <Ionicons name="add-circle-outline" size={22} color={currentTab?.color || '#6366F1'} />
                                </TouchableOpacity>
                            );
                        }}
                    />
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1, justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    sheet: {
        height: '70%', backgroundColor: '#FFF',
        borderTopLeftRadius: 20, borderTopRightRadius: 20,
        paddingTop: 8,
    },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingVertical: 10,
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E' },
    tabBar: {
        flexDirection: 'row', paddingHorizontal: 12, marginBottom: 8, gap: 4,
    },
    tab: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 8, borderRadius: 10, gap: 4,
    },
    tabActive: {
        borderRadius: 10,
    },
    tabLabel: { fontSize: 12, color: '#9CA3AF' },
    searchBar: {
        flexDirection: 'row', alignItems: 'center',
        marginHorizontal: 16, marginBottom: 10,
        backgroundColor: '#F2F2F7', borderRadius: 12, paddingHorizontal: 12, height: 42,
    },
    searchInput: { flex: 1, fontSize: 15, color: '#1C1C1E' },
    resultItem: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 12, paddingHorizontal: 20, gap: 10,
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F2F2F7',
    },
    typeDot: { width: 6, height: 6, borderRadius: 3 },
    resultTitle: { fontSize: 15, fontWeight: '600', color: '#1C1C1E', marginBottom: 2 },
    resultPreview: { fontSize: 13, color: '#6B7280' },
    empty: { textAlign: 'center', color: '#9CA3AF', marginTop: 40, fontSize: 14 },
    flex1: { flex: 1 },
    listContainer: { flex: 1 },
    listContent: { paddingBottom: 20 },
});

export default ImportCardModal;
