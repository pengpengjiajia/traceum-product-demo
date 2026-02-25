import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, SafeAreaView, Image, Dimensions, TextInput, ScrollView, Alert, Modal, ActionSheetIOS, Platform, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// PagerView removed - using drawer navigation
// GestureDetector removed - using PanResponder instead

// Removed PagerView
import WishlistView from './components/WishlistView';
// MuseumView moved to Profile screen
// runOnJS removed - no longer using reanimated
import { initDatabase, getCategoriesWithItems, insertCategory, insertSubCategory, updateCategoryTitle, insertItem, updateItem, deleteItem, createStack, seedDatabase, deleteCategory, moveItem, reorderItems, updateItemOrder, updateCategoryDetails, syncMentionLinks } from '../database';
import { useTheme } from '../context/ThemeContext';

const { width } = Dimensions.get('window');
const CARD_SIZE = 150;

// ... COLORS ...
const COLORS = {
    background: '#F7F5F2',
    primaryText: '#4A4A4A',
    secondaryText: '#7B8A92',
    cardBase: '#E3DFD2',
    addCard: '#CED8D3',
    accent: '#9AADBC',
    buttonText: '#FFF',
    stackCard: '#D7CCC8',
};

const SHADOW = {
    shadowColor: "#000",
    shadowOffset: {
        width: 0,
        height: 5,
    },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
};

// ... CategoryTitleInput ...
const CategoryTitleInput = React.memo(({ categoryId, title, onUpdate, style, placeholder, placeholderTextColor }) => {
    const textRef = React.useRef(title);

    React.useEffect(() => {
        textRef.current = title;
    }, [title]);

    const handleEndEditing = () => {
        if (textRef.current !== title) {
            onUpdate(categoryId, textRef.current);
        }
    };

    return (
        <TextInput
            style={[styles.categoryTitleInput, style]}
            defaultValue={title}
            onChangeText={(text) => { textRef.current = text; }}
            onBlur={handleEndEditing}
            onEndEditing={handleEndEditing}
            key={title}
            returnKeyType="done"
            placeholder={placeholder}
            placeholderTextColor={placeholderTextColor || '#999'}
        />
    );
});

// Single & Multi Unified Category Block
const CategoryBlock = React.memo(({ category, onUpdateTitle, onInteract, renderItemCard, renderAddCard, isCollapsed, onToggleCollapse, onUpdateSubCategoryTitle, checkCollapsed, setRef, colors, cardDimensions, index }) => {
    return (
        <View
            style={[
                styles.categoryContainer,
                // Removed background color to match design (transparent/global bg)
                { marginTop: index === 0 ? 0 : 12, marginBottom: 4 }
            ]}
            ref={ref => setRef && setRef(category.id, ref)}
        >
            <View style={styles.headerRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <TouchableOpacity
                        onPress={() => onToggleCollapse(category.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons
                            name={isCollapsed ? "chevron-forward" : "chevron-down"}
                            size={18}
                            color={COLORS.primaryText}
                            style={{ marginRight: 8 }}
                        />
                    </TouchableOpacity>
                    <CategoryTitleInput
                        categoryId={category.id}
                        title={category.title}
                        onUpdate={onUpdateTitle}
                        placeholder="分类名称"
                        style={{ fontSize: 20, fontWeight: '700', color: COLORS.primaryText }}
                    />
                </View>

                <TouchableOpacity
                    onPress={(e) => onInteract('open', category.id, { y: e.nativeEvent.pageY })}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="ellipsis-horizontal" size={24} color={COLORS.secondaryText} />
                </TouchableOpacity>
            </View>

            {!isCollapsed && (
                <>
                    {/* 1. Direct Items Layer: ONLY if no children (Leaf Node) */}
                    {(!category.children || category.children.length === 0) && (
                        cardDimensions.isList ? (
                            <View style={styles.listContainer}>
                                {category.items && category.items.map((item, idx) => (
                                    <View key={item.id}>
                                        {renderItemCard(item, category.id)}
                                        {idx < category.items.length - 1 && <View style={styles.listDivider} />}
                                    </View>
                                ))}
                                {category.items && category.items.length > 0 && <View style={styles.listDivider} />}
                                {renderAddCard(category.id)}
                            </View>
                        ) : (
                            category.items && category.items.length > 0 ? (
                                <FlatList
                                    data={category.items}
                                    renderItem={({ item }) => renderItemCard(item, category.id)}
                                    keyExtractor={item => item.id}
                                    horizontal={true}
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.horizontalListContainer}
                                    ItemSeparatorComponent={() => <View style={{ width: cardDimensions.gap }} />}
                                    ListFooterComponent={() => (
                                        <View style={{ marginLeft: category.items.length > 0 ? 20 : 0 }}>
                                            {renderAddCard(category.id)}
                                        </View>
                                    )}
                                />
                            ) : (
                                <View style={styles.horizontalListContainer}>
                                    {renderAddCard(category.id)}
                                </View>
                            )
                        )
                    )}

                    {/* 2. Sub-Columns Layer (Recursive) */}
                    {category.children && category.children.map((subCat, idx) => (
                        <SubCategoryRow
                            key={subCat.id}
                            subCategory={subCat}
                            onUpdateTitle={(id, title) => onUpdateSubCategoryTitle(id, title, null)}
                            renderItemCard={renderItemCard}
                            renderAddCard={renderAddCard}
                            isCollapsed={checkCollapsed(subCat.id)}
                            onToggleCollapse={onToggleCollapse}
                            onInteract={onInteract}
                            setRef={setRef}
                            depth={1}
                            onUpdateSubCategoryTitle={onUpdateSubCategoryTitle}
                            checkCollapsed={checkCollapsed}
                            cardDimensions={cardDimensions}
                            isLast={idx === category.children.length - 1}
                        />
                    ))}
                </>
            )}

        </View>
    );
});

const SubCategoryRow = React.memo(({ subCategory, onUpdateTitle, renderItemCard, renderAddCard, isCollapsed, onToggleCollapse, onInteract, setRef, depth = 1, onUpdateSubCategoryTitle, checkCollapsed, cardDimensions, isLast }) => {
    // Limit recursion depth to 5
    if (depth > 5) return null;

    // Dynamic Styles based on depth
    // Dynamic Styles based on depth
    const indentWithBorder = {
        marginLeft: 14,
        borderLeftWidth: 2,
        borderLeftColor: '#E0E0E0', // Lighter color
        paddingLeft: 14,
        marginTop: 2,
        marginBottom: 4,
    };

    // Calculate font size (decreasing with depth)
    const fontSize = Math.max(14, 18 - (depth * 1));
    const isDeep = depth > 2;

    return (
        <View
            style={[
                styles.subCategoryContainer,
                // 优化子分类缩进和间距
                depth >= 1 && !isCollapsed ? indentWithBorder : { marginTop: 8, marginBottom: 8 },
                // 折叠时样式
                depth >= 1 && isCollapsed && { marginLeft: 14, paddingLeft: 14, borderLeftWidth: 2, borderLeftColor: '#E0E0E0' },
                isLast && { marginBottom: 0 }
            ]}
            ref={ref => setRef && setRef(subCategory.id, ref)}
        >
            <View style={[styles.subHeaderRow, { opacity: isDeep ? 0.9 : 1 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    {/* Arrow for Sub-Column */}
                    <TouchableOpacity
                        onPress={() => onToggleCollapse(subCategory.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons
                            name={isCollapsed ? "chevron-forward" : "chevron-down"}
                            size={16}
                            color={COLORS.secondaryText}
                            style={{ marginRight: 6 }}
                        />
                    </TouchableOpacity>

                    <CategoryTitleInput
                        categoryId={subCategory.id}
                        title={subCategory.title}
                        onUpdate={onUpdateSubCategoryTitle}
                        style={{ fontSize: 17, fontWeight: '600', color: COLORS.primaryText }}
                        placeholder="分类标题"
                    />
                </View>

                {/* Sub-Column Menu Trigger */}
                <TouchableOpacity
                    onPress={(e) => onInteract('open', subCategory.id, { y: e.nativeEvent.pageY })}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.secondaryText} />
                </TouchableOpacity>
            </View>

            {!isCollapsed && (
                <>
                    {/* 1. Direct Items: ONLY if no children */}
                    {(!subCategory.children || subCategory.children.length === 0) ? (
                        cardDimensions.isList ? (
                            <View style={styles.listContainer}>
                                {subCategory.items && subCategory.items.map((item, idx) => (
                                    <View key={item.id}>
                                        {renderItemCard(item, subCategory.id)}
                                        {idx < subCategory.items.length - 1 && <View style={styles.listDivider} />}
                                    </View>
                                ))}
                                {subCategory.items && subCategory.items.length > 0 && <View style={styles.listDivider} />}
                                {renderAddCard(subCategory.id)}
                            </View>
                        ) : (
                            <FlatList
                                data={subCategory.items}
                                renderItem={({ item }) => renderItemCard(item, subCategory.id)}
                                keyExtractor={item => item.id}
                                horizontal={true}
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.horizontalListContainer}
                                ItemSeparatorComponent={() => <View style={{ width: cardDimensions.gap }} />}
                                ListFooterComponent={() => (
                                    <View style={{ marginLeft: subCategory.items.length > 0 ? 20 : 0 }}>
                                        {renderAddCard(subCategory.id)}
                                    </View>
                                )}
                            />
                        )
                    ) : null}

                    {/* 2. Recursive Children (Sub-Sub-Categories) */}
                    {subCategory.children && subCategory.children.map(child => (
                        <SubCategoryRow
                            key={child.id}
                            subCategory={child}
                            onUpdateTitle={(id, title) => onUpdateSubCategoryTitle(id, title, null)}
                            renderItemCard={renderItemCard}
                            renderAddCard={renderAddCard}
                            isCollapsed={checkCollapsed(child.id)}
                            onToggleCollapse={onToggleCollapse}
                            onInteract={onInteract}
                            setRef={setRef}
                            depth={depth + 1}
                            onUpdateSubCategoryTitle={onUpdateSubCategoryTitle}
                            checkCollapsed={checkCollapsed}
                            cardDimensions={cardDimensions}
                        />
                    ))}
                </>
            )}
        </View>
    );
});

// Multi-Column Block (Main Header Also Foldable)
const MultiColumnCategoryBlock = React.memo(({ category, onUpdateTitle, onInteract, renderItemCard, renderAddCard, onUpdateSubCategoryTitle, isCollapsed, onToggleCollapse, checkCollapsed, cardDimensions }) => {
    return (
        <View style={styles.categoryContainer}>
            <View style={styles.headerRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    {/* Arrow for Main Multi-Column Header */}
                    <TouchableOpacity
                        onPress={() => onToggleCollapse(category.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={{ marginRight: 8 }}
                    >
                        <Ionicons
                            name={isCollapsed ? "chevron-forward" : "chevron-down"}
                            size={24} // Bigger for Main Title
                            color={COLORS.secondaryText}
                        />
                    </TouchableOpacity>

                    <CategoryTitleInput
                        categoryId={category.id}
                        title={category.title}
                        onUpdate={onUpdateTitle}
                        style={styles.multiColumnMainTitle}
                    />
                </View>

                <TouchableOpacity
                    onPress={(e) => onInteract('open', category.id, { y: e.nativeEvent.pageY })}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <Ionicons name="ellipsis-horizontal" size={24} color={COLORS.secondaryText} />
                </TouchableOpacity>
            </View>

            {/* If Main is Open, Show Children */}
            {!isCollapsed && (
                <>
                    {category.children && category.children.map(subCat => (
                        <SubCategoryRow
                            key={subCat.id}
                            subCategory={subCat}
                            onUpdateTitle={(id, title) => onUpdateSubCategoryTitle(id, title, null)}
                            renderItemCard={renderItemCard}
                            renderAddCard={renderAddCard}
                            isCollapsed={checkCollapsed(subCat.id)}
                            onToggleCollapse={onToggleCollapse}
                            onInteract={onInteract}
                            setRef={setRef} // Pass setRef for MultiColumn children too (if we had MultiColumnBlock receiving it, which we should add if not present)
                        />
                    ))}
                </>
            )}

            <View style={styles.divider} />
        </View>
    );
});




export default function HomeScreen({ navigation }) {
    const { theme } = useTheme();
    const COLORS = theme.colors;

    const [categories, setCategories] = useState([]);

    // Drawer state for Wishlist side panel
    const [isDrawerOpen, setDrawerOpen] = useState(false);
    const drawerAnim = useRef(new Animated.Value(-width * 0.75)).current; // Start off-screen (75% width)
    const overlayOpacity = useRef(new Animated.Value(0)).current;
    const DRAWER_WIDTH = width * 0.75; // 75% of screen width

    // Drawer open/close functions
    const openDrawer = useCallback(() => {
        setDrawerOpen(true);
        Animated.parallel([
            Animated.spring(drawerAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }),
            Animated.timing(overlayOpacity, { toValue: 1, duration: 250, useNativeDriver: true })
        ]).start();
    }, []);

    const closeDrawer = useCallback(() => {
        Animated.parallel([
            Animated.timing(drawerAnim, { toValue: -DRAWER_WIDTH, duration: 200, useNativeDriver: true }),
            Animated.timing(overlayOpacity, { toValue: 0, duration: 200, useNativeDriver: true })
        ]).start(() => setDrawerOpen(false));
    }, []);

    // Edge swipe gesture to open drawer
    const drawerPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: (evt) => {
                // Only respond if touch starts within 20px of left edge
                return evt.nativeEvent.pageX < 20 && !isDrawerOpen;
            },
            onMoveShouldSetPanResponder: (evt, gestureState) => {
                // Activate if swiping right from left edge
                return evt.nativeEvent.pageX < 40 && gestureState.dx > 10 && Math.abs(gestureState.dy) < 30;
            },
            onPanResponderMove: (evt, gestureState) => {
                if (gestureState.dx > 0) {
                    const newValue = Math.min(0, -DRAWER_WIDTH + gestureState.dx);
                    drawerAnim.setValue(newValue);
                    overlayOpacity.setValue(Math.min(1, gestureState.dx / DRAWER_WIDTH));
                }
            },
            onPanResponderRelease: (evt, gestureState) => {
                if (gestureState.dx > DRAWER_WIDTH * 0.3) {
                    openDrawer();
                } else {
                    closeDrawer();
                }
            }
        })
    ).current;

    // Modal & Menu States
    const [isStackModalVisible, setStackModalVisible] = useState(false);
    const [currentCategoryForStack, setCurrentCategoryForStack] = useState(null);
    const [selectedItemsForStack, setSelectedItemsForStack] = useState([]);
    const [menuState, setMenuState] = useState({ visible: false, categoryId: null, y: 0 });
    const [collapsedCategories, setCollapsedCategories] = useState(new Set());

    // Card Size State: 'large' | 'medium' | 'small'
    const [cardSize, setCardSize] = useState('medium');

    // Dynamic Card Dimensions based on size
    // 优化：缩小间距，更高效地利用显示面积
    const cardDimensions = useMemo(() => {
        const screenWidth = width;
        const padding = 20; // Correct alignment with header (was 12)

        switch (cardSize) {
            case 'large': // 2 columns
                return {
                    columns: 2,
                    gap: 16, // Increased from 10
                    cardWidth: (screenWidth - padding * 2 - 16) / 2,
                    cardHeight: ((screenWidth - padding * 2 - 16) / 2) + 40,
                    titleSize: 15,
                    imageRadius: 14,
                };
            case 'small': // 4 columns
                return {
                    columns: 4,
                    gap: 8, // Increased from 4
                    cardWidth: (screenWidth - padding * 2 - 8 * 3) / 4,
                    cardHeight: ((screenWidth - padding * 2 - 8 * 3) / 4) + 24,
                    titleSize: 10,
                    imageRadius: 8,
                };
            case 'list':
                return {
                    columns: 1,
                    gap: 10,
                    cardWidth: screenWidth - padding * 2,
                    cardHeight: 48, // Reduced from 60
                    titleSize: 14,
                    imageRadius: 8,
                    isList: true,
                };
            case 'medium': // 3 columns (default)
            default:
                return {
                    columns: 3,
                    gap: 10, // Increased from 6
                    cardWidth: (screenWidth - padding * 2 - 10 * 2) / 3,
                    cardHeight: ((screenWidth - padding * 2 - 10 * 2) / 3) + 32,
                    titleSize: 12,
                    imageRadius: 10,
                };
        }
    }, [cardSize]);

    // Collapsible Menu State
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuAnimation = useRef(new Animated.Value(0)).current; // 0: Hidden, 1: Visible

    const toggleMenu = useCallback(() => {
        const toValue = isMenuOpen ? 0 : 1;
        Animated.timing(menuAnimation, {
            toValue,
            duration: 300,
            useNativeDriver: false, // height animation needs false
            easing: isMenuOpen ? undefined : undefined // Easing.ease (default is elastic-ish sometimes)
        }).start();
        setIsMenuOpen(!isMenuOpen);
    }, [isMenuOpen, menuAnimation]);

    // handleSelectView removed - using drawer navigation instead

    // Custom Drag State
    const [draggingItem, setDraggingItem] = useState(null);
    const dropZones = useRef({}); // { id: { pageX, pageY, width, height } }
    const categoryRefs = useRef({});

    const measureDropZones = () => {
        Object.keys(categoryRefs.current).forEach(id => {
            const ref = categoryRefs.current[id];
            ref?.measure((x, y, width, height, pageX, pageY) => {
                dropZones.current[id] = { pageX, pageY, width, height };
            });
        });
    };

    const handleSetRef = useCallback((id, ref) => {
        if (ref) {
            categoryRefs.current[id] = ref;
        }
    }, []);

    const handleDrop = async (absoluteX, absoluteY, item) => {
        // Find drop zone
        let targetCategoryId = null;
        Object.entries(dropZones.current).forEach(([id, layout]) => {
            if (
                absoluteX >= layout.pageX &&
                absoluteX <= layout.pageX + layout.width &&
                absoluteY >= layout.pageY &&
                absoluteY <= layout.pageY + layout.height
            ) {
                targetCategoryId = id;
            }
        });

        if (targetCategoryId && targetCategoryId !== item.category_id) {
            // Move to new category
            await moveItem(item.id, targetCategoryId);
            loadData();
        } else if (targetCategoryId === item.category_id) {
            // Same category - Optimization: Just reload for now, or implement reorder logic later
            loadData();
        }
        setDraggingItem(null);
    };

    const [isMoveModalVisible, setMoveModalVisible] = useState(false);
    const [itemToMove, setItemToMove] = useState(null);

    // Load Data
    const loadData = useCallback(async () => {
        try {
            const data = await getCategoriesWithItems();

            // Helper: Recursively remove '告别' items
            const filterOutFarewell = (items) => {
                if (!items) return [];
                return items.filter(item => {
                    // 1. Remove if status is Farewell
                    if (item.status === '告别') return false;

                    // 2. Filter Stack Children
                    if (item.isStack && item.children) {
                        item.children = filterOutFarewell(item.children);
                    }
                    return true;
                });
            };

            // Apply filter to all categories
            const cleanedData = data.map(cat => {
                // 1. Single Column Items
                if (cat.items) {
                    cat.items = filterOutFarewell(cat.items);
                }
                // 2. Multi Column Sub-Categories
                if (cat.children) {
                    cat.children.forEach(subCat => {
                        if (subCat.items) {
                            subCat.items = filterOutFarewell(subCat.items);
                        }
                    });
                }
                return cat;
            });

            // 移除过滤逻辑，显示所有分类，确保空分类（无论是否改名）都能显示
            // const filteredData = cleanedData.filter(cat => {
            //     const hasItems = cat.items && cat.items.length > 0;
            //     const hasChildren = cat.children && cat.children.length > 0;
            //     const isSpecial = cat.title === '我的实体' || cat.title === '新分类' || cat.title === '新栏目';
            //     return hasItems || hasChildren || isSpecial;
            // });
            setCategories(cleanedData);
        } catch (e) {
            console.error("Failed to load data", e);
        }
    }, []);

    useEffect(() => {
        const init = async () => {
            await initDatabase();
            await seedDatabase();
            await loadData();
        };
        init();

        const unsubscribe = navigation.addListener('focus', () => {
            loadData();
        });
        return unsubscribe;
    }, [navigation, loadData]);

    // Helpers
    const getAllItems = () => {
        let all = [];
        const traverse = (cats) => {
            cats.forEach(c => {
                if (c.items) {
                    all = [...all, ...c.items.filter(i => !i.isStack)];
                }
                if (c.children) {
                    traverse(c.children);
                }
            });
        };
        traverse(categories);
        return all;
    };

    const toggleItemSelection = (itemId) => {
        if (selectedItemsForStack.includes(itemId)) {
            setSelectedItemsForStack(prev => prev.filter(id => id !== itemId));
        } else {
            setSelectedItemsForStack(prev => [...prev, itemId]);
        }
    };

    const handleCreateStack = async () => {
        if (selectedItemsForStack.length < 1) return Alert.alert('提示', '请至少选择一个实体');

        const newStack = {
            id: `stack_${Date.now()}`,
            title: '新卡片堆',
            isStack: true,
            biography: [],
        };

        await createStack(currentCategoryForStack, newStack, selectedItemsForStack);
        await loadData();
        setStackModalVisible(false);
        setSelectedItemsForStack([]);
        setCurrentCategoryForStack(null);
    };

    const openStackModal = useCallback((categoryId) => {
        setCurrentCategoryForStack(categoryId);
        setStackModalVisible(true);
    }, []);

    // Handlers
    const handleUpdateCategoryTitle = useCallback(async (catId, newTitle) => {
        await updateCategoryTitle(catId, newTitle);
        loadData();
    }, [loadData]);

    const handleUpdateSubCategory = useCallback(async (subId, title, subtitle) => {
        let currentSub = null;

        // Recursive finder
        const findSub = (cats) => {
            for (const cat of cats) {
                if (cat.id === subId) return cat;
                if (cat.children) {
                    const found = findSub(cat.children);
                    if (found) return found;
                }
            }
            return null;
        };

        // Search in all categories (including their children)
        for (const cat of categories) {
            if (cat.children) {
                const found = findSub(cat.children);
                if (found) {
                    currentSub = found;
                    break;
                }
            }
        }

        if (currentSub) {
            const finalTitle = title !== null ? title : currentSub.title;
            const finalSubtitle = subtitle !== null ? subtitle : currentSub.subtitle;
            await updateCategoryTitle(subId, finalTitle, finalSubtitle);
            loadData();
        }
    }, [categories, loadData]);


    const handleAddCategoryPress = () => {
        handleAddCategory('single');
    };

    const handleAddCategory = async (type) => {
        const title = '新分类'; // Simplified title
        await insertCategory(title, type);
        await loadData();
    };

    const handleAddSubColumn = async (parentId) => {
        await insertSubCategory(parentId, '新子栏', '描述');
        await loadData();
    };

    const handleSaveItem = async (categoryId, itemToSave) => {
        const itemWithId = { ...itemToSave };
        if (!itemWithId.id) {
            itemWithId.id = Date.now().toString();
            await insertItem(categoryId, itemWithId);
        } else {
            await updateItem(itemWithId);
        }
        await loadData();
    };

    const handleSaveStack = async (categoryId, updatedStack, deletedChildIds = []) => {
        await updateItem(updatedStack);

        // Handle deleted children
        if (deletedChildIds && deletedChildIds.length > 0) {
            for (const childId of deletedChildIds) {
                await deleteItem(childId);
            }
        }

        await loadData();
    };

    const handleDeleteItem = async (categoryId, itemId) => {
        await deleteItem(itemId);
        await loadData();
    };

    const handleDeleteCategory = async (categoryId) => {
        await deleteCategory(categoryId);
        await loadData();
    };

    const handleCategoryInteraction = useCallback((action, categoryId, data) => {
        if (action === 'open') {
            setMenuState({ visible: true, categoryId: categoryId, y: data?.y || 0 });
        }
    }, []);

    const handleMoveItem = useCallback(async (itemId, targetCategoryId) => {
        console.log(`Moving item ${itemId} to category ${targetCategoryId}`);
        await moveItem(itemId, targetCategoryId);
        await loadData();
    }, [loadData]);

    const handleMenuAction = (action) => {
        const categoryId = menuState.categoryId;
        setMenuState(prev => ({ ...prev, visible: false }));

        if (action === 'stack') {
            setTimeout(() => {
                openStackModal(categoryId);
            }, 50);
        } else if (action === 'delete') {
            setTimeout(() => {
                Alert.alert(
                    "确认删除?",
                    "删除该栏将清空其中所有内容，且不可恢复。",
                    [
                        { text: "取消", style: "cancel" },
                        { text: "确认删除", style: "destructive", onPress: () => handleDeleteCategory(categoryId) }
                    ]
                );
            }, 200);
        } else if (action === 'addSubColumn') {
            handleAddSubColumn(categoryId);
        } else if (action === 'editDetails') {
            // Find category data
            const findCat = (cats) => {
                for (const c of cats) {
                    if (c.id === categoryId) return c;
                    if (c.children) {
                        const found = findCat(c.children);
                        if (found) return found;
                    }
                }
                return null;
            };
            const category = findCat(categories);

            if (category) {
                setMenuState(prev => ({ ...prev, visible: false }));
                navigation.navigate('BioDetail', {
                    bioItem: {
                        id: category.id,
                        title: category.title,
                        content: category.content || '',
                        date: category.date || new Date().toISOString().split('T')[0],
                        images: category.images ? JSON.parse(category.images) : [],
                        image: null // unused for category main cover logic for now
                    },
                    defaultTitle: category.title,
                    onSave: async (updatedItem) => {
                        await updateCategoryDetails(
                            updatedItem.id,
                            updatedItem.title,
                            updatedItem.content,
                            updatedItem.date,
                            updatedItem.images
                        );
                        // 同步 @提及 → 关系图谱链接
                        await syncMentionLinks(updatedItem.id, 'category', updatedItem.content || '');
                        loadData();
                    }
                });
            }
        }
    };

    const toggleCategoryCollapse = useCallback((categoryId) => {
        setCollapsedCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(categoryId)) newSet.delete(categoryId);
            else newSet.add(categoryId);
            return newSet;
        });
    }, []);

    const checkCollapsed = useCallback((id) => collapsedCategories.has(id), [collapsedCategories]);

    const renderItemCard = useCallback((item, categoryId) => {
        const isFarewell = item.status === '告别';
        const isNeglected = item.status === '冷落期';

        return (
            <TouchableOpacity
                key={item.id}
                style={[
                    styles.card,
                    {
                        width: cardDimensions.cardWidth,
                        height: cardDimensions.cardHeight,
                        backgroundColor: '#FFF',
                        borderRadius: 16,
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: 8,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.05,
                        shadowRadius: 8,
                        elevation: 2,
                        // List View Overrides
                        ...(cardDimensions.isList ? {
                            flexDirection: 'row',
                            justifyContent: 'flex-start',
                            padding: 8, // Reduced from 12
                            backgroundColor: 'transparent',
                            borderRadius: 0,
                            shadowOpacity: 0,
                            elevation: 0,
                            width: '100%',
                            marginBottom: 0,
                            height: 48, // Reduced from 60
                        } : {
                            flexDirection: 'column',
                            justifyContent: 'center',
                            // Grid Mode: Full bleed, no padding
                            padding: 0,
                        }),
                    },
                    isFarewell && styles.cardFarewell,
                    isNeglected && styles.cardNeglected,
                    selectedItemsForStack.includes(item.id) && { borderColor: COLORS.accent, borderWidth: 2 },
                    { opacity: draggingItem?.id === item.id ? 0 : 1 }
                ]}
                onLongPress={() => {
                    const options = ['移动到其他分类', '删除', '取消'];
                    ActionSheetIOS.showActionSheetWithOptions(
                        {
                            options: options,
                            cancelButtonIndex: 2,
                            destructiveButtonIndex: 1,
                            title: `管理 "${item.title}"`,
                        },
                        (buttonIndex) => {
                            if (buttonIndex === 0) {
                                setMoveModalVisible(true);
                                setItemToMove(item);
                            } else if (buttonIndex === 1) {
                                Alert.alert('删除实体', `确定要删除 "${item.title}" 吗？`, [
                                    { text: '取消', style: 'cancel' },
                                    { text: '删除', style: 'destructive', onPress: () => handleDeleteItem(categoryId, item.id) }
                                ]);
                            }
                        }
                    );
                }}
                onPress={() => {
                    if (item.isStack) {
                        navigation.navigate('StackDetail', {
                            stackItem: item,
                            onSave: (updatedStack, deletedChildIds) => handleSaveStack(categoryId, updatedStack, deletedChildIds),
                            onDelete: () => handleDeleteItem(categoryId, item.id)
                        });
                    } else {
                        navigation.navigate('AddItem', {
                            item: item,
                            categoryTitle: '实体详情',
                            onSave: (newItem) => handleSaveItem(categoryId, newItem),
                            onDelete: () => handleDeleteItem(categoryId, item.id)
                        });
                    }
                }}
            >
                {/* Image Area */}
                <View style={{
                    width: cardDimensions.isList ? 36 : '100%', // Reduced from 40
                    height: cardDimensions.isList ? 36 : cardDimensions.cardWidth,
                    borderRadius: cardDimensions.isList ? 6 : 0, // Reset here, set specific corners below
                    borderTopLeftRadius: cardDimensions.isList ? 6 : 16,
                    borderTopRightRadius: cardDimensions.isList ? 6 : 16,
                    borderBottomLeftRadius: cardDimensions.isList ? 6 : 0,
                    borderBottomRightRadius: cardDimensions.isList ? 6 : 0,
                    overflow: 'hidden',
                    marginBottom: cardDimensions.isList ? 0 : 0, // No margin
                    marginRight: cardDimensions.isList ? 12 : 0,
                    backgroundColor: '#F7F7F7',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}>
                    {item.image ? (
                        <Image
                            source={{ uri: item.image }}
                            style={{ width: '100%', height: '100%' }}
                            resizeMode="cover"
                        />
                    ) : (
                        <Ionicons name="image-outline" size={cardDimensions.isList ? 20 : 24} color="#CCCCCC" />
                    )}
                </View>

                {/* Title Area */}
                <View style={{
                    height: cardDimensions.isList ? 'auto' : 'auto', // Auto height to fill
                    width: cardDimensions.isList ? 'auto' : '100%',
                    flex: cardDimensions.isList ? 1 : 0,
                    justifyContent: 'center',
                    paddingHorizontal: 8,
                    paddingVertical: cardDimensions.isList ? 0 : 8, // Add padding for Grid text
                    borderBottomLeftRadius: cardDimensions.isList ? 0 : 16,
                    borderBottomRightRadius: cardDimensions.isList ? 0 : 16,
                    backgroundColor: '#FFF'
                }}>
                    <Text
                        numberOfLines={1}
                        style={{
                            fontSize: cardDimensions.titleSize,
                            fontWeight: '700', // Bold but not extra bold
                            color: '#1C1C1E',
                            textAlign: 'center'
                        }}
                    >
                        {item.title}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    }, [navigation, handleSaveItem, handleDeleteItem, handleSaveStack, draggingItem, cardDimensions, cardSize]);

    const renderAddCard = useCallback((categoryId) => {
        return (
            <TouchableOpacity
                key="add_btn"
                style={[
                    styles.card,
                    {
                        width: cardDimensions.cardWidth,
                        height: cardDimensions.cardHeight,
                        backgroundColor: 'transparent',
                        borderRadius: 16,
                        borderWidth: 1.5,
                        borderColor: '#C7C7CC',
                        borderStyle: 'dashed',
                        justifyContent: 'center',
                        alignItems: 'center',
                        ...(cardDimensions.isList ? {
                            flexDirection: 'row',
                            width: '100%',
                            height: 40, // Reduced from 50
                            borderWidth: 0, // No border in list view or custom
                            justifyContent: 'flex-start',
                            paddingHorizontal: 16,
                        } : {})
                    }
                ]}
                onPress={() => navigation.navigate('AddItem', {
                    categoryTitle: '新实体',
                    onSave: (newItem) => handleSaveItem(categoryId, newItem)
                })}
            >
                <View style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: cardDimensions.isList ? 'rgba(0,122,255,0.1)' : '#E5E5EA',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: cardDimensions.isList ? 0 : 8,
                    marginRight: cardDimensions.isList ? 12 : 0,
                }}>
                    <Ionicons name="add" size={20} color={cardDimensions.isList ? COLORS.accent : "#8E8E93"} />
                </View>
                <Text style={{
                    fontSize: 14, // 12 -> 14
                    color: cardDimensions.isList ? COLORS.accent : '#8E8E93',
                    fontWeight: '500'
                }}>
                    {cardDimensions.isList ? "添加物品..." : "添加"}
                </Text>
            </TouchableOpacity>
        );
    }, [navigation, handleSaveItem, cardDimensions]);

    const renderCategoryBlock = useCallback(({ item: category, index }) => {
        return (
            <CategoryBlock
                category={category}
                index={index}
                onUpdateTitle={handleUpdateCategoryTitle}
                onInteract={handleCategoryInteraction}
                renderItemCard={renderItemCard}
                renderAddCard={renderAddCard}
                isCollapsed={collapsedCategories.has(category.id)}
                onToggleCollapse={toggleCategoryCollapse}
                onUpdateSubCategoryTitle={handleUpdateSubCategory}
                checkCollapsed={checkCollapsed}
                setRef={handleSetRef}
                colors={COLORS}
                cardDimensions={cardDimensions}
            />
        );
    }, [handleUpdateCategoryTitle, handleCategoryInteraction, renderItemCard, renderAddCard, collapsedCategories, toggleCategoryCollapse, handleUpdateSubCategory, checkCollapsed, COLORS, cardDimensions]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
            {/* Custom Warehouse Header */}
            <View style={{
                paddingHorizontal: 20,
                paddingTop: 0,
                paddingBottom: 0,
                backgroundColor: 'transparent',
            }}>
                <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 10,
                    marginBottom: 5,
                    paddingBottom: 8,
                }}>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 34, fontWeight: '800', color: COLORS.primaryText, letterSpacing: -1 }}>仓库</Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {/* View Switcher Segment */}
                        <View style={{
                            flexDirection: 'row',
                            backgroundColor: '#F0F0F0',
                            borderRadius: 12,
                            padding: 4,
                            marginRight: 12,
                        }}>
                            <TouchableOpacity
                                onPress={() => setCardSize('large')}
                                style={{
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                    backgroundColor: cardSize === 'large' ? '#FFF' : 'transparent',
                                    borderRadius: 8,
                                    shadowColor: cardSize === 'large' ? "#000" : "transparent",
                                    shadowOffset: { width: 0, height: 1 },
                                    shadowOpacity: cardSize === 'large' ? 0.1 : 0,
                                    shadowRadius: 2,
                                    elevation: cardSize === 'large' ? 1 : 0,
                                }}
                            >
                                <Ionicons name="scan-outline" size={20} color={cardSize === 'large' ? '#000' : '#8E8E93'} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => setCardSize('medium')}
                                style={{
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                    backgroundColor: cardSize === 'medium' ? '#FFF' : 'transparent',
                                    borderRadius: 8,
                                    shadowColor: cardSize === 'medium' ? "#000" : "transparent",
                                    shadowOffset: { width: 0, height: 1 },
                                    shadowOpacity: cardSize === 'medium' ? 0.1 : 0,
                                    shadowRadius: 2,
                                    elevation: cardSize === 'medium' ? 1 : 0,
                                }}
                            >
                                <Ionicons name="grid-outline" size={20} color={cardSize === 'medium' ? '#000' : '#8E8E93'} />
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => setCardSize('list')}
                                style={{
                                    paddingHorizontal: 10,
                                    paddingVertical: 4,
                                    backgroundColor: cardSize === 'list' ? '#FFF' : 'transparent',
                                    borderRadius: 8,
                                    shadowColor: cardSize === 'list' ? "#000" : "transparent",
                                    shadowOffset: { width: 0, height: 1 },
                                    shadowOpacity: cardSize === 'list' ? 0.1 : 0,
                                    shadowRadius: 2,
                                    elevation: cardSize === 'list' ? 1 : 0,
                                }}
                            >
                                <Ionicons name="list-outline" size={20} color={cardSize === 'list' ? '#000' : '#8E8E93'} />
                            </TouchableOpacity>
                        </View>

                        {/* Search Button */}
                        <TouchableOpacity style={{
                            width: 36,
                            height: 36,
                            borderRadius: 18,
                            backgroundColor: '#FFF',
                            justifyContent: 'center',
                            alignItems: 'center',
                            shadowColor: "#000",
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.05,
                            shadowRadius: 4,
                            elevation: 1
                        }}>
                            <Ionicons name="search-outline" size={22} color="#333" />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
            {/* Main Content: Inventory List with edge swipe detection */}
            <View style={{ flex: 1 }} {...drawerPanResponder.panHandlers}>
                <FlatList
                    data={categories}
                    renderItem={renderCategoryBlock}
                    keyExtractor={cat => cat.id}
                    contentContainerStyle={styles.verticalListContainer}
                    ListFooterComponent={() => (
                        <TouchableOpacity style={styles.addCategoryButton} onPress={handleAddCategoryPress}>
                            <Text style={styles.addCategoryText}>+ 增加主栏</Text>
                        </TouchableOpacity>
                    )}
                />
            </View>

            {/* Drawer Overlay (dimmed background) */}
            {isDrawerOpen && (
                <TouchableOpacity
                    style={StyleSheet.absoluteFill}
                    activeOpacity={1}
                    onPress={closeDrawer}
                >
                    <Animated.View
                        style={[
                            StyleSheet.absoluteFill,
                            {
                                backgroundColor: 'rgba(0,0,0,0.4)',
                                opacity: overlayOpacity
                            }
                        ]}
                    />
                </TouchableOpacity>
            )}

            {/* Wishlist Drawer Panel */}
            <Animated.View
                style={[
                    styles.drawerPanel,
                    {
                        transform: [{ translateX: drawerAnim }],
                        width: width * 0.75,
                    }
                ]}
            >
                <View style={styles.drawerHeader}>
                    <Text style={[styles.drawerTitle, { color: COLORS.primaryText }]}>🎁 心愿单</Text>
                    <TouchableOpacity onPress={closeDrawer} style={styles.drawerCloseBtn}>
                        <Ionicons name="close" size={24} color={COLORS.secondaryText} />
                    </TouchableOpacity>
                </View>
                <WishlistView isVisible={isDrawerOpen} />
            </Animated.View>


            <Modal
                visible={isStackModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setStackModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>创建卡片堆</Text>
                        <Text style={styles.modalSubtitle}>选择要归档的实体</Text>
                        <FlatList
                            data={getAllItems()}
                            keyExtractor={item => item.id}
                            style={{ maxHeight: 400, width: '100%' }}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[styles.itemSelectRow, selectedItemsForStack.includes(item.id) && styles.itemSelected]}
                                    onPress={() => toggleItemSelection(item.id)}
                                >
                                    <Image source={item.image ? { uri: item.image } : null} style={styles.selectThumb} />
                                    <Text style={styles.selectTitle}>{item.title}</Text>
                                    {selectedItemsForStack.includes(item.id) && (
                                        <Ionicons name="checkmark-circle" size={20} color={COLORS.accent} />
                                    )}
                                </TouchableOpacity>
                            )}
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity onPress={() => setStackModalVisible(false)} style={styles.modalBtnCancel}>
                                <Text style={styles.modalBtnTextInternal}>取消</Text>
                            </TouchableOpacity>
                            <TouchableOpacity onPress={handleCreateStack} style={styles.modalBtnConfirm}>
                                <Text style={[styles.modalBtnTextInternal, { color: '#FFF' }]}>创建</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={menuState.visible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setMenuState(prev => ({ ...prev, visible: false }))}
            >
                <TouchableOpacity
                    style={styles.menuOverlay}
                    activeOpacity={1}
                    onPress={() => setMenuState(prev => ({ ...prev, visible: false }))}
                >
                    <View style={[styles.customMenuContainer, { top: menuState.y + 10, right: 40 }]}>
                        <TouchableOpacity style={styles.menuOption} onPress={() => handleMenuAction('editDetails')}>
                            <Text style={styles.menuOptionText}>编辑详情</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.menuOption} onPress={() => handleMenuAction('addSubColumn')}>
                            <Text style={styles.menuOptionText}>+ 增加子栏</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.menuOption} onPress={() => handleMenuAction('stack')}>
                            <Text style={styles.menuOptionText}>组合到此栏</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.menuOption, { borderBottomWidth: 0 }]} onPress={() => handleMenuAction('delete')}>
                            <Text style={[styles.menuOptionText, styles.menuOptionDestructive]}>删除该栏</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            <Modal
                visible={isMoveModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setMoveModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={[styles.modalContent, { maxHeight: '80%' }]}>
                        <Text style={styles.modalTitle}>移动 "{itemToMove?.title}" 到...</Text>
                        <ScrollView style={{ width: '100%' }}>
                            {categories.map(cat => (
                                <View key={cat.id}>
                                    <TouchableOpacity
                                        style={styles.modalCategoryRow}
                                        onPress={async () => {
                                            if (itemToMove) {
                                                await handleMoveItem(itemToMove.id, cat.id);
                                                setMoveModalVisible(false);
                                                setItemToMove(null);
                                            }
                                        }}
                                    >
                                        <Text style={styles.modalCategoryTitle}>{cat.title}</Text>
                                        <Ionicons name="chevron-forward" size={16} color={COLORS.secondaryText} />
                                    </TouchableOpacity>
                                    {cat.children && cat.children.map(sub => (
                                        <TouchableOpacity
                                            key={sub.id}
                                            style={styles.modalSubCategoryRow}
                                            onPress={async () => {
                                                if (itemToMove) {
                                                    await handleMoveItem(itemToMove.id, sub.id);
                                                    setMoveModalVisible(false);
                                                    setItemToMove(null);
                                                }
                                            }}
                                        >
                                            <View style={styles.subCategoryIndicator} />
                                            <Text style={styles.modalSubCategoryTitle}>{sub.title}</Text>
                                            <Ionicons name="chevron-forward" size={14} color={COLORS.secondaryText} />
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ))}
                        </ScrollView>
                        <TouchableOpacity
                            style={[styles.modalBtnCancel, { marginTop: 10 }]}
                            onPress={() => {
                                setMoveModalVisible(false);
                                setItemToMove(null);
                            }}
                        >
                            <Text style={styles.modalBtnTextInternal}>取消</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>


            {/* Drag Overlay */}
            {
                draggingItem && (
                    <View style={StyleSheet.absoluteFill} pointerEvents="none" zIndex={999}>
                        <Animated.View style={[
                            styles.card,
                            { position: 'absolute', top: 0, left: 0, opacity: 0.9, shadowOpacity: 0.5, elevation: 10 }
                        ]}>
                            <Image source={{ uri: draggingItem.image }} style={styles.itemImage} resizeMode="cover" />
                        </Animated.View>
                    </View>
                )
            }
        </SafeAreaView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    verticalListContainer: {
        paddingBottom: 50,
    },
    categoryContainer: {
        marginBottom: 10,
        paddingVertical: 0,
        paddingHorizontal: 0,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 4, // Slightly reduced
        marginBottom: 2,
    },
    categoryTitleInput: {
        fontSize: 24,
        fontWeight: '600',
        color: COLORS.primaryText,
        letterSpacing: 0.5,
        flex: 1,
    },
    multiColumnMainTitle: {
        fontSize: 28,
        fontWeight: '700',
    },
    subCategoryContainer: {
        marginTop: 0,
        marginBottom: 0,
    },
    subHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 4,
        marginBottom: 2,
        paddingRight: 20,
    },
    subHeaderSubtitleRow: {
        paddingHorizontal: 12, // Reduced from 20
        marginBottom: 10,
    },
    subCategoryTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: COLORS.primaryText,
    },
    subCategorySubtitle: {
        fontSize: 14,
        color: COLORS.secondaryText,
        fontStyle: 'italic',
    },
    addSubColumnButton: {
        marginHorizontal: 20,
        marginBottom: 20,
        padding: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(154, 173, 188, 0.2)',
        alignItems: 'center',
    },
    addSubColumnText: {
        color: COLORS.accent,
        fontWeight: '600',
    },
    horizontalListContainer: {
        paddingHorizontal: 20, // Match global padding (was 12)
        paddingBottom: 0,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 15,
        paddingBottom: 20,
    },
    gridItemWrapper: {
        margin: 5,
    },
    divider: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginHorizontal: 20,
        marginTop: 5,
        opacity: 0.5,
    },
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    // Custom Header Icons
    headerIconBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 1
    },
    headerTitle: {
        fontSize: 34,
        fontWeight: '800',
        color: COLORS.primaryText,
        letterSpacing: -1,
    },
    segmentContainer: {
        flexDirection: 'row',
        marginHorizontal: 20,
        backgroundColor: '#E5E5EA', // Slightly darker to stand out on background
        borderRadius: 12,
        padding: 4,
    },
    segmentBtn: {
        flex: 1,
        justifyContent: 'center', // Center vertically
        paddingVertical: 6,      // Reduced from 8
        alignItems: 'center',
        borderRadius: 10,
    },
    segmentBtnActive: {
        backgroundColor: '#FFF',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    segmentText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.secondaryText,
    },
    segmentTextActive: {
        color: COLORS.primaryText,
    },
    addSubColumnText: {
        color: COLORS.accent,
        fontWeight: '600',
    },
    horizontalListContainer: {
        paddingHorizontal: 20,
        paddingBottom: 10,
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: 15,
        paddingBottom: 20,
    },
    gridItemWrapper: {
        margin: 5,
    },
    divider: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginHorizontal: 20,
        marginTop: 0, // Reduced from 5
        marginBottom: 0, // No extra bottom margin
        opacity: 0.5,
    },
    card: {
        width: CARD_SIZE,
        height: CARD_SIZE + 40,
        backgroundColor: '#fff',
        borderRadius: 16,
        alignItems: 'center',
        padding: 0, // Removed padding for full bleed image look
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        marginBottom: 16,
    },
    addCard: {
        backgroundColor: COLORS.addCard,
        shadowOpacity: 0,
        justifyContent: 'center',
    },
    imageContainer: {
        width: '100%',
        height: undefined,
        aspectRatio: 1,
        borderTopLeftRadius: 16, // Match card radius
        borderTopRightRadius: 16,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
        overflow: 'hidden',
        backgroundColor: '#F7F7F7',
        marginBottom: 10,
    },
    itemImage: {
        width: '100%',
        height: '100%',
        backgroundColor: '#D1CDC7',
    },
    cardTitle: {
        fontSize: 15,
        color: COLORS.primaryText,
        fontWeight: '600',
        marginBottom: 8,
        textAlign: 'center',
        paddingHorizontal: 8,
    },
    addIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    addIcon: {
        fontSize: 28,
        color: '#fff',
        lineHeight: 32,
    },
    addText: {
        fontSize: 14,
        color: '#fff',
        fontWeight: '600',
    },
    addCategoryButton: {
        margin: 20,
        height: 55,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: COLORS.accent,
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(154, 173, 188, 0.1)',
    },
    addCategoryText: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.accent,
    },
    stackCard: {
        backgroundColor: COLORS.stackCard,
        borderWidth: 1,
        borderColor: '#BCAAA4',
    },
    stackImageContainer: {
        borderWidth: 2,
        borderColor: '#FFF',
        backgroundColor: '#EFEFEF',
    },
    stackGrid: {
        width: '100%',
        height: '100%',
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    stackGridItem: {
        width: '50%',
        height: '50%',
        padding: 1,
    },
    stackGridImage: {
        width: '100%',
        height: '100%',
        borderRadius: 4,
    },
    stackCountBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderTopLeftRadius: 8,
    },
    stackCountText: {
        color: '#FFF',
        fontSize: 10,
        fontWeight: 'bold',
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '85%',
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 5,
        color: COLORS.primaryText,
    },
    modalSubtitle: {
        fontSize: 14,
        color: COLORS.secondaryText,
        marginBottom: 20,
    },
    itemSelectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        width: '100%',
    },
    itemSelected: {
        backgroundColor: '#F0F4F5',
    },
    selectThumb: {
        width: 40,
        height: 40,
        borderRadius: 8,
        backgroundColor: '#E0E0E0',
        marginRight: 10,
    },
    selectTitle: {
        fontSize: 14,
        color: COLORS.primaryText,
        flex: 1,
    },
    modalActions: {
        flexDirection: 'row',
        marginTop: 20,
        width: '100%',
        justifyContent: 'space-around',
    },
    modalBtnCancel: {
        paddingVertical: 10,
        paddingHorizontal: 20,
    },
    modalBtnConfirm: {
        backgroundColor: COLORS.accent,
        paddingVertical: 10,
        paddingHorizontal: 30,
        borderRadius: 20,
    },
    modalBtnTextInternal: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.secondaryText,
    },
    cardNeglected: {
        backgroundColor: '#F5F5F5',
        opacity: 0.95,
        borderColor: '#E0E0E0',
        borderWidth: 1,
    },
    neglectedOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(100, 100, 100, 0.05)',
    },
    cardFarewell: {
        backgroundColor: '#F3E5AB',
        borderColor: '#E6D7B9',
        borderWidth: 1,
        transform: [{ rotate: '1deg' }],
    },
    imageContainerFarewell: {
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        borderWidth: 0,
    },
    farewellOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(139, 69, 19, 0.05)',
    },
    cardTitleFarewell: {
        color: '#8B7355',
        fontStyle: 'italic',
    },
    menuOverlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 999,
    },
    customMenuContainer: {
        position: 'absolute',
        backgroundColor: '#FFF',
        borderRadius: 16,
        paddingVertical: 8,
        width: 160,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 10,
    },
    menuOption: {
        paddingVertical: 12,
        paddingHorizontal: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
    },
    menuOptionText: {
        fontSize: 16,
        color: COLORS.primaryText,
    },
    menuOptionDestructive: {
        color: '#E53935',
    },
    modalCategoryRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    modalCategoryTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.primaryText,
    },
    modalSubCategoryRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingLeft: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    modalSubCategoryTitle: {
        fontSize: 16,
        color: COLORS.secondaryText,
        flex: 1,
        marginLeft: 10,
    },
    subCategoryIndicator: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: COLORS.secondaryText,
        opacity: 0.5,
    },
    // Drawer styles
    drawerPanel: {
        position: 'absolute',
        top: 0,
        left: 0,
        bottom: 0,
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 2, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
        elevation: 10,
        zIndex: 100,
    },
    drawerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 15,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.1)',
    },
    drawerTitle: {
        fontSize: 24,
        fontWeight: '700',
    },
    drawerCloseBtn: {
        padding: 8,
    },
    listContainer: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        marginHorizontal: 20,
        marginVertical: 4,
        paddingVertical: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    listDivider: {
        height: 1,
        backgroundColor: '#F0F0F0',
        marginLeft: 60, // Indent past image
    },
});
