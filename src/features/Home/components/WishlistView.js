import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Dimensions, Alert, ActionSheetIOS, Platform } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getWishlistItems, insertItem, updateItem, moveItem, deleteItem, getCategoriesWithItems } from '@shared/database';
import Bounceable from '@shared/components/ui/Bounceable';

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

    const renderItem = useCallback(({ item }) => (
        <Bounceable
            style={styles.card}
            onPress={() => handlePressItem(item)}
            onLongPress={() => handleConvertToItem(item)}
           
        >
            {/* Image Block — matches warehouse ItemCard */}
            <View style={styles.imageBlock}>
                {item.image ? (
                    <Image source={item.image} style={styles.image} contentFit="cover" />
                ) : (
                    <LinearGradient
                        colors={['#F8F0E8', '#EFE8E0']}
                        style={styles.placeholder}
                    >
                        <Ionicons name="gift-outline" size={24} color="#C8B8A8" />
                    </LinearGradient>
                )}
            </View>
            {/* Text Block — matches warehouse style */}
            <View style={styles.textBlock}>
                <Text numberOfLines={1} style={styles.title}>{item.title}</Text>
                <Text numberOfLines={1} style={styles.subtitle}>
                    {item.subtitle || (item.price ? `¥${item.price}` : ' ')}
                </Text>
            </View>
        </Bounceable>
    ), [handlePressItem, handleConvertToItem]);

    const renderFlatListItem = useCallback(({ item }) => {
        if (item.id === 'ADD_BUTTON') {
            return (
                <Bounceable style={styles.addCard} onPress={handleAddItem}>
                    <Ionicons name="add" size={28} color="#A1A1AA" />
                </Bounceable>
            );
        }
        return renderItem({ item });
    }, [handleAddItem, renderItem]);

    return (
        <View style={styles.container}>
            <FlatList
                data={[...wishlistItems, { id: 'ADD_BUTTON' }]}
                renderItem={renderFlatListItem}
                keyExtractor={item => item.id}
                numColumns={COLUMN_COUNT}
                contentContainerStyle={styles.listContent}
                columnWrapperStyle={{ gap: GAP }}
                showsVerticalScrollIndicator={false}
                initialNumToRender={8}
                maxToRenderPerBatch={4}
                removeClippedSubviews={true}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: PADDING_H,
        paddingTop: 8,
    },
    listContent: {
        paddingBottom: 100,
    },
    // Card — transparent, no border, matches warehouse
    card: {
        width: ITEM_WIDTH,
        backgroundColor: 'transparent',
        marginBottom: GAP,
        alignItems: 'flex-start',
    },
    // Square image block with rounded corners + subtle shadow
    imageBlock: {
        width: ITEM_WIDTH,
        height: ITEM_WIDTH,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderRadius: 16,
        overflow: 'hidden',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    placeholder: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Text below image — centered, no container box
    textBlock: {
        marginTop: 8,
        width: '100%',
        justifyContent: 'center',
        paddingHorizontal: 2,
    },
    title: {
        fontSize: 12,
        color: '#1C1C1E',
        letterSpacing: 0.2,
        textAlign: 'center',
        marginBottom: 2,
    },
    subtitle: {
        fontSize: 10,
        color: '#8E8E93',
        textAlign: 'center',
    },
    // Add card — dashed border, matches warehouse
    addCard: {
        width: ITEM_WIDTH,
        height: ITEM_WIDTH,
        backgroundColor: 'transparent',
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: 'rgba(0,0,0,0.12)',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: GAP,
    },
});
