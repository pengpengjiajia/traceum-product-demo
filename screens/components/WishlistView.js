import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getWishlistItems, insertItem, updateItem, moveItem, deleteItem } from '../../database';

const COLORS = {
    background: '#F7F5F2',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    cardBg: '#FFF',
    accent: '#9AADBC',
};

const SCREEN_WIDTH = Dimensions.get('window').width;
const COLUMN_COUNT = 2;
const GAP = 15;
const ITEM_WIDTH = (SCREEN_WIDTH - 40 - (GAP * (COLUMN_COUNT - 1))) / COLUMN_COUNT;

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



    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => handlePressItem(item)}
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
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>心愿单</Text>
                    <Text style={styles.headerSubtitle}>种草中 · 冷静期</Text>
                </View>
                {/* Add Button */}
            </View>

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
        backgroundColor: COLORS.background, // Match items screen bg
        paddingHorizontal: 20,
        paddingTop: 10,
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
