import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions, Alert, ActionSheetIOS, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getWishlistItems, insertItem, updateItem, moveItem, deleteItem, getCategoriesWithItems } from '@shared/database';

const COLORS = {
    background: '#F7F5F2',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    cardBg: '#FFF',
    accent: '#9AADBC',
};

const SCREEN_WIDTH = Dimensions.get('window').width;
const DRAWER_WIDTH = SCREEN_WIDTH * 0.75; // Drawer is 75% of screen
const COLUMN_COUNT = 2;
const GAP = 10;
const ITEM_WIDTH = (DRAWER_WIDTH - 24 - (GAP * (COLUMN_COUNT - 1))) / COLUMN_COUNT; // 24 = 12px padding * 2

export default function WishlistView({ isVisible }) {
    const navigation = useNavigation();
    const [wishlistItems, setWishlistItems] = useState([]);

    const loadData = async () => {
        const items = await getWishlistItems();
        setWishlistItems(items);
    };

    useEffect(() => {
        if (isVisible) {
            loadData();
        }
    }, [isVisible]);

    // Use focus listener to reload when coming back from Add/Edit
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            if (isVisible) loadData();
        });
        return unsubscribe;
    }, [navigation, isVisible]);


    const handleAddItem = () => {
        navigation.navigate('AddItem', {
            onSave: async (newItem) => {
                // If it's a new item (no ID yet, though AddItem might generate one locally, usually logic is separate)
                // Actually AddItemScreen usually sends back object. ID might be missing or temp.
                // insertItem(categoryId, parentId, item) generates ID if missing.

                // For Wishlist items, categoryId is null unless "Purchased" (newItem.categoryId set)
                await insertItem(newItem.categoryId || null, newItem);
                loadData();
            },
            // Pre-set status for new item
            item: { status: '待购买' }
        });
    };

    const handlePressItem = (item) => {
        navigation.navigate('AddItem', {
            item,
            onSave: async (newItem) => {
                if (newItem.categoryId) {
                    // If categoryId is returned, it means it was moved (e.g. Purchased)
                    // Update content first
                    await updateItem(newItem); // Updates title, status, etc.
                    // Move to new category
                    await moveItem(newItem.id, newItem.categoryId);
                } else {
                    // Just update details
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

    // 一键转为实体
    const handleConvertToItem = async (item) => {
        try {
            const cats = await getCategoriesWithItems();
            // Flatten to root categories only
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
            activeOpacity={0.8}
        >
            <View style={styles.imageContainer}>
                {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.image} />
                ) : (
                    <View style={styles.placeholderImage}>
                        <Ionicons name="gift-outline" size={30} color={COLORS.accent + '80'} />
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
            {/* Header removed - now shown in drawer header */}

            <FlatList
                data={[...wishlistItems, { id: 'ADD_BUTTON' }]}
                renderItem={({ item }) => {
                    if (item.id === 'ADD_BUTTON') {
                        return (
                            <TouchableOpacity style={[styles.card, styles.addCard]} onPress={handleAddItem}>
                                <Ionicons name="add" size={30} color={COLORS.accent} />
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
        backgroundColor: COLORS.background,
        paddingHorizontal: 12, // Reduced for drawer
        paddingTop: 5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: COLORS.primaryText,
    },
    headerSubtitle: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginTop: 4,
    },
    listContent: {
        paddingBottom: 100,
    },
    card: {
        width: ITEM_WIDTH,
        backgroundColor: COLORS.cardBg,
        borderRadius: 16,
        marginBottom: GAP,
        overflow: 'hidden',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
    addCard: {
        height: ITEM_WIDTH * 1.3, // Aspect ratio imitation
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#EBF0F3', // Slightly darker than white
        borderWidth: 1,
        borderColor: 'transparent',
    },
    addText: {
        marginTop: 8,
        color: COLORS.accent,
        fontSize: 14,
        fontWeight: '600',
    },
    imageContainer: {
        width: '100%',
        aspectRatio: 1,
        backgroundColor: '#F5F5F5',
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
    },
    cardContent: {
        padding: 12,
    },
    title: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.primaryText,
        marginBottom: 6,
    },
    price: {
        fontSize: 12,
        color: COLORS.accent,
        fontWeight: 'bold',
        marginBottom: 6,
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 4,
    },
    miniTag: {
        backgroundColor: '#F0F4F8',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    miniTagText: {
        fontSize: 10,
        color: COLORS.secondaryText,
    },
});
