import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions, SafeAreaView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import * as db from '../database';

const { width } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const ITEM_WIDTH = width / COLUMN_COUNT;

// 双分区：落灰阁 (冷落期) 和 告别馆 (告别)
const ZONES = {
    DUSTY: 'dusty',    // 落灰阁
    FAREWELL: 'farewell' // 告别馆
};

export default function MuseumScreen({ navigation }) {
    const { theme } = useTheme();
    const [activeZone, setActiveZone] = useState(ZONES.DUSTY);
    const [dustyItems, setDustyItems] = useState([]);
    const [farewellItems, setFarewellItems] = useState([]);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            loadMuseumItems();
        });
        return unsubscribe;
    }, [navigation]);

    const loadMuseumItems = async () => {
        try {
            const allCats = await db.getCategoriesWithItems();
            let candidates = [];
            const traverse = (cats) => {
                cats.forEach(c => {
                    if (c.items) candidates.push(...c.items);
                    if (c.children) traverse(c.children);
                });
            };
            traverse(allCats);

            // 分类到两个区域
            const dusty = candidates.filter(i => i.status === '冷落期');
            const farewell = candidates.filter(i => i.status === '告别');

            // 按日期排序（最新的在前）
            dusty.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
            farewell.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

            setDustyItems(dusty);
            setFarewellItems(farewell);
        } catch (e) {
            console.error("Failed to load museum items", e);
        }
    };

    // 当前展示的物品
    const currentItems = activeZone === ZONES.DUSTY ? dustyItems : farewellItems;

    // 渲染单个物品卡片
    const renderItem = ({ item }) => {
        const isFarewell = item.status === '告别';

        return (
            <TouchableOpacity
                style={[styles.itemGrid, { borderColor: theme.colors.line }]}
                onPress={() => navigation.navigate('MuseumDetail', { item })}
            >
                {item.image ? (
                    <Image
                        source={{ uri: item.image }}
                        style={[
                            styles.itemImage,
                            isFarewell && styles.farewellImage // 告别物品添加复古效果
                        ]}
                    />
                ) : (
                    <View style={[styles.itemImage, { backgroundColor: theme.colors.backgroundSecondary, justifyContent: 'center', alignItems: 'center' }]}>
                        <Ionicons
                            name={isFarewell ? "image-outline" : "cube-outline"}
                            size={24}
                            color={theme.colors.secondaryText}
                        />
                    </View>
                )}

                {/* 落灰图标 */}
                {!isFarewell && (
                    <View style={styles.dustyBadge}>
                        <Text style={styles.dustyIcon}>🍂</Text>
                    </View>
                )}

                {/* 老照片标记 */}
                {isFarewell && (
                    <View style={styles.farewellBadge}>
                        <Text style={styles.farewellIcon}>📸</Text>
                    </View>
                )}

                <View style={[styles.overlay, isFarewell && styles.farewellOverlay]}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                </View>
            </TouchableOpacity>
        );
    };

    // 空状态提示
    const renderEmpty = () => {
        const isDustyZone = activeZone === ZONES.DUSTY;
        return (
            <View style={styles.emptyContainer}>
                <Ionicons
                    name={isDustyZone ? "leaf-outline" : "albums-outline"}
                    size={64}
                    color={theme.colors.secondaryText}
                />
                <Text style={[styles.emptyText, { color: theme.colors.secondaryText }]}>
                    {isDustyZone ? '这里空空如也...' : '还没有告别的物品'}
                </Text>
                <Text style={[styles.emptySubText, { color: theme.colors.secondaryText }]}>
                    {isDustyZone
                        ? '暂时被遗忘的物品会出现在这里'
                        : '完成使命的物品将永久珍藏于此'
                    }
                </Text>
            </View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <SafeAreaView style={{ flex: 1 }}>
                {/* Header */}
                <View style={[styles.header, { borderBottomColor: theme.colors.line }]}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color={theme.colors.primaryText} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, { color: theme.colors.primaryText }]}>旧物博物馆</Text>
                    <View style={{ width: 40 }} />
                </View>

                {/* Segmented Control - 双分区切换 */}
                <View style={styles.segmentedContainer}>
                    <TouchableOpacity
                        style={[
                            styles.segmentBtn,
                            activeZone === ZONES.DUSTY && styles.segmentBtnActive
                        ]}
                        onPress={() => setActiveZone(ZONES.DUSTY)}
                    >
                        <Text style={styles.segmentEmoji}>🍂</Text>
                        <Text style={[
                            styles.segmentText,
                            activeZone === ZONES.DUSTY && styles.segmentTextActive
                        ]}>
                            落灰阁
                        </Text>
                        <Text style={styles.segmentCount}>({dustyItems.length})</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.segmentBtn,
                            activeZone === ZONES.FAREWELL && styles.segmentBtnActive
                        ]}
                        onPress={() => setActiveZone(ZONES.FAREWELL)}
                    >
                        <Text style={styles.segmentEmoji}>📸</Text>
                        <Text style={[
                            styles.segmentText,
                            activeZone === ZONES.FAREWELL && styles.segmentTextActive
                        ]}>
                            告别馆
                        </Text>
                        <Text style={styles.segmentCount}>({farewellItems.length})</Text>
                    </TouchableOpacity>
                </View>

                {/* 分区描述 */}
                <Text style={[styles.zoneDesc, { color: theme.colors.secondaryText }]}>
                    {activeZone === ZONES.DUSTY
                        ? '暂时被遗忘的物品，等待重拾'
                        : '完成使命的物品，永久珍藏的回忆'
                    }
                </Text>

                {/* 物品列表 */}
                {currentItems.length === 0 ? (
                    renderEmpty()
                ) : (
                    <FlatList
                        data={currentItems}
                        renderItem={renderItem}
                        keyExtractor={item => item.id}
                        numColumns={COLUMN_COUNT}
                        contentContainerStyle={{ padding: 2 }}
                    />
                )}
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 0.5,
    },
    backBtn: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
    },
    // Segmented Control 样式
    segmentedContainer: {
        flexDirection: 'row',
        marginHorizontal: 16,
        marginTop: 16,
        backgroundColor: '#F0F0F0',
        borderRadius: 12,
        padding: 4,
    },
    segmentBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 10,
    },
    segmentBtnActive: {
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    segmentEmoji: {
        fontSize: 16,
        marginRight: 4,
    },
    segmentText: {
        fontSize: 14,
        color: '#8E8E93',
        fontWeight: '600',
    },
    segmentTextActive: {
        color: '#4A4A4A',
        fontWeight: '700',
    },
    segmentCount: {
        fontSize: 12,
        color: '#8E8E93',
        marginLeft: 4,
    },
    zoneDesc: {
        textAlign: 'center',
        fontSize: 12,
        marginVertical: 12,
        fontStyle: 'italic',
    },
    // 物品卡片
    itemGrid: {
        width: ITEM_WIDTH,
        height: ITEM_WIDTH * 1.2,
        padding: 4,
        position: 'relative',
    },
    itemImage: {
        width: '100%',
        height: '100%',
        borderRadius: 8,
    },
    farewellImage: {
        opacity: 0.85, // 略微褪色效果
    },
    overlay: {
        position: 'absolute',
        bottom: 8,
        left: 8,
        right: 8,
        backgroundColor: 'rgba(0,0,0,0.6)',
        borderRadius: 4,
        padding: 4,
    },
    farewellOverlay: {
        backgroundColor: 'rgba(93, 64, 55, 0.8)', // 复古棕色
    },
    itemTitle: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    // 落灰徽章
    dustyBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 10,
        padding: 2,
    },
    dustyIcon: {
        fontSize: 14,
    },
    // 告别徽章
    farewellBadge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 10,
        padding: 2,
    },
    farewellIcon: {
        fontSize: 14,
    },
    // 空状态
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        marginTop: 16,
    },
    emptySubText: {
        fontSize: 13,
        marginTop: 8,
        textAlign: 'center',
    }
});
