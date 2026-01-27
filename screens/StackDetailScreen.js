import React, { useState, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, FlatList, TextInput, SafeAreaView, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const COLORS = {
    background: '#F7F5F2',
    primaryText: '#4A4A4A',
    secondaryText: '#8D9EA5',
    accent: '#9AADBC',
    cardBase: '#E3DFD2',
    highlight: '#D9C8B0',
};

export default function StackDetailScreen({ route, navigation }) {
    const { stackItem, allItems, onSave, onDelete } = route.params || {};

    // Stack State
    const [name, setName] = useState(stackItem?.title || '新卡片堆');
    const [biography, setBiography] = useState(stackItem?.biography || []);

    // items in this stack
    const [children, setChildren] = useState(stackItem?.children || []);
    // Track deleted children to remove them from DB on save
    const [deletedChildIds, setDeletedChildIds] = useState([]);

    // --- Header Configuration (Stable for IME) ---
    // Refs for safe access in save handler
    const nameRef = React.useRef(name);
    const biographyRef = React.useRef(biography);
    const childrenRef = React.useRef(children);

    // Sync refs
    React.useEffect(() => { nameRef.current = name; }, [name]);
    React.useEffect(() => { biographyRef.current = biography; }, [biography]);
    React.useEffect(() => { childrenRef.current = children; }, [children]);

    // Stable Header Input Component
    const HeaderTitleInput = React.useMemo(() => {
        return ({ initialName, onNameChange, placeholder }) => {
            const inputRef = React.useRef(initialName);
            return (
                <TextInput
                    style={{
                        fontSize: 17,
                        fontWeight: '600',
                        color: COLORS.primaryText,
                        minWidth: 150,
                        textAlign: 'center'
                    }}
                    placeholder={placeholder}
                    defaultValue={initialName}
                    onChangeText={(text) => {
                        inputRef.current = text;
                        onNameChange(text);
                    }}
                    returnKeyType="done"
                />
            );
        };
    }, []);

    useLayoutEffect(() => {
        navigation.setOptions({
            headerTitle: () => (
                <HeaderTitleInput
                    initialName={stackItem?.title || '新卡片堆'}
                    placeholder="堆叠名称"
                    onNameChange={(text) => {
                        nameRef.current = text;
                        setName(text);
                    }}
                />
            ),
            headerRight: () => (
                <TouchableOpacity onPress={handleSave} style={{ marginRight: 10 }}>
                    <Text style={{ color: COLORS.accent, fontSize: 16, fontWeight: '600' }}>保存</Text>
                </TouchableOpacity>
            ),
        });
        // Dependencies must NOT include 'name' to prevent re-rendering header input
    }, [navigation, stackItem?.title]);

    const handleSave = () => {
        // Use ref for the latest data to avoid dependency on state in effect
        const updatedStack = {
            ...stackItem,
            title: nameRef.current,
            biography: biographyRef.current,
            children: childrenRef.current,
        };
        if (onSave) {
            onSave(updatedStack, deletedChildIds);
        }
        navigation.goBack();
    };

    // --- Biography Logic (Reused) ---
    const goToAddBio = () => {
        navigation.navigate('BioDetail', {
            onSave: (newBioItem) => {
                setBiography(prev => [newBioItem, ...prev]);
            }
        });
    };

    const goToEditBio = (bioItem) => {
        navigation.navigate('BioDetail', {
            bioItem,
            onSave: (updatedBioItem) => {
                setBiography(prev => prev.map(item => item.id === updatedBioItem.id ? updatedBioItem : item));
            },
            onDelete: (bioId) => {
                setBiography(prev => prev.filter(item => item.id !== bioId));
            }
        });
    };

    const handleUpdateChild = (updatedChild) => {
        setChildren(prev => prev.map(child => child.id === updatedChild.id ? updatedChild : child));
    };

    const handleDeleteChild = (childId) => {
        setChildren(prev => prev.filter(child => child.id !== childId));
        setDeletedChildIds(prev => [...prev, childId]);
    };

    const renderChildItem = ({ item }) => (
        <TouchableOpacity
            style={styles.childCard}
            onPress={() => navigation.navigate('AddItem', {
                item: item,
                categoryTitle: 'Stack Item',
                onSave: handleUpdateChild,
                onDelete: () => handleDeleteChild(item.id)
            })}
        >
            <View style={styles.childImageContainer}>
                {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.childImage} />
                ) : (
                    <View style={styles.childImagePlaceholder} />
                )}
            </View>
            <Text style={styles.childTitle} numberOfLines={1}>{item.title}</Text>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* 1. Stack Cover / Summary (Optional, maybe just title is enough) */}
                <View style={styles.headerInfo}>
                    <Text style={styles.itemCount}>包含 {children.length} 个物品</Text>
                </View>

                {/* 2. Biography Timeline */}
                <View style={[styles.card, styles.bioCard]}>
                    <View style={styles.bioHeaderContainer}>
                        <Text style={styles.sectionHeader}>堆叠传记</Text>
                        <TouchableOpacity onPress={goToAddBio}>
                            <Text style={styles.addBioText}>+ 写回忆</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.timeline}>
                        {biography.length === 0 ? (
                            <Text style={styles.emptyBioText}>记录这个系列的独特故事...</Text>
                        ) : (
                            biography.map((bio) => (
                                <TouchableOpacity key={bio.id} style={styles.timelineItem} onPress={() => goToEditBio(bio)}>
                                    <View style={styles.timelineLine} />
                                    <View style={styles.timelineDot} />
                                    <View style={styles.timelineContent}>
                                        <Text style={styles.bioDate}>{bio.date}</Text>
                                        {bio.image && (
                                            <Image source={{ uri: bio.image }} style={styles.bioThumbnail} />
                                        )}
                                        <Text style={styles.bioText} numberOfLines={2}>{bio.content || '无文字内容...'}</Text>
                                    </View>
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                </View>

            </ScrollView>

            {/* 3. Bottom Carousel (Children) */}
            <View style={styles.bottomCarouselContainer}>
                <Text style={styles.carouselTitle}>堆叠物品</Text>
                <FlatList
                    data={children}
                    renderItem={renderChildItem}
                    keyExtractor={item => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 20 }}
                    ItemSeparatorComponent={() => <View style={{ width: 15 }} />}
                />
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 200, // Space for bottom carousel
    },
    headerInfo: {
        alignItems: 'center',
        marginBottom: 20,
    },
    itemCount: {
        fontSize: 14,
        color: COLORS.secondaryText,
    },
    card: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
    bioCard: {
        minHeight: 200,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.primaryText,
    },
    bioHeaderContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    addBioText: {
        color: COLORS.accent,
        fontWeight: '600',
        fontSize: 16,
    },
    timeline: { paddingLeft: 10 },
    timelineItem: { flexDirection: 'row', marginBottom: 20, position: 'relative' },
    timelineLine: { position: 'absolute', left: 3, top: 10, bottom: -30, width: 2, backgroundColor: '#F0F0F0' },
    timelineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.secondaryText, marginTop: 6, marginRight: 15, zIndex: 1 },
    timelineContent: { flex: 1 },
    bioDate: { fontSize: 12, color: COLORS.secondaryText, marginBottom: 4 },
    bioText: { fontSize: 14, color: COLORS.primaryText },
    bioThumbnail: { width: '100%', height: 120, borderRadius: 8, marginVertical: 8, backgroundColor: '#F0F0F0' },
    emptyBioText: { fontSize: 14, color: COLORS.secondaryText, fontStyle: 'italic', textAlign: 'center', marginTop: 10 },

    // Bottom Carousel
    bottomCarouselContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 180,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 10,
        paddingVertical: 15,
    },
    carouselTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.secondaryText,
        marginLeft: 20,
        marginBottom: 10,
    },
    childCard: {
        width: 100,
        alignItems: 'center',
    },
    childImageContainer: {
        width: 80,
        height: 80,
        borderRadius: 12,
        backgroundColor: '#E0E0E0',
        marginBottom: 8,
        overflow: 'hidden',
    },
    childImage: {
        width: '100%',
        height: '100%',
    },
    childImagePlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: '#E3DFD2',
    },
    childTitle: {
        fontSize: 12,
        color: COLORS.primaryText,
        textAlign: 'center',
    },
});
