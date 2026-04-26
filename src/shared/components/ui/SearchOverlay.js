/**
 * SearchOverlay.js
 *
 * 模块化搜索覆盖层 — 全屏 Modal，各页面传入自己的数据 + 过滤 + 渲染函数。
 * 使用方式：
 *   <SearchOverlay
 *     visible={searchVisible}
 *     onClose={() => setSearchVisible(false)}
 *     data={items}
 *     filterFn={(item, query) => item.title?.includes(query)}
 *     renderItem={(item) => <MyItemCard item={item} />}
 *     placeholder="搜索..."
 *     keyExtractor={(item) => item.id}
 *   />
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import {
    View,
    Text,
    TextInput,
    FlatList,
    ScrollView,
    Modal,
    StyleSheet,
    Keyboard,
    TouchableWithoutFeedback,
    StatusBar,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import Bounceable from './Bounceable';
import { searchOverlaySearchBarPaddingTop } from "@shared/platform/platformCapabilities";

const SearchOverlay = ({
    visible,
    onClose,
    data = [],
    filterFn,
    renderItem,
    placeholder = "搜索...",
    keyExtractor = (item) => item.id,
    numColumns,
    columnWrapperStyle,
    ListHeaderComponent,
    contentContainerStyle,
    filters,         // [{ label: '正在使用', value: '正在使用' }, ...]
    onFilterChange,  // (activeFilter) => void
}) => {
    const [query, setQuery] = useState("");
    const [activeFilter, setActiveFilter] = useState(null);
    const inputRef = useRef(null);
    const onFilterChangeRef = useRef(onFilterChange);
    const insets = useSafeAreaInsets();
    const searchBarTopPadding = insets.top + searchOverlaySearchBarPaddingTop;

    useEffect(() => {
        onFilterChangeRef.current = onFilterChange;
    }, [onFilterChange]);

    // 每次打开时清空搜索词并聚焦
    useEffect(() => {
        if (visible) {
            setQuery("");
            setActiveFilter(null);
            onFilterChangeRef.current?.(null);
            setTimeout(() => inputRef.current?.focus(), 200);
        }
    }, [visible]);

    // 过滤数据
    const filtered = useMemo(() => {
        if (!query.trim()) return data;
        if (!filterFn) {
            // 默认：按 title 模糊匹配
            const q = query.toLowerCase();
            return data.filter((item) => item.title?.toLowerCase().includes(q));
        }
        return data.filter((item) => filterFn(item, query));
    }, [data, query, filterFn]);

    const handleClose = useCallback(() => {
        Keyboard.dismiss();
        setQuery("");
        setActiveFilter(null);
        onFilterChange?.(null);
        onClose?.();
    }, [onClose, onFilterChange]);

    const handleFilterPress = useCallback((filterValue) => {
        const newFilter = activeFilter === filterValue ? null : filterValue;
        setActiveFilter(newFilter);
        onFilterChange?.(newFilter);
    }, [activeFilter, onFilterChange]);

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={handleClose}
        >
            <SafeAreaView edges={["left", "right", "bottom"]} style={styles.container}>
                <StatusBar barStyle="dark-content" />

                {/* 搜索栏 */}
                <View
                    style={[
                        styles.searchBar,
                        {
                            paddingTop: searchBarTopPadding,
                        },
                    ]}
                >
                    <View style={styles.inputWrapper}>
                        <Ionicons
                            name="search"
                            size={18}
                            color="#8E8E93"
                            style={{ marginRight: 8 }}
                        />
                        <TextInput
                            ref={inputRef}
                            style={styles.input}
                            value={query}
                            onChangeText={setQuery}
                            placeholder={placeholder}
                            placeholderTextColor="#C7C7CC"
                            returnKeyType="search"
                            onSubmitEditing={() => Keyboard.dismiss()}
                            autoCorrect={false}
                            clearButtonMode="while-editing"
                        />
                    </View>
                    <Bounceable onPress={handleClose} style={styles.cancelBtn}>
                        <Text style={styles.cancelText}>取消</Text>
                    </Bounceable>
                </View>

                {/* 过滤标签条 */}
                {filters && filters.length > 0 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={{ paddingHorizontal: 16, paddingBottom: 8 }}
                        contentContainerStyle={{ gap: 8 }}
                    >
                        {filters.map((f) => (
                            <Bounceable
                                key={f.value}
                                onPress={() => handleFilterPress(f.value)}
                                style={{
                                    paddingHorizontal: 14,
                                    paddingVertical: 6,
                                    borderRadius: 20,
                                    backgroundColor: activeFilter === f.value ? '#007AFF' : '#EFEFF0',
                                }}
                            >
                                <Text style={{
                                    fontSize: 13,
                                    color: activeFilter === f.value ? '#FFF' : '#666',
                                    fontWeight: activeFilter === f.value ? '600' : '400',
                                }}>
                                    {f.label}
                                </Text>
                            </Bounceable>
                        ))}
                    </ScrollView>
                )}

                {/* 结果统计 */}
                {query.trim() !== "" && (
                    <View style={styles.resultHint}>
                        <Text style={styles.resultHintText}>
                            {filtered.length > 0
                                ? `找到 ${filtered.length} 个结果`
                                : "没有找到匹配的内容"}
                        </Text>
                    </View>
                )}

                {/* 点击空白收起键盘 */}
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={{ flex: 1 }}>
                        <FlatList
                            data={filtered}
                            keyExtractor={keyExtractor}
                            renderItem={renderItem}
                            numColumns={numColumns}
                            columnWrapperStyle={numColumns > 1 ? columnWrapperStyle : undefined}
                            contentContainerStyle={[
                                { paddingHorizontal: 12, paddingBottom: 100, paddingTop: 8 },
                                contentContainerStyle,
                            ]}
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="on-drag"
                            showsVerticalScrollIndicator={false}
                            initialNumToRender={10}
                            maxToRenderPerBatch={5}
                            windowSize={5}
                            removeClippedSubviews={true}
                            ListHeaderComponent={ListHeaderComponent}
                            ListEmptyComponent={
                                query.trim() === "" ? (
                                    <View style={styles.emptyPrompt}>
                                        <Ionicons name="search-outline" size={48} color="#D1D1D6" />
                                        <Text style={styles.emptyPromptText}>输入关键词开始搜索</Text>
                                    </View>
                                ) : null
                            }
                        />
                    </View>
                </TouchableWithoutFeedback>
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#F7F7F7",
    },
    searchBar: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingBottom: 12,
        backgroundColor: "#F7F7F7",
    },
    inputWrapper: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#EFEFF0",
        borderRadius: 20,
        paddingHorizontal: 12,
        height: 40,
    },
    input: {
        flex: 1,
        fontSize: 17,
        color: "#1C1C1E",
        // system font (no fontFamily needed)
        padding: 0,
    },
    cancelBtn: {
        marginLeft: 12,
        paddingVertical: 8,
        paddingHorizontal: 4,
    },
    cancelText: {
        fontSize: 17,
        color: "#007AFF",
        // system font (no fontFamily needed)
    },
    resultHint: {
        paddingHorizontal: 20,
        paddingBottom: 8,
    },
    resultHintText: {
        fontSize: 13,
        color: "#8E8E93",
        // system font (no fontFamily needed)
    },
    emptyPrompt: {
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 80,
    },
    emptyPromptText: {
        fontSize: 15,
        color: "#C7C7CC",
        marginTop: 16,
        // system font (no fontFamily needed)
    },
});

export default SearchOverlay;
