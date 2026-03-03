import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  ActionSheetIOS,
  Platform,
  Animated,
  PanResponder,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
// PagerView removed - using drawer navigation
// GestureDetector removed - using PanResponder instead

// Removed PagerView
import WishlistView from "../components/WishlistView";
import SearchOverlay from "@shared/components/ui/SearchOverlay";
import SubCategoryManagerModal from "../components/SubCategoryManagerModal";
// MuseumView moved to Profile screen
// runOnJS removed - no longer using reanimated
import {
  initDatabase,
  getCategoriesWithItems,
  insertCategory,
  insertSubCategory,
  updateCategoryTitle,
  insertItem,
  updateItem,
  deleteItem,
  createStack,
  seedDatabase,
  deleteCategory,
  moveItem,
  reorderItems,
  updateItemOrder,
  updateCategoryDetails,
  syncMentionLinks,
  reorderCategories,
  getRecentItems,
} from "@shared/database";
import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import styles, { COLORS, SHADOW } from "./HomeScreen.styles";
import { CategoryTitleInput, CategoryBlock, SubCategoryRow, MultiColumnCategoryBlock } from "../components/CategoryComponents";

const { width } = Dimensions.get('window');
const CARD_SIZE = 150;


export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const { wallpaper } = useWallpaper();
  const COLORS = theme.colors;

  const [categories, setCategories] = useState([]);
  const [recentItems, setRecentItems] = useState([]);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchFilter, setSearchFilter] = useState(null);

  // Refs for pull-to-reveal recent items
  const categoryListRef = useRef(null);
  const recentHeaderScrolledRef = useRef(false);
  const recentHeaderHeight = useRef(0);
  const hasTriggeredHaptic = useRef(false);
  const isUserDragging = useRef(false);
  const isRecentOpen = useRef(false);

  // Drawer state for Wishlist side panel
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const drawerAnim = useRef(new Animated.Value(-width * 0.75)).current; // Start off-screen (75% width)
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const DRAWER_WIDTH = width * 0.75; // 75% of screen width

  // Drawer open/close functions
  const openDrawer = useCallback(() => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.spring(drawerAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const closeDrawer = useCallback(() => {
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: -DRAWER_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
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
        return (
          evt.nativeEvent.pageX < 40 &&
          gestureState.dx > 10 &&
          Math.abs(gestureState.dy) < 30
        );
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
      },
    }),
  ).current;

  // Modal & Menu States
  const [isStackModalVisible, setStackModalVisible] = useState(false);
  const [currentCategoryForStack, setCurrentCategoryForStack] = useState(null);
  const [selectedItemsForStack, setSelectedItemsForStack] = useState([]);
  const [menuState, setMenuState] = useState({
    visible: false,
    categoryId: null,
    y: 0,
  });
  const [collapsedCategories, setCollapsedCategories] = useState(new Set());
  const [managerCategory, setManagerCategory] = useState(null);

  // Keep managerCategory in sync with categories after data reloads
  useEffect(() => {
    if (managerCategory) {
      const findCat = (cats) => {
        for (const c of cats) {
          if (c.id === managerCategory.id) return c;
          if (c.children) {
            const found = findCat(c.children);
            if (found) return found;
          }
        }
        return null;
      };
      const updated = findCat(categories);
      if (updated) {
        setManagerCategory(updated);
      }
    }
  }, [categories]);

  // Card Size State: 'large' | 'medium' | 'small'
  const [cardSize, setCardSize] = useState("medium");

  // Flat All Items Mode Filters
  const [activeCategoryFilter, setActiveCategoryFilter] = useState("All");
  const [activeSubFilter, setActiveSubFilter] = useState("全部");

  // Dynamic Card Dimensions based on size
  // 优化：缩小间距，更高效地利用显示面积
  const cardDimensions = useMemo(() => {
    const screenWidth = width;
    const padding = 20; // Correct alignment with header (was 12)

    switch (cardSize) {
      case "large": // 3 columns - Masonry/Fancy style
        return {
          columns: 3,
          gap: 8,
          cardWidth: (screenWidth - padding * 2 - 8 * 2) / 3,
          cardHeight: (screenWidth - padding * 2 - 8 * 2) / 3 + 60,
          titleSize: 12,
          imageRadius: 16,
          isMasonry: true,
        };
      case "medium": // 3 columns (default)
      default:
        return {
          columns: 3,
          gap: 10,
          cardWidth: (screenWidth - padding * 2 - 10 * 2) / 3,
          cardHeight: (screenWidth - padding * 2 - 10 * 2) / 3 + 32,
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
      easing: isMenuOpen ? undefined : undefined, // Easing.ease (default is elastic-ish sometimes)
    }).start();
    setIsMenuOpen(!isMenuOpen);
  }, [isMenuOpen, menuAnimation]);

  // handleSelectView removed - using drawer navigation instead

  // Custom Drag State
  const [draggingItem, setDraggingItem] = useState(null);
  const dropZones = useRef({}); // { id: { pageX, pageY, width, height } }
  const categoryRefs = useRef({});

  const measureDropZones = () => {
    Object.keys(categoryRefs.current).forEach((id) => {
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
        return items.filter((item) => {
          // 1. Remove if status is Farewell
          if (item.status === "告别") return false;

          // 2. Filter Stack Children
          if (item.isStack && item.children) {
            item.children = filterOutFarewell(item.children);
          }
          return true;
        });
      };

      // Apply filter to all categories
      const cleanedData = data.map((cat) => {
        // 1. Single Column Items
        if (cat.items) {
          cat.items = filterOutFarewell(cat.items);
        }
        // 2. Multi Column Sub-Categories
        if (cat.children) {
          cat.children.forEach((subCat) => {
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

      // Load recent items
      const recent = await getRecentItems(10);
      setRecentItems(recent);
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

    const unsubscribe = navigation.addListener("focus", () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation, loadData]);

  // Helpers
  // Map to quickly get category hierarchy information for rendering cards
  const categoryHierarchyMap = useMemo(() => {
    const map = {};
    const traverse = (cats, topLevelName) => {
      cats.forEach((c) => {
        const currentTop = topLevelName || c.title;
        map[c.id] = {
          title: c.title,
          topLevel: currentTop,
        };
        if (c.children) traverse(c.children, currentTop);
      });
    };
    traverse(categories, null);
    return map;
  }, [categories]);

  // Dynamically calculate subcategories (次栏) for the secondary filter based on active category
  const dynamicSubFilters = useMemo(() => {
    if (activeCategoryFilter === "All") return []; // Hide sub-filters when "近期物品" is selected

    const activeCat = categories.find((c) => c.title === activeCategoryFilter);
    if (!activeCat || !activeCat.children || activeCat.children.length === 0)
      return [];

    return ["全部", ...activeCat.children.map((child) => child.title)];
  }, [categories, activeCategoryFilter]);

  // Setup animated tab value (0 = large, 1 = medium, 2 = list)
  const getTabIndex = (size) => {
    if (size === "large") return 0;
    if (size === "medium") return 1;
    return 2;
  };
  const tabSlideAnim = useRef(
    new Animated.Value(getTabIndex(cardSize)),
  ).current;

  useEffect(() => {
    Animated.spring(tabSlideAnim, {
      toValue: getTabIndex(cardSize),
      useNativeDriver: true,
      bounciness: 4,
      speed: 12,
    }).start();
  }, [cardSize]);

  // Compute flat items for Masonry "All Items" view
  const getFlatItems = useMemo(() => {
    let all = [];
    const traverse = (cats, parentCatName) => {
      cats.forEach((c) => {
        const topLevelName = parentCatName || c.title; // Keep track of top-level category name for filtering
        if (c.items) {
          c.items.forEach((item) => {
            all.push({
              ...item,
              topLevelCategoryName: topLevelName,
              parentCategoryId: c.id,
              subCategoryName: topLevelName === c.title ? null : c.title,
            });
          });
        }
        if (c.children) {
          traverse(c.children, topLevelName);
        }
      });
    };
    traverse(categories, null);

    // Sort by newest addition by default
    all.sort(
      (a, b) =>
        new Date(b.created_at || b.date || 0) -
        new Date(a.created_at || a.date || 0),
    );

    // Apply Category Filter
    let filtered = all;
    if (activeCategoryFilter !== "All") {
      filtered = filtered.filter(
        (item) => item.topLevelCategoryName === activeCategoryFilter,
      );
    }

    // Apply Dynamic Subcategory Filter
    if (activeCategoryFilter !== "All" && activeSubFilter !== "全部") {
      filtered = filtered.filter(
        (item) => item.subCategoryName === activeSubFilter,
      );
    }

    return filtered;
  }, [categories, activeCategoryFilter, activeSubFilter]);

  // Used for adding to stack logic currently
  const getAllItems = () => {
    let all = [];
    const traverse = (cats) => {
      cats.forEach((c) => {
        if (c.items) {
          all = [...all, ...c.items.filter((i) => !i.isStack)];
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
      setSelectedItemsForStack((prev) => prev.filter((id) => id !== itemId));
    } else {
      setSelectedItemsForStack((prev) => [...prev, itemId]);
    }
  };

  const handleCreateStack = async () => {
    if (selectedItemsForStack.length < 1)
      return Alert.alert("提示", "请至少选择一个实体");

    const newStack = {
      id: `stack_${Date.now()}`,
      title: "新卡片堆",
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
  const handleUpdateCategoryTitle = useCallback(
    async (catId, newTitle) => {
      await updateCategoryTitle(catId, newTitle);
      loadData();
    },
    [loadData],
  );

  const handleUpdateSubCategory = useCallback(
    async (subId, title, subtitle) => {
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
        const finalSubtitle =
          subtitle !== null ? subtitle : currentSub.subtitle;
        await updateCategoryTitle(subId, finalTitle, finalSubtitle);
        loadData();
      }
    },
    [categories, loadData],
  );

  const handleAddCategoryPress = () => {
    handleAddCategory("single");
  };

  const handleAddCategory = async (type) => {
    const title = "新分类"; // Simplified title
    await insertCategory(title, type);
    await loadData();
  };

  const handleAddSubColumn = async (parentId) => {
    await insertSubCategory(parentId, "新子栏", "描述");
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

  const handleSaveStack = async (
    categoryId,
    updatedStack,
    deletedChildIds = [],
  ) => {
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
    if (action === "open") {
      // Find the category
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
        // Directly open the hierarchy manager
        setManagerCategory(category);
      }
    }
  }, [categories]);

  // Show sub-category management modal
  const showSubCategoryManager = useCallback((category) => {
    setManagerCategory(category);
  }, []);

  const handleSubCategoryReorder = useCallback(async (orderedIds) => {
    await reorderCategories(orderedIds);
    await loadData();
  }, [loadData]);

  const handleSubCategoryDelete = useCallback(async (subId) => {
    await deleteCategory(subId);
    await loadData();
  }, [loadData]);

  const handleSubCategoryRename = useCallback(async (subId, newTitle) => {
    await updateCategoryTitle(subId, newTitle);
    await loadData();
  }, [loadData]);

  const handleSubCategoryAdd = useCallback(async (parentId) => {
    await handleAddSubColumn(parentId);
  }, [handleAddSubColumn]);



  const handleMoveItem = useCallback(
    async (itemId, targetCategoryId) => {

      await moveItem(itemId, targetCategoryId);
      await loadData();
    },
    [loadData],
  );

  const handleMenuAction = (action) => {
    const categoryId = menuState.categoryId;
    setMenuState((prev) => ({ ...prev, visible: false }));

    if (action === "stack") {
      setTimeout(() => {
        openStackModal(categoryId);
      }, 50);
    } else if (action === "delete") {
      setTimeout(() => {
        Alert.alert("确认删除?", "删除该栏将清空其中所有内容，且不可恢复。", [
          { text: "取消", style: "cancel" },
          {
            text: "确认删除",
            style: "destructive",
            onPress: () => handleDeleteCategory(categoryId),
          },
        ]);
      }, 200);
    } else if (action === "addSubColumn") {
      handleAddSubColumn(categoryId);
    }
  };

  // Navigate to category detail (BioDetail) — used by title press
  const navigateToCategoryDetail = useCallback((categoryId) => {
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
      navigation.navigate("BioDetail", {
        bioItem: {
          id: category.id,
          title: category.title,
          content: category.content || "",
          date: category.date || new Date().toISOString().split("T")[0],
          images: category.images ? JSON.parse(category.images) : [],
          image: null,
        },
        defaultTitle: category.title,
        onSave: async (updatedItem) => {
          await updateCategoryDetails(
            updatedItem.id,
            updatedItem.title,
            updatedItem.content,
            updatedItem.date,
            updatedItem.images,
          );
          await syncMentionLinks(
            updatedItem.id,
            "category",
            updatedItem.content || "",
          );
          loadData();
        },
      });
    }
  }, [categories, navigation, loadData]);

  const toggleCategoryCollapse = useCallback((categoryId) => {
    setCollapsedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) newSet.delete(categoryId);
      else newSet.add(categoryId);
      return newSet;
    });
  }, []);

  const checkCollapsed = useCallback(
    (id) => collapsedCategories.has(id),
    [collapsedCategories],
  );

  const renderItemCard = useCallback(
    (item, categoryId) => {
      const isFarewell = item.status === "告别";
      const isNeglected = item.status === "冷落期";

      // Select a pastel background color based on item.id to ensure consistent coloring
      const pastelColors = [
        "#E4EFE8",
        "#EDEEED",
        "#E8F1F2",
        "#F2E8E4",
        "#EAE6F0",
        "#F0EBE1",
      ];
      const hash = item.id
        ? item.id.split("").reduce((a, b) => a + b.charCodeAt(0), 0)
        : 0;
      const bgColor = pastelColors[hash % pastelColors.length];

      return (
        <TouchableOpacity
          key={item.id}
          style={[
            styles.card,
            {
              width: cardDimensions.cardWidth,
              height: "auto",
              backgroundColor: "transparent",
              borderRadius: 0,
              justifyContent: "flex-start",
              flexDirection: "column",
              shadowOpacity: 0,
              elevation: 0,
              alignItems: "flex-start",
            },
            isFarewell && { opacity: 0.5 },
            isNeglected && { opacity: 0.8 },
            selectedItemsForStack.includes(item.id) && { opacity: 0.6 },
            { opacity: draggingItem?.id === item.id ? 0 : 1 },
          ]}
          onLongPress={() => {
            const options = ["移动到其他分类", "删除", "取消"];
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
                  Alert.alert("删除实体", `确定要删除 "${item.title}" 吗？`, [
                    { text: "取消", style: "cancel" },
                    {
                      text: "删除",
                      style: "destructive",
                      onPress: () => handleDeleteItem(categoryId, item.id),
                    },
                  ]);
                }
              },
            );
          }}
          onPress={() => {
            if (item.isStack) {
              navigation.navigate("StackDetail", {
                stackItem: item,
                onSave: (updatedStack, deletedChildIds) =>
                  handleSaveStack(categoryId, updatedStack, deletedChildIds),
                onDelete: () => handleDeleteItem(categoryId, item.id),
              });
            } else {
              navigation.navigate("AddItem", {
                item: item,
                categoryTitle: "实体详情",
                onSave: (newItem) => handleSaveItem(categoryId, newItem),
                onDelete: () => handleDeleteItem(categoryId, item.id),
              });
            }
          }}
        >
          {/* Image Block */}
          <View
            style={{
              width: cardDimensions.cardWidth,
              height: cardDimensions.cardWidth,
              backgroundColor: "rgba(255,255,255,0.9)",
              borderRadius: 16,
              overflow: "hidden",
              justifyContent: "center",
              alignItems: "center",
              position: "relative",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            {item.image ? (
              <Image
                source={{ uri: item.image }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <LinearGradient
                colors={['#F8F0E8', '#EFE8E0']}
                style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
              >
                <Ionicons
                  name="cube-outline"
                  size={28}
                  color="#C8B8A8"
                />
              </LinearGradient>
            )}
            {/* 关联想法徽章 */}
            {item.linkCount > 0 && (
              <View style={{
                position: 'absolute', top: 6, right: 6,
                backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10,
                paddingHorizontal: 6, paddingVertical: 2,
                flexDirection: 'row', alignItems: 'center',
              }}>
                <Text style={{ fontSize: 9, color: '#FFF' }}>💭 {item.linkCount}</Text>
              </View>
            )}
          </View>

          {/* Text Block */}
          <View
            style={{
              marginTop: 8,
              width: "100%",
              justifyContent: "center",
              paddingHorizontal: 2,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 12,
                fontFamily: "NotoSansSC_400Regular",
                color: "#1C1C1E",
                letterSpacing: 0.2,
                textAlign: "center",
                marginBottom: 2,
              }}
            >
              {item.title}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 9,
                fontFamily: "NotoSansSC_400Regular",
                color: "#8E8E93",
                textAlign: "center",
              }}
            >
              {item.subtitle || " "}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [
      navigation,
      handleSaveItem,
      handleDeleteItem,
      handleSaveStack,
      draggingItem,
      cardDimensions,
      cardSize,
    ],
  );

  const renderAddCard = useCallback(
    (categoryId) => {
      return (
        <TouchableOpacity
          key="add_btn"
          style={[
            styles.card,
            {
              width: cardDimensions.cardWidth,
              height: cardDimensions.cardWidth,
              backgroundColor: "transparent",
              borderRadius: 16,
              borderWidth: 1.5,
              borderColor: "#D4D4D8",
              borderStyle: "dashed",
              justifyContent: "center",
              alignItems: "center",
            },
          ]}
          onPress={() =>
            navigation.navigate("AddItem", {
              categoryTitle: "新实体",
              onSave: (newItem) => handleSaveItem(categoryId, newItem),
            })
          }
        >
          <View
            style={{
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Ionicons name="add" size={28} color="#A1A1AA" />
          </View>
        </TouchableOpacity>
      );
    },
    [navigation, handleSaveItem, cardDimensions],
  );

  const renderCategoryBlock = useCallback(
    ({ item: category, index }) => {
      return (
        <CategoryBlock
          category={category}
          index={index}
          onUpdateTitle={handleUpdateCategoryTitle}
          onInteract={handleCategoryInteraction}
          onEditDetails={navigateToCategoryDetail}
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
    },
    [
      handleUpdateCategoryTitle,
      handleCategoryInteraction,
      navigateToCategoryDetail,
      renderItemCard,
      renderAddCard,
      collapsedCategories,
      toggleCategoryCollapse,
      handleUpdateSubCategory,
      checkCollapsed,
      COLORS,
      cardDimensions,
    ],
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: 'transparent' }]}>
      {/* 壁纸渐变层 */}
      <LinearGradient
        colors={wallpaper.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* 毛玻璃覆盖层 */}
      <BlurView
        intensity={50}
        tint="light"
        style={StyleSheet.absoluteFill}
      />
      {/* 装饰光斑 */}
      <View style={{
        position: 'absolute', top: 80, right: -30,
        width: 180, height: 180, borderRadius: 90,
        backgroundColor: 'rgba(255, 183, 120, 0.08)',
      }} />
      <View style={{
        position: 'absolute', bottom: 200, left: -40,
        width: 200, height: 200, borderRadius: 100,
        backgroundColor: 'rgba(174, 198, 207, 0.08)',
      }} />
      {/* Custom Warehouse Header (Editorial Style) */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingTop: 0,
          paddingBottom: 4,
          backgroundColor: "transparent",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
            <Text
              style={{
                fontSize: 36,
                fontFamily: "NotoSerifSC_700Bold",
                color: "#1C1C1E",
                letterSpacing: -0.5,
                marginBottom: 0,
              }}
            >
              仓库
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {/* View Switcher Segment */}
            <View
              style={{
                flexDirection: "row",
                backgroundColor: "rgba(255,255,255,0.85)",
                borderRadius: 20,
                padding: 3,
                marginRight: 12,
                position: "relative",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 8,
                elevation: 2,
                borderWidth: 0.5,
                borderColor: 'rgba(255,255,255,0.6)',
              }}
            >
              {/* Animated Sliding Pill */}
              <Animated.View
                style={{
                  position: "absolute",
                  left: 3,
                  top: 3,
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: "#FFF",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.15,
                  shadowRadius: 3,
                  elevation: 3,
                  transform: [
                    {
                      translateX: tabSlideAnim.interpolate({
                        inputRange: [0, 1, 2],
                        outputRange: [0, 36, 72], // 34px width + 2px spacing = 36px step
                      }),
                    },
                  ],
                }}
              />

              <TouchableOpacity
                onPress={() => setCardSize("large")}
                style={{
                  width: 34,
                  height: 34,
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1,
                  paddingRight: 1, // visual centering
                }}
              >
                <Ionicons
                  name={cardSize === "large" ? "cube" : "cube-outline"}
                  size={16}
                  color={cardSize === "large" ? "#007AFF" : "#8E8E93"}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setCardSize("medium")}
                style={{
                  width: 34,
                  height: 34,
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1,
                  marginLeft: 2,
                }}
              >
                <Ionicons
                  name={cardSize === "medium" ? "albums" : "albums-outline"}
                  size={16}
                  color={cardSize === "medium" ? "#007AFF" : "#8E8E93"}
                />
              </TouchableOpacity>


            </View>

            {/* Search Button */}
            <TouchableOpacity
              onPress={() => setSearchVisible(true)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "rgba(255,255,255,0.85)",
                justifyContent: "center",
                alignItems: "center",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 8,
                elevation: 1,
                borderWidth: 0.5,
                borderColor: 'rgba(255,255,255,0.6)',
              }}
            >
              <Ionicons
                name="search"
                size={22}
                color="#1C1C1E"
                style={{ marginLeft: 1, marginBottom: 1 }}
              />
            </TouchableOpacity>

            {/* Settings Button → Profile */}
            <TouchableOpacity
              onPress={() => navigation.navigate("Profile")}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: "rgba(255,255,255,0.85)",
                justifyContent: "center",
                alignItems: "center",
                marginLeft: 8,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.06,
                shadowRadius: 8,
                elevation: 1,
                borderWidth: 0.5,
                borderColor: 'rgba(255,255,255,0.6)',
              }}
            >
              <Ionicons name="settings-outline" size={20} color="#1C1C1E" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
      {/* Main Content: Inventory List with edge swipe detection */}
      <View style={{ flex: 1 }} {...drawerPanResponder.panHandlers}>
        {cardDimensions.isMasonry ? (
          // --- MASONRY FLAT ALL ITEMS VIEW ---
          <View style={{ flex: 1 }}>
            {/* Filters Container */}
            <View
              style={{
                paddingBottom: 10,
                backgroundColor: 'transparent',
                zIndex: 10,
              }}
            >
              {/* Top Tier: Category Filters */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 20,
                  paddingBottom: 12,
                  paddingTop: 4,
                }}
              >
                {["All", ...categories.map((c) => c.title)].map((catName) => (
                  <TouchableOpacity
                    key={catName}
                    onPress={() => setActiveCategoryFilter(catName)}
                    style={{
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      backgroundColor:
                        activeCategoryFilter === catName
                          ? "#2D2D31"
                          : "#FFFFFF",
                      borderRadius: 24,
                      marginRight: 12,
                      // Pill shadow for unselected
                      ...(activeCategoryFilter !== catName && {
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.04,
                        shadowRadius: 6,
                        elevation: 1,
                      }),
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "600",
                        color:
                          activeCategoryFilter === catName ? "#FFF" : "#73737A",
                      }}
                    >
                      {catName === "All" ? "近期物品" : catName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Second Tier: Sub Filters / Sort */}
              {dynamicSubFilters.length > 0 && ( // Show if there are subcategories
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingBottom: 4,
                  }}
                >
                  {dynamicSubFilters.map((filterName) => (
                    <TouchableOpacity
                      key={filterName}
                      onPress={() => setActiveSubFilter(filterName)}
                      style={{
                        marginRight: 24,
                        paddingBottom: 4,
                        borderBottomWidth: 2,
                        borderBottomColor:
                          activeSubFilter === filterName
                            ? "#1C1C1E"
                            : "transparent",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight:
                            activeSubFilter === filterName ? "700" : "500",
                          color:
                            activeSubFilter === filterName ? "#1C1C1E" : "#999",
                        }}
                      >
                        {filterName}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Flat items Grid */}
            <FlatList
              data={getFlatItems}
              keyExtractor={(item) => item.id}
              numColumns={3}
              columnWrapperStyle={{
                justifyContent: "space-between",
                paddingHorizontal: 20,
                marginBottom: 8,
              }}
              contentContainerStyle={{ paddingBottom: 120, paddingTop: 8 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) =>
                renderItemCard(item, item.parentCategoryId)
              }
              ListEmptyComponent={
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                    paddingTop: 60,
                  }}
                >
                  <Text style={{ color: "#999", fontSize: 14 }}>
                    没有符合条件的物品
                  </Text>
                </View>
              }
            />
          </View>
        ) : (
          // --- STANDARD CATEGORIZED VIEW ---
          <FlatList
            ref={categoryListRef}
            data={categories}
            renderItem={renderCategoryBlock}
            keyExtractor={(cat) => cat.id}
            contentContainerStyle={styles.verticalListContainer}
            scrollEventThrottle={16}
            onScrollBeginDrag={() => { isUserDragging.current = true; }}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              const hH = recentHeaderHeight.current;
              if (hH > 0 && isUserDragging.current && !isRecentOpen.current) {
                const threshold = hH * 0.4;
                if (y < threshold && !hasTriggeredHaptic.current) {
                  hasTriggeredHaptic.current = true;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                }
                if (y >= threshold) {
                  hasTriggeredHaptic.current = false;
                }
              }
            }}
            onScrollEndDrag={(e) => {
              isUserDragging.current = false;
              const y = e.nativeEvent.contentOffset.y;
              const hH = recentHeaderHeight.current;
              if (hH > 0 && y >= 0 && y < hH) {
                if (isRecentOpen.current) {
                  // Currently open → close if scrolled up even a bit (30%)
                  if (y > hH * 0.3) {
                    isRecentOpen.current = false;
                    categoryListRef.current?.scrollToOffset({ offset: hH, animated: true });
                  } else {
                    categoryListRef.current?.scrollToOffset({ offset: 0, animated: true });
                  }
                } else {
                  // Currently closed → open only if pulled past 60%
                  if (y < hH * 0.4) {
                    isRecentOpen.current = true;
                    categoryListRef.current?.scrollToOffset({ offset: 0, animated: true });
                  } else {
                    categoryListRef.current?.scrollToOffset({ offset: hH, animated: true });
                  }
                }
              }
            }}
            onMomentumScrollEnd={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              const hH = recentHeaderHeight.current;
              if (hH > 0 && y >= 0 && y < hH) {
                if (isRecentOpen.current) {
                  if (y > hH * 0.3) {
                    isRecentOpen.current = false;
                    categoryListRef.current?.scrollToOffset({ offset: hH, animated: true });
                  } else {
                    categoryListRef.current?.scrollToOffset({ offset: 0, animated: true });
                  }
                } else {
                  if (y < hH * 0.4) {
                    isRecentOpen.current = true;
                    categoryListRef.current?.scrollToOffset({ offset: 0, animated: true });
                  } else {
                    categoryListRef.current?.scrollToOffset({ offset: hH, animated: true });
                  }
                }
              }
            }}
            ListHeaderComponent={recentItems.length > 0 ? () => (
              <View
                onLayout={(e) => {
                  const h = e.nativeEvent.layout.height;
                  recentHeaderHeight.current = h;
                  if (h > 0 && !recentHeaderScrolledRef.current) {
                    recentHeaderScrolledRef.current = true;
                    setTimeout(() => {
                      categoryListRef.current?.scrollToOffset({ offset: h, animated: false });
                    }, 50);
                  }
                }}
                style={{ paddingTop: 8, paddingBottom: 12, marginBottom: 4 }}
              >
                <Text style={{
                  fontSize: 13, fontWeight: '600', color: '#8E8E93',
                  paddingHorizontal: 20, marginBottom: 10, letterSpacing: 0.3,
                }}>最近实体</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
                >
                  {recentItems.map(item => (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => navigation.navigate('AddItem', {
                        item: { ...item, isStack: false },
                        categoryTitle: item.category_title || '',
                        onSave: () => loadData(),
                        onDelete: () => loadData(),
                      })}
                      style={{
                        width: 72, alignItems: 'center',
                      }}
                    >
                      <View style={{
                        width: 60, height: 60, borderRadius: 14,
                        backgroundColor: '#F0F0F5', overflow: 'hidden',
                        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
                        borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.04)',
                      }}>
                        {item.image ? (
                          <Image source={{ uri: item.image }} style={{ width: 60, height: 60 }} />
                        ) : (
                          <View style={{ width: 60, height: 60, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ fontSize: 22 }}>📦</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 11, color: '#1C1C1E', marginTop: 5,
                          textAlign: 'center', fontWeight: '500',
                        }}
                      >{item.title}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            ) : null}
            ListFooterComponent={() => (
              <TouchableOpacity
                style={styles.addCategoryButton}
                onPress={handleAddCategoryPress}
              >
                <Text style={styles.addCategoryText}>+ 增加主栏</Text>
              </TouchableOpacity>
            )}
          />
        )}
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
                backgroundColor: "rgba(0,0,0,0.4)",
                opacity: overlayOpacity,
              },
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
          },
        ]}
      >
        <View style={styles.drawerHeader}>
          <Text style={[styles.drawerTitle, { color: COLORS.primaryText }]}>
            🎁 心愿单
          </Text>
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
              keyExtractor={(item) => item.id}
              style={{ maxHeight: 400, width: "100%" }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.itemSelectRow,
                    selectedItemsForStack.includes(item.id) &&
                    styles.itemSelected,
                  ]}
                  onPress={() => toggleItemSelection(item.id)}
                >
                  <Image
                    source={item.image ? { uri: item.image } : null}
                    style={styles.selectThumb}
                  />
                  <Text style={styles.selectTitle}>{item.title}</Text>
                  {selectedItemsForStack.includes(item.id) && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={COLORS.accent}
                    />
                  )}
                </TouchableOpacity>
              )}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setStackModalVisible(false)}
                style={styles.modalBtnCancel}
              >
                <Text style={styles.modalBtnTextInternal}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateStack}
                style={styles.modalBtnConfirm}
              >
                <Text style={[styles.modalBtnTextInternal, { color: "#FFF" }]}>
                  创建
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={menuState.visible}
        transparent={true}
        animationType="fade"
        onRequestClose={() =>
          setMenuState((prev) => ({ ...prev, visible: false }))
        }
      >
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setMenuState((prev) => ({ ...prev, visible: false }))}
        >
          <View
            style={[
              styles.customMenuContainer,
              { top: menuState.y + 10, right: 40 },
            ]}
          >

            <TouchableOpacity
              style={styles.menuOption}
              onPress={() => handleMenuAction("addSubColumn")}
            >
              <Text style={styles.menuOptionText}>+ 增加子栏</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuOption}
              onPress={() => handleMenuAction("stack")}
            >
              <Text style={styles.menuOptionText}>组合到此栏</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuOption, { borderBottomWidth: 0 }]}
              onPress={() => handleMenuAction("delete")}
            >
              <Text
                style={[styles.menuOptionText, styles.menuOptionDestructive]}
              >
                删除该栏
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <SubCategoryManagerModal
        visible={!!managerCategory}
        category={managerCategory}
        onClose={() => setManagerCategory(null)}
        onAddSubCategory={handleSubCategoryAdd}
        onDeleteSubCategory={handleSubCategoryDelete}
        onReorder={handleSubCategoryReorder}
        onRenameSubCategory={handleSubCategoryRename}
        onDeleteCategory={handleDeleteCategory}
        onStackItems={(catId) => openStackModal(catId)}
      />

      <Modal
        visible={isMoveModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setMoveModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { maxHeight: "80%" }]}>
            <Text style={styles.modalTitle}>
              移动 "{itemToMove?.title}" 到...
            </Text>
            <ScrollView style={{ width: "100%" }}>
              {categories.map((cat) => (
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
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={COLORS.secondaryText}
                    />
                  </TouchableOpacity>
                  {cat.children &&
                    cat.children.map((sub) => (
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
                        <Text style={styles.modalSubCategoryTitle}>
                          {sub.title}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={14}
                          color={COLORS.secondaryText}
                        />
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
            <Animated.View
              style={[
                styles.card,
                {
                  position: "absolute",
                  top: 0,
                  left: 0,
                  opacity: 0.9,
                  shadowOpacity: 0.5,
                  elevation: 10,
                },
              ]}
            >
              <Image
                source={{ uri: draggingItem.image }}
                style={styles.itemImage}
                resizeMode="cover"
              />
            </Animated.View>
          </View>
        )
      }
      {/* Search Overlay */}
      <SearchOverlay
        visible={searchVisible}
        onClose={() => setSearchVisible(false)}
        data={getFlatItems}
        filterFn={(item, query) => {
          const q = query.toLowerCase();
          const matchesQuery = !q || item.title?.toLowerCase().includes(q);
          const matchesFilter = !searchFilter || item.status === searchFilter;
          return matchesQuery && matchesFilter;
        }}
        renderItem={({ item }) => renderItemCard(item, item.parentCategoryId)}
        placeholder="搜索实体..."
        keyExtractor={(item) => item.id}
        numColumns={3}
        columnWrapperStyle={{
          justifyContent: "space-between",
          paddingHorizontal: 8,
        }}
        filters={[
          { label: '🟢 正在使用', value: '正在使用' },
          { label: '🟡 冷落期', value: '冷落期' },
          { label: '⚪ 告别', value: '告别' },
          { label: '🟠 待购买', value: '待购买' },
        ]}
        onFilterChange={setSearchFilter}
      />
    </SafeAreaView >
  );
}
