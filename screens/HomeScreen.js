import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, SafeAreaView, Image, Dimensions, TextInput, ScrollView, Alert, Modal, ActionSheetIOS, Platform, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PagerView from 'react-native-pager-view';
// GestureDetector removed - using PanResponder instead

// Removed PagerView
import WishlistView from './components/WishlistView';
import MuseumView from './components/MuseumView';
// runOnJS removed - no longer using reanimated
import { initDatabase, getCategoriesWithItems, insertCategory, insertSubCategory, updateCategoryTitle, insertItem, updateItem, deleteItem, createStack, seedDatabase, deleteCategory, moveItem, reorderItems, updateItemOrder } from '../database';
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
const CategoryBlock = React.memo(({ category, onUpdateTitle, onInteract, renderItemCard, renderAddCard, isCollapsed, onToggleCollapse, onUpdateSubCategoryTitle, checkCollapsed, setRef, colors }) => {
    return (
        <View
            style={[styles.categoryContainer, { backgroundColor: colors.background }]} // Use transparent or theme bg if needed
            ref={ref => setRef && setRef(category.id, ref)}
        >
            <View style={styles.headerRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <TouchableOpacity
                        onPress={() => onToggleCollapse(category.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={{ marginRight: 8 }}
                    >
                        <Ionicons
                            name={isCollapsed ? "chevron-forward" : "chevron-down"}
                            size={20}
                            color={colors.secondaryText}
                        />
                    </TouchableOpacity>

                    <CategoryTitleInput
                        categoryId={category.id}
                        title={category.title}
                        onUpdate={onUpdateTitle}
                        placeholder="分类名称"
                        style={{ color: colors.primaryText }}
                        placeholderTextColor={colors.secondaryText}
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
                        category.items && category.items.length > 0 ? (
                            <FlatList
                                data={category.items}
                                renderItem={({ item }) => renderItemCard(item, category.id)}
                                keyExtractor={item => item.id}
                                horizontal={true}
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.horizontalListContainer}
                                ItemSeparatorComponent={() => <View style={{ width: 20 }} />}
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
                    )}

                    {/* 2. Sub-Columns Layer (Recursive) */}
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
                            setRef={setRef}
                            depth={1}
                            onUpdateSubCategoryTitle={onUpdateSubCategoryTitle}
                            checkCollapsed={checkCollapsed}
                        />
                    ))}
                </>
            )}
            <View style={styles.divider} />
        </View>
    );
});

const SubCategoryRow = React.memo(({ subCategory, onUpdateTitle, renderItemCard, renderAddCard, isCollapsed, onToggleCollapse, onInteract, setRef, depth = 1, onUpdateSubCategoryTitle, checkCollapsed }) => {
    // Limit recursion depth to 5
    if (depth > 5) return null;

    // Dynamic Styles based on depth
    const indentWithBorder = {
        marginLeft: 12, // Fixed small indentation
        paddingLeft: 12, // Inner padding
        borderLeftWidth: 2,
        borderLeftColor: '#E0E0E0', // Visual Guide Line
        marginVertical: 4, // Breathing room
    };

    // Calculate font size (decreasing with depth)
    const fontSize = Math.max(14, 18 - (depth * 1));
    const isDeep = depth > 2;

    return (
        <View
            style={[
                styles.subCategoryContainer,
                depth > 1 ? indentWithBorder : { marginTop: 2 } // Significantly reduced from 10
            ]}
            ref={ref => setRef && setRef(subCategory.id, ref)}
        >
            <View style={[styles.subHeaderRow, { opacity: isDeep ? 0.9 : 1 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    {/* Arrow for Sub-Column */}
                    <TouchableOpacity
                        onPress={() => onToggleCollapse(subCategory.id)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        style={{ marginRight: 6 }}
                    >
                        <Ionicons
                            name={isCollapsed ? "chevron-forward" : "chevron-down"}
                            size={Math.max(16, 20 - depth)} // Smaller arrows for deeper levels
                            color={COLORS.secondaryText}
                        />
                    </TouchableOpacity>

                    <CategoryTitleInput
                        categoryId={subCategory.id}
                        title={subCategory.title}
                        onUpdate={onUpdateTitle}
                        style={[
                            styles.subCategoryTitle,
                            { fontSize: fontSize, fontWeight: depth > 1 ? '400' : '600' }
                        ]}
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
                        <FlatList
                            data={subCategory.items}
                            renderItem={({ item }) => renderItemCard(item, subCategory.id)}
                            keyExtractor={item => item.id}
                            horizontal={true}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.horizontalListContainer}
                            ItemSeparatorComponent={() => <View style={{ width: 20 }} />}
                            ListFooterComponent={() => (
                                <View style={{ marginLeft: subCategory.items.length > 0 ? 20 : 0 }}>
                                    {renderAddCard(subCategory.id)}
                                </View>
                            )}
                        />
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
                        />
                    ))}
                </>
            )}
        </View>
    );
});

// Multi-Column Block (Main Header Also Foldable)
const MultiColumnCategoryBlock = React.memo(({ category, onUpdateTitle, onInteract, renderItemCard, renderAddCard, onUpdateSubCategoryTitle, isCollapsed, onToggleCollapse, checkCollapsed }) => {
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
    const [currentView, setCurrentView] = useState('inventory'); // 'inventory' | 'wishlist' | 'museum'
    const pagerRef = useRef(null);

    // Helpers to map View <-> Index
    const VIEW_INDEX = { 'wishlist': 0, 'inventory': 1, 'museum': 2 };
    const INDEX_VIEW = { 0: 'wishlist', 1: 'inventory', 2: 'museum' };

    // Modal & Menu States
    const [isStackModalVisible, setStackModalVisible] = useState(false);
    const [currentCategoryForStack, setCurrentCategoryForStack] = useState(null);
    const [selectedItemsForStack, setSelectedItemsForStack] = useState([]);
    const [menuState, setMenuState] = useState({ visible: false, categoryId: null, y: 0 });
    const [collapsedCategories, setCollapsedCategories] = useState(new Set());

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

    const handleSelectView = useCallback((view) => {
        // Sync PagerView
        const index = VIEW_INDEX[view];
        pagerRef.current?.setPage(index);

        setCurrentView(view);
        // Auto close menu
        if (isMenuOpen) {
            toggleMenu();
        }
    }, [isMenuOpen, toggleMenu]);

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

            const filteredData = cleanedData.filter(cat => {
                const hasItems = cat.items && cat.items.length > 0;
                const hasChildren = cat.children && cat.children.length > 0;
                const isSpecial = cat.title === '我的物品' || cat.title === '新分类' || cat.title === '新栏目';
                return hasItems || hasChildren || isSpecial;
            });
            setCategories(filteredData);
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
        if (selectedItemsForStack.length < 1) return Alert.alert('提示', '请至少选择一个物品');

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
                    item.isStack && styles.stackCard,
                    !item.isStack && isFarewell && styles.cardFarewell,
                    !item.isStack && isNeglected && styles.cardNeglected,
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
                                Alert.alert(
                                    '删除物品',
                                    `确定要删除 "${item.title}" 吗？`,
                                    [
                                        { text: '取消', style: 'cancel' },
                                        {
                                            text: '删除',
                                            style: 'destructive',
                                            onPress: () => handleDeleteItem(categoryId, item.id)
                                        }
                                    ]
                                );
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
                            categoryTitle: '物品详情',
                            onSave: (newItem) => handleSaveItem(categoryId, newItem),
                            onDelete: () => handleDeleteItem(categoryId, item.id)
                        });
                    }
                }}
            >
                <View style={[
                    styles.imageContainer,
                    item.isStack && styles.stackImageContainer,
                    !item.isStack && isFarewell && styles.imageContainerFarewell,
                ]}>
                    {item.isStack ? (
                        <View style={styles.stackGrid}>
                            {item.children?.slice(0, 4).map((child, index) => (
                                <View key={child.id} style={styles.stackGridItem}>
                                    {child.image ? (
                                        <Image source={{ uri: child.image }} style={styles.stackGridImage} />
                                    ) : (
                                        <View style={[styles.stackGridImage, { backgroundColor: '#E0E0E0' }]} />
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        item.image ? (
                            <Image
                                source={{ uri: item.image }}
                                style={[styles.itemImage, isNeglected && { opacity: 0.7 }, isFarewell && { opacity: 0.8 }]}
                                resizeMode="cover"
                            />
                        ) : (
                            <View style={[styles.itemImage]} />
                        )
                    )}

                    {!item.isStack && isNeglected && <View style={styles.neglectedOverlay} />}
                    {!item.isStack && isFarewell && <View style={styles.farewellOverlay} />}

                    {item.isStack && (
                        <View style={styles.stackCountBadge}>
                            <Text style={styles.stackCountText}>{item.children?.length || 0}</Text>
                        </View>
                    )}
                </View>
                <Text style={[styles.cardTitle, isFarewell && styles.cardTitleFarewell]}>{item.title}</Text>
            </TouchableOpacity>
        );
    }, [navigation, handleSaveItem, handleDeleteItem, handleSaveStack, draggingItem]);

    const renderAddCard = useCallback((categoryId) => {
        return (
            <TouchableOpacity
                key="add_btn"
                style={[styles.card, styles.addCard]}
                onPress={() => navigation.navigate('AddItem', {
                    categoryTitle: '新物品',
                    onSave: (newItem) => handleSaveItem(categoryId, newItem)
                })}
            >
                <View style={styles.addIconContainer}>
                    <Text style={styles.addIcon}>+</Text>
                </View>
                <Text style={styles.addText}>添加</Text>
            </TouchableOpacity>
        );
    }, [navigation, handleSaveItem]);

    const renderCategoryBlock = useCallback(({ item: category }) => {
        return (
            <CategoryBlock
                category={category}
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
            />
        );
    }, [handleUpdateCategoryTitle, handleCategoryInteraction, renderItemCard, renderAddCard, collapsedCategories, toggleCategoryCollapse, handleUpdateSubCategory, checkCollapsed, COLORS]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: COLORS.background }]}>
            <View style={styles.header}>
                {/* ... (keep header Top Row) ... */}
                <View style={styles.headerTopRow}>
                    <TouchableOpacity onPress={toggleMenu} style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={[styles.headerTitle, { color: COLORS.headerText }]}>物品仓库</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.searchButton, { backgroundColor: COLORS.card }]}>
                        <Ionicons name="search" size={24} color={COLORS.primaryText} />
                    </TouchableOpacity>
                </View>

                {/* Segmented Control (Collapsible) */}
                <Animated.View style={[
                    styles.segmentContainer,
                    {
                        height: menuAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 42]
                        }),
                        opacity: menuAnimation,
                        overflow: 'hidden',
                        marginTop: menuAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 10]
                        }),
                        marginBottom: menuAnimation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, 10]
                        })
                    }
                ]}>
                    <TouchableOpacity
                        style={[styles.segmentBtn, currentView === 'wishlist' && styles.segmentBtnActive]}
                        onPress={() => handleSelectView('wishlist')}
                    >
                        <Text style={[styles.segmentText, currentView === 'wishlist' && styles.segmentTextActive]}>🎁 心愿</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.segmentBtn, currentView === 'inventory' && styles.segmentBtnActive]}
                        onPress={() => handleSelectView('inventory')}
                    >
                        <Text style={[styles.segmentText, currentView === 'inventory' && styles.segmentTextActive]}>📦 物品</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.segmentBtn, currentView === 'museum' && styles.segmentBtnActive]}
                        onPress={() => handleSelectView('museum')}
                    >
                        <Text style={[styles.segmentText, currentView === 'museum' && styles.segmentTextActive]}>🏛️ 旧物</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>

            {/* PagerView for Swipe Transitions */}
            <PagerView
                ref={pagerRef}
                style={{ flex: 1 }}
                initialPage={1} // Default: Inventory (Index 1)
                onPageSelected={(e) => {
                    const idx = e.nativeEvent.position;
                    // Only update if different to avoid loop, though React handles basic diff
                    const newView = INDEX_VIEW[idx];
                    if (newView !== currentView) {
                        setCurrentView(newView);
                    }
                }}
            >
                {/* Page 0: Wishlist */}
                <View key="0" style={{ flex: 1 }}>
                    <WishlistView isVisible={currentView === 'wishlist'} />
                    {/* Always mounted, but isVisible prop triggers data load */}
                </View>

                {/* Page 1: Inventory */}
                <View key="1" style={{ flex: 1 }}>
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

                {/* Page 2: Museum */}
                <View key="2" style={{ flex: 1 }}>
                    <MuseumView isVisible={currentView === 'museum'} />
                </View>
            </PagerView>


            <Modal
                visible={isStackModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setStackModalVisible(false)}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>创建卡片堆</Text>
                        <Text style={styles.modalSubtitle}>选择要归档的物品</Text>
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
        marginBottom: 0, // Removed gap between categories
    },
    headerRow: {
        paddingHorizontal: 20,
        marginTop: 5, // Reduced from 10
        marginBottom: 10, // Reduced from 15
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
        marginBottom: 0, // Tightened
    },
    subHeaderRow: {
        paddingHorizontal: 20,
        marginBottom: 2, // Reduced from 5
        flexDirection: 'row',
        alignItems: 'center',
    },
    subHeaderSubtitleRow: {
        paddingHorizontal: 20,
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
        paddingHorizontal: 20,
        paddingBottom: 0, // Reduced from 10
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
    header: {
        backgroundColor: COLORS.background, // Match page background
        // Removed shadow to blend in
        // ...SHADOW, 
        zIndex: 100,
        paddingBottom: 0,
        // Removed border radius for seamless look
    },
    headerTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 10,
        marginBottom: 5, // Reduced from 15
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: COLORS.primaryText,
        letterSpacing: 0.5,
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
        height: CARD_SIZE + 30,
        backgroundColor: '#fff',
        borderRadius: 16,
        alignItems: 'center',
        padding: 5,
        shadowColor: "#8D9EA5",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 4,
        marginBottom: 10,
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
        flex: 1,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#F0F0F0',
        marginBottom: 8,
    },
    itemImage: {
        width: '100%',
        height: '100%',
        backgroundColor: '#D1CDC7',
    },
    cardTitle: {
        fontSize: 14,
        color: COLORS.primaryText,
        fontWeight: '500',
        marginBottom: 5,
        textAlign: 'center',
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
        borderRadius: 12,
        paddingVertical: 5,
        width: 150,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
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
});
