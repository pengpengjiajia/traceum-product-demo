/**
 * SearchOverlay.js
 *
 * 模块化搜索覆盖层 — 全屏 Modal，各页面传入自己的数据/搜索函数和渲染函数。
 * 使用方式：
 *   <SearchOverlay
 *     visible={searchVisible}
 *     onClose={() => setSearchVisible(false)}
 *     data={items}
 *     filterFn={(item, query) => item.title?.includes(query)}
 *     searchFn={async (query) => searchItems(query)}
 *     renderItem={({ item, closeSearch }) => <MyItemCard item={item} onNavigateStart={closeSearch} />}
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
import { useLanguage } from "@shared/i18n/LanguageContext";

const DEFAULT_SEARCH_DEBOUNCE_MS = 120;

const SearchOverlay = ({
    visible,
    onClose,
    data = [],
    filterFn,
    searchFn,
    searchDebounceMs = DEFAULT_SEARCH_DEBOUNCE_MS,
    renderItem,
    placeholder,
    keyExtractor = (item) => item.id,
    numColumns,
    columnWrapperStyle,
    ListHeaderComponent,
    contentContainerStyle,
}) => {
    const [query, setQuery] = useState("");
    const [asyncResults, setAsyncResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const inputRef = useRef(null);
    const requestSeqRef = useRef(0);
    const insets = useSafeAreaInsets();
    const { t } = useLanguage();
    const resolvedPlaceholder = placeholder ?? t("common.searchPlaceholder", "搜索...");
    const searchBarTopPadding = insets.top + searchOverlaySearchBarPaddingTop;

    // 每次打开时清空搜索词并聚焦
    useEffect(() => {
        if (visible) {
            setQuery("");
            setAsyncResults([]);
            setIsSearching(false);
            setTimeout(() => inputRef.current?.focus(), 200);
        }
    }, [visible]);

    // 异步搜索：用于想法/仓库这类全局 DB 搜索；空 query 仍然不展示全量数据。
    useEffect(() => {
        if (!searchFn) {
            setAsyncResults([]);
            setIsSearching(false);
            return undefined;
        }

        const trimmedQuery = query.trim();
        const requestSeq = requestSeqRef.current + 1;
        requestSeqRef.current = requestSeq;

        if (!visible || !trimmedQuery) {
            setAsyncResults([]);
            setIsSearching(false);
            return undefined;
        }

        setAsyncResults([]);
        setIsSearching(true);
        const timer = setTimeout(async () => {
            try {
                const results = await searchFn(trimmedQuery);
                if (requestSeqRef.current === requestSeq) {
                    setAsyncResults(Array.isArray(results) ? results : []);
                    setIsSearching(false);
                }
            } catch (error) {
                console.error("SearchOverlay search failed:", error);
                if (requestSeqRef.current === requestSeq) {
                    setAsyncResults([]);
                    setIsSearching(false);
                }
            }
        }, searchDebounceMs);

        return () => clearTimeout(timer);
    }, [query, searchDebounceMs, searchFn, visible]);

    // 本地过滤数据：保留给规划等已经传入完整列表的页面。
    const syncFiltered = useMemo(() => {
        if (searchFn) return [];
        const trimmedQuery = query.trim();
        if (!trimmedQuery) return [];
        if (!filterFn) {
            // 默认：按 title 模糊匹配
            const q = trimmedQuery.toLowerCase();
            return data.filter((item) => item.title?.toLowerCase().includes(q));
        }
        return data.filter((item) => filterFn(item, trimmedQuery));
    }, [data, query, filterFn, searchFn]);

    const filtered = searchFn ? asyncResults : syncFiltered;

    const handleClose = useCallback(() => {
        Keyboard.dismiss();
        setQuery("");
        setAsyncResults([]);
        setIsSearching(false);
        onClose?.();
    }, [onClose]);

    const renderSearchItem = useCallback(
        (info) => renderItem?.({ ...info, closeSearch: handleClose }),
        [handleClose, renderItem],
    );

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
                            placeholder={resolvedPlaceholder}
                            placeholderTextColor="#C7C7CC"
                            returnKeyType="search"
                            onSubmitEditing={() => Keyboard.dismiss()}
                            autoCorrect={false}
                            clearButtonMode="while-editing"
                        />
                    </View>
                    <Bounceable onPress={handleClose} style={styles.cancelBtn}>
                        <Text style={styles.cancelText}>{t("common.cancel", "取消")}</Text>
                    </Bounceable>
                </View>

                {/* 点击空白收起键盘 */}
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={{ flex: 1 }}>
                        <FlatList
                            data={filtered}
                            keyExtractor={keyExtractor}
                            renderItem={renderSearchItem}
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
                                query.trim() !== "" && !isSearching ? (
                                    <View style={styles.emptyPrompt}>
                                        <Text style={styles.emptyPromptText}>
                                            {t("common.noSearchResults", "没有找到匹配的内容")}
                                        </Text>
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
    emptyPrompt: {
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 80,
    },
    emptyPromptText: {
        fontSize: 15,
        color: "#C7C7CC",
        // system font (no fontFamily needed)
    },
});

export default SearchOverlay;
