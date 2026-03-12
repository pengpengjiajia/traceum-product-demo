import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, Image, FlatList, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoriesWithItems } from '@shared/database';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = width * 0.75;
const ITEM_SPACING = (width - ITEM_WIDTH) / 2;

// Helper to get Farewell items
const getMuseumItems = async () => {
    const categories = await getCategoriesWithItems();
    let museumItems = [];

    const collectFarewell = (items) => {
        if (!items) return;
        items.forEach(item => {
            if (item.status === '告别') {
                museumItems.push(item);
            }
            // Check stack children recursively
            if (item.isStack && item.children) {
                collectFarewell(item.children);
            }
        });
    };

    categories.forEach(cat => {
        // 1. Single Column Items
        collectFarewell(cat.items);

        // 2. Multi Column Sub-Categories
        if (cat.children) {
            cat.children.forEach(subCat => {
                collectFarewell(subCat.items);
            });
        }
    });

    return museumItems.sort((a, b) => b.created_at - a.created_at);
};

export default function MuseumView({ isVisible }) {
    const navigation = useNavigation();
    const [exhibits, setExhibits] = useState([]);

    const loadData = async () => {
        const items = await getMuseumItems();
        setExhibits(items);
    };

    useEffect(() => {
        if (isVisible) {
            loadData();
        }
    }, [isVisible]);

    // Reload when focusing if visible
    useEffect(() => {
        const unsubscribe = navigation.addListener('focus', () => {
            if (isVisible) loadData();
        });
        return unsubscribe;
    }, [navigation, isVisible]);

    const renderExhibit = ({ item }) => {
        return (
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => navigation.navigate('MuseumDetail', { item })}
            >
                <View style={styles.exhibitContainer}>
                    <View style={styles.frame}>
                        <View style={styles.imageWrapper}>
                            {item.image ? (
                                <Image source={{ uri: item.image }} style={styles.artwork} resizeMode="cover" />
                            ) : (
                                <View style={[styles.artwork, styles.placeholderArt]}>
                                    <Ionicons name="image-outline" size={50} color="#8D9EA5" />
                                </View>
                            )}
                            {/* Shadow/Overlay */}
                            <View style={styles.overlay} />
                        </View>

                        <View style={styles.plaque}>
                            <Text style={styles.title}>{item.title}</Text>
                            <View style={styles.divider} />
                            <Text style={styles.date}>收录于 {new Date(item.created_at || Date.now()).toLocaleDateString()}</Text>
                            <Text style={styles.price}>{item.price ? `价值 ¥${item.price}` : '无价之宝'}</Text>
                            <Text style={styles.quote}>"每一场告别，都是记忆的永恒凝固。"</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <View style={styles.container}>
            {/* Ambient Background Spot mimic */}
            <View style={styles.backgroundSpotlight} />

            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>旧物博物馆</Text>
                    <Text style={styles.headerSubtitle}>时光 · 纪念</Text>
                </View>
            </View>

            {exhibits.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="leaf-outline" size={60} color="rgba(255,255,255,0.3)" />
                    <Text style={styles.emptyText}>这里静悄悄的...</Text>
                    <Text style={styles.emptySubText}>当一件实体完成了它的使命，它便会来到这里。</Text>
                </View>
            ) : (
                <FlatList
                    data={exhibits}
                    renderItem={renderExhibit}
                    keyExtractor={item => item.id}
                    horizontal
                    snapToInterval={ITEM_WIDTH + 20}
                    decelerationRate="fast"
                    contentContainerStyle={styles.listContent}
                    showsHorizontalScrollIndicator={false}
                    initialNumToRender={3}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1C1C1E', // Dark museum wall
        paddingTop: 10,
    },
    backgroundSpotlight: {
        position: 'absolute',
        top: -100,
        left: width / 2 - 150,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        transform: [{ scaleX: 2 }],
    },
    header: {
        paddingHorizontal: 20,
        marginBottom: 20,
        marginTop: 10,
    },
    headerTitle: {
        fontSize: 24,
        color: '#D1CDC7',
        fontFamily: 'Heiti SC',
        fontWeight: '300',
        letterSpacing: 2,
    },
    headerSubtitle: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 4,
        letterSpacing: 1,
    },
    listContent: {
        paddingHorizontal: ITEM_SPACING,
        paddingBottom: 40,
        alignItems: 'center',
    },
    exhibitContainer: {
        width: ITEM_WIDTH,
        marginHorizontal: 10,
        alignItems: 'center',
    },
    frame: {
        width: '100%',
        backgroundColor: '#2C2C2E',
        borderRadius: 4,
        padding: 15,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
        elevation: 10,
        borderWidth: 1,
        borderColor: '#3A3A3C',
    },
    imageWrapper: {
        width: '100%',
        aspectRatio: 3 / 4,
        backgroundColor: '#000',
        marginBottom: 20,
        borderWidth: 8,
        borderColor: '#111',
    },
    artwork: {
        width: '100%',
        height: '100%',
    },
    placeholderArt: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1A1A1C',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.1)',
    },
    plaque: {
        alignItems: 'center',
        paddingHorizontal: 10,
    },
    title: {
        fontSize: 18,
        color: '#E5E5EA',
        fontWeight: '600',
        marginBottom: 8,
        letterSpacing: 1,
    },
    divider: {
        width: 30,
        height: 1,
        backgroundColor: '#636366',
        marginBottom: 8,
    },
    date: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 4,
    },
    price: {
        fontSize: 12,
        color: '#8E8E93',
        marginBottom: 15,
        fontStyle: 'italic',
    },
    quote: {
        fontSize: 13,
        color: '#D1CDC7',
        textAlign: 'center',
        lineHeight: 20,
        fontFamily: 'Georgia',
        fontStyle: 'italic',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        marginTop: 50,
    },
    emptyText: {
        color: '#8E8E93',
        fontSize: 18,
        marginTop: 20,
        marginBottom: 10,
    },
    emptySubText: {
        color: '#636366',
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 22,
    },
});
