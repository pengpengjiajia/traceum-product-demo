import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions, Alert, ActionSheetIOS, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getWishlistItems, insertItem, updateItem, moveItem, deleteItem, getCategoriesWithItems } from '@shared/database';

const SCREEN_WIDTH = Dimensions.get('window').width;
const DRAWER_WIDTH = SCREEN_WIDTH * 0.75;
const PADDING_H = 16;
const GAP = 10;
const COLUMN_COUNT = 2;
const ITEM_WIDTH = (DRAWER_WIDTH - PADDING_H * 2 - GAP * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

export default function WishlistView({ isVisible }) {
    const navigation = useNavigation();
    const [wishlistItems, setWishlistItems] = useState([]);

    const loadData = async () => {
        const items = await getWishlistItems();
        setWishlistItems(items);
    };

    useEffect(() => {
        if (isVisible) loadData();
    }, [isVisible]);

    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            if (isVisible) loadData();
        });
        return unsubscribe;
    }, [navigation, isVisible]);

    const handleAddItem = () => {
        navigation.navigate('AddItem', {
            onSave: async (newItem) => {
                await insertItem(newItem.categoryId || null, newItem);
                loadData();
            },
            item: { status: '待购买' }
        });
    };

    const handlePressItem = (item) => {
        navigation.navigate('AddItem', {
            item,
            onSave: async (newItem) => {
                if (newItem.categoryId) {
                    await updateItem(newItem);
                    await moveItem(newItem.id, newItem.categoryId);
                } else {
                    await updateItem(newItem);
                }
                loadData();
            },
            onDelete: async () => {
                await deleteItem(item.id);
                loadData();
            }
        });
    };

    const handleConvertToItem = async (item) => {
        try {
            const cats = await getCategoriesWithItems();
            const rootCats = cats.filter(c => !c.parent_id);
            if (rootCats.length === 0) {
                Alert.alert('提示', '请先创建一个分类');
                return;
            }
            const options = [...rootCats.map(c => c.title), '取消'];
            const cancelIndex = options.length - 1;

            if (Platform.OS === 'ios') {
                ActionSheetIOS.showActionSheetWithOptions(
                    {
                        title: `将「${item.title}」转为正式实体`,
                        message: '选择要归入的分类',
                        options,
                        cancelButtonIndex: cancelIndex,
                    },
                    async (buttonIndex) => {
                        if (buttonIndex !== cancelIndex) {
                            const targetCat = rootCats[buttonIndex];
                            await updateItem({ ...item, status: '正在使用' });
                            await moveItem(item.id, targetCat.id);
                            loadData();
                        }
                    }
                );
            } else {
                Alert.alert(
                    `将「${item.title}」转为正式实体`,
                    '选择要归入的分类',
                    [
                        ...rootCats.map(cat => ({
                            text: cat.title,
                            onPress: async () => {
                                await updateItem({ ...item, status: '正在使用' });
                                await moveItem(item.id, cat.id);
                                loadData();
                            },
                        })),
                        { text: '取消', style: 'cancel' },
                    ]
                );
            }
        } catch (e) {
            console.error('Convert to item failed:', e);
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => handlePressItem(item)}
            onLongPress={() => handleConvertToItem(item)}
            activeOpacity={0.7}
        >
            <View style={styles.imageContainer}>
                {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.image} />
                ) : (
                    <View style={styles.placeholderImage}>
                        <View style={styles.placeholderCircle}>
                            <Ionicons name="gift-outline" size={24} color="#C5A880" />
                        </View>
                    </View>
                )}
            </View>
            <View style={styles.cardContent}>
                <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
                {item.price ? (
                    <Text style={styles.price}>¥{item.price}</Text>
                ) : null}
                {item.purchaseTags && item.purchaseTags.length > 0 && (
                    <View style={styles.tagRow}>
                        {item.purchaseTags.slice(0, 2).map((tag, index) => (
                            <View key={index} style={styles.miniTag}>
                                <Text style={styles.miniTagText}>{tag}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Stats bar */}
            <View style={styles.statsBar}>
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>{wishlistItems.length}</Text>
                    <Text style={styles.statLabel}>心愿</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                    <Text style={styles.statNumber}>
                        {wishlistItems.filter(i => i.price).reduce((sum, i) => sum + (parseFloat(i.price) || 0), 0).toFixed(0)}
                    </Text>
                    <Text style={styles.statLabel}>总价</Text>
                </View>
            </View>

            <FlatList
                data={[...wishlistItems, { id: 'ADD_BUTTON' }]}
                renderItem={({ item }) => {
                    if (item.id === 'ADD_BUTTON') {
                        return (
                            <TouchableOpacity style={[styles.card, styles.addCard]} onPress={handleAddItem} activeOpacity={0.7}>
                                <View style={styles.addCircle}>
                                    <Ionicons name="add" size={22} color="#C5A880" />
                                </View>
                                <Text style={styles.addText}>添加心愿</Text>
                            </TouchableOpacity>
                        );
                    }
                    return renderItem({ item });
                }}
                keyExtractor={item => item.id}
                numColumns={COLUMN_COUNT}
                contentContainerStyle={styles.listContent}
                columnWrapperStyle={{ gap: GAP }}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: PADDING_H,
        paddingTop: 4,
    },
    statsBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(197, 168, 128, 0.08)',
        borderRadius: 12,
        paddingVertical: 10,
        marginBottom: 14,
    },
    statItem: {
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    statNumber: {
        fontSize: 18,
        fontWeight: '700',
        color: '#2A303C',
        fontFamily: 'NotoSerifSC_700Bold',
    },
    statLabel: {
        fontSize: 11,
        color: '#8E8E93',
        marginTop: 2,
    },
    statDivider: {
        width: 1,
        height: 24,
        backgroundColor: 'rgba(197, 168, 128, 0.2)',
    },
    listContent: {
        paddingBottom: 100,
    },
    card: {
        width: ITEM_WIDTH,
        backgroundColor: '#FFF',
        borderRadius: 14,
        marginBottom: GAP,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    addCard: {
        height: ITEM_WIDTH * 1.2,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(197, 168, 128, 0.06)',
        borderWidth: 1.5,
        borderColor: 'rgba(197, 168, 128, 0.2)',
        borderStyle: 'dashed',
    },
    addCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(197, 168, 128, 0.12)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
    },
    addText: {
        color: '#C5A880',
        fontSize: 12,
        fontWeight: '600',
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#F8F7F5',
    },
    image: {
        width: '100%',
        height: '100%',
    },
    placeholderImage: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F8F7F5',
    },
    placeholderCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(197, 168, 128, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardContent: {
        padding: 10,
    },
    title: {
        fontSize: 13,
        fontWeight: '600',
        color: '#2A303C',
        marginBottom: 4,
        lineHeight: 18,
    },
    price: {
        fontSize: 13,
        color: '#C5A880',
        fontWeight: '700',
        marginBottom: 4,
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
        marginTop: 2,
    },
    miniTag: {
        backgroundColor: 'rgba(197, 168, 128, 0.1)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    miniTagText: {
        fontSize: 10,
        color: '#A89070',
    },
});
