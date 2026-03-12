/**
 * ImportCardModal — 搜索并导入已有卡片到白板
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
    View, Text, TextInput, FlatList, TouchableOpacity,
    Modal, StyleSheet, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { searchThoughts, importCardToBoard } from '@shared/database';

const ImportCardModal = ({ visible, onClose, boardId, existingCardIds = [], onImported }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const inputRef = useRef(null);

    // 搜索
    const handleSearch = useCallback(async (text) => {
        setQuery(text);
        const all = await searchThoughts(text);
        // 过滤掉已在白板中的 + pile/book/board 类型的
        const filtered = all.filter(t =>
            !existingCardIds.includes(t.id) &&
            t.type === 'thought' &&
            !t.parent_id // 只导入顶层独立卡片
        );
        setResults(filtered);
    }, [existingCardIds]);

    useEffect(() => {
        if (visible) {
            handleSearch('');
            setTimeout(() => inputRef.current?.focus(), 300);
        }
    }, [visible, handleSearch]);

    const handleSelect = useCallback(async (item) => {
        // 放到画布中央偏随机位置
        const x = 900 + Math.random() * 200;
        const y = 900 + Math.random() * 200;
        await importCardToBoard(item.id, boardId, x, y);
        onImported?.();
        onClose();
    }, [boardId, onImported, onClose]);

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.overlay}
            >
                <View style={styles.sheet}>
                    {/* 标题栏 */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>导入已有卡片</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close-circle" size={28} color="#C7C7CC" />
                        </TouchableOpacity>
                    </View>

                    {/* 搜索框 */}
                    <View style={styles.searchBar}>
                        <Ionicons name="search" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
                        <TextInput
                            ref={inputRef}
                            style={styles.searchInput}
                            placeholder="搜索想法标题或内容..."
                            placeholderTextColor="#9CA3AF"
                            value={query}
                            onChangeText={handleSearch}
                            returnKeyType="search"
                        />
                        {query.length > 0 && (
                            <TouchableOpacity onPress={() => handleSearch('')}>
                                <Ionicons name="close-circle" size={18} color="#C7C7CC" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* 结果列表 */}
                    <FlatList
                        data={results}
                        keyExtractor={item => item.id}
                        style={{ flex: 1 }}
                        contentContainerStyle={{ paddingBottom: 20 }}
                        initialNumToRender={10}
                        maxToRenderPerBatch={5}
                        ListEmptyComponent={
                            <Text style={styles.empty}>{query ? '无匹配结果' : '暂无可导入的卡片'}</Text>
                        }
                        renderItem={({ item }) => {
                            const preview = item.content
                                ? item.content.replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 50)
                                : '';
                            return (
                                <TouchableOpacity style={styles.resultItem} onPress={() => handleSelect(item)}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.resultTitle} numberOfLines={1}>{item.title || '无题'}</Text>
                                        {preview ? <Text style={styles.resultPreview} numberOfLines={1}>{preview}</Text> : null}
                                    </View>
                                    <Ionicons name="add-circle-outline" size={22} color="#6366F1" />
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
        height: '65%', backgroundColor: '#FFF',
        borderTopLeftRadius: 20, borderTopRightRadius: 20,
        paddingTop: 8,
    },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingVertical: 10,
    },
    headerTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E' },
    searchBar: {
        flexDirection: 'row', alignItems: 'center',
        marginHorizontal: 16, marginBottom: 10,
        backgroundColor: '#F2F2F7', borderRadius: 12, paddingHorizontal: 12, height: 42,
    },
    searchInput: { flex: 1, fontSize: 15, color: '#1C1C1E' },
    resultItem: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 12, paddingHorizontal: 20,
        borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F2F2F7',
    },
    resultTitle: { fontSize: 15, fontWeight: '600', color: '#1C1C1E', marginBottom: 2 },
    resultPreview: { fontSize: 13, color: '#6B7280' },
    empty: { textAlign: 'center', color: '#9CA3AF', marginTop: 40, fontSize: 14 },
});

export default ImportCardModal;
