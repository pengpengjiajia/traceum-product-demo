/**
 * CategoryComponents.js — 仓库分类组件集
 *
 * 从 HomeScreen.js 提取的分类相关组件：
 * - CategoryTitleInput: 可编辑分类标题
 * - CategoryBlock: 单栏/多栏分类区块
 * - SubCategoryRow: 子分类行（递归）
 * - MultiColumnCategoryBlock: 多栏分类区块
 */

import React from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import styles, { COLORS } from '../screens/HomeScreen.styles';

// ... CategoryTitleInput ...
const CategoryTitleInput = React.memo(
  ({
    categoryId,
    title,
    onUpdate,
    style,
    placeholder,
    placeholderTextColor,
  }) => {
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
        onChangeText={(text) => {
          textRef.current = text;
        }}
        onBlur={handleEndEditing}
        onEndEditing={handleEndEditing}
        key={title}
        returnKeyType="done"
        placeholder={placeholder}
        placeholderTextColor={placeholderTextColor || "#999"}
      />
    );
  },
);

// Single & Multi Unified Category Block
const CategoryBlock = React.memo(
  ({
    category,
    onUpdateTitle,
    onInteract,
    onEditDetails,
    renderItemCard,
    renderAddCard,
    isCollapsed,
    onToggleCollapse,
    onUpdateSubCategoryTitle,
    checkCollapsed,
    setRef,
    colors,
    cardDimensions,
    index,
  }) => {
    // Calculate total items including children
    let totalItems = 0;
    if (category.items) totalItems += category.items.length;
    if (category.children) {
      category.children.forEach((sub) => {
        if (sub.items) totalItems += sub.items.length;
      });
    }

    return (
      <View
        style={[
          styles.categoryContainer,
          // Removed background color to match design (transparent/global bg)
          { marginTop: index === 0 ? 0 : 4, marginBottom: 0 }, // Reduced gap between categories
        ]}
        ref={(ref) => setRef && setRef(category.id, ref)}
      >
        <View style={[styles.headerRow, { paddingBottom: 2 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
            <TouchableOpacity
              onPress={() => onToggleCollapse(category.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {/* Dot indicator matching design */}
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#C5A880", // Elegant earthy tone
                  marginRight: 8,
                  marginLeft: 4,
                  opacity: isCollapsed ? 0.5 : 1,
                }}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onEditDetails && onEditDetails(category.id)}
              activeOpacity={0.6}
              style={{ flex: 1 }}
            >
              <Text
                style={{
                  fontSize: 22,
                  fontFamily: "NotoSerifSC_700Bold",
                  color: "#2A303C",
                  letterSpacing: 0.5,
                }}
                numberOfLines={1}
              >
                {category.title}
              </Text>
            </TouchableOpacity>
            <Text
              style={{
                fontSize: 12,
                color: "#B0B4C0",
                marginLeft: 10,
                marginTop: 4,
              }}
            >
              {String(totalItems).padStart(2, "0")}
            </Text>
          </View>

          <TouchableOpacity
            onPress={(e) =>
              onInteract("open", category.id, { y: e.nativeEvent.pageY })
            }
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color="#C7C7CC" />
          </TouchableOpacity>
        </View>

        {!isCollapsed && (
          <>
            {/* 1. Direct Items Layer: ONLY if no children (Leaf Node) */}
            {(!category.children || category.children.length === 0) &&
              (category.items && category.items.length > 0 ? (
                <FlatList
                  data={category.items}
                  renderItem={({ item }) => renderItemCard(item, category.id)}
                  keyExtractor={(item) => item.id}
                  horizontal={true}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalListContainer}
                  ItemSeparatorComponent={() => (
                    <View style={{ width: cardDimensions.gap }} />
                  )}
                  ListFooterComponent={() => (
                    <View
                      style={{ marginLeft: category.items.length > 0 ? 20 : 0 }}
                    >
                      {renderAddCard(category.id)}
                    </View>
                  )}
                />
              ) : (
                <View style={styles.horizontalListContainer}>
                  {renderAddCard(category.id)}
                </View>
              ))}

            {/* 2. Sub-Columns Layer (Recursive) */}
            {category.children &&
              category.children.map((subCat, idx) => (
                <SubCategoryRow
                  key={subCat.id}
                  subCategory={subCat}
                  onUpdateTitle={(id, title) =>
                    onUpdateSubCategoryTitle(id, title, null)
                  }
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
  },
);

const SubCategoryRow = React.memo(
  ({
    subCategory,
    onUpdateTitle,
    renderItemCard,
    renderAddCard,
    isCollapsed,
    onToggleCollapse,
    onInteract,
    setRef,
    depth = 1,
    onUpdateSubCategoryTitle,
    checkCollapsed,
    cardDimensions,
    isLast,
  }) => {
    // Limit recursion depth to 5
    if (depth > 5) return null;

    // Dynamic Styles based on depth
    const indentWithBorder = {
      marginLeft: 16,
      borderLeftWidth: 1,
      borderLeftColor: "#E2E4EB", // Very light crisp line
      paddingLeft: 12,
      marginTop: 0,
      marginBottom: 0,
    };

    return (
      <View
        style={[
          styles.subCategoryContainer,
          // 优化子分类缩进和间距
          depth >= 1 && !isCollapsed
            ? indentWithBorder
            : { marginTop: 0, marginBottom: 0 },
          // 折叠时样式
          depth >= 1 &&
          isCollapsed && {
            marginLeft: 16,
            paddingLeft: 12,
            borderLeftWidth: 1,
            borderLeftColor: "#E2E4EB",
          },
          isLast && { marginBottom: 0 },
        ]}
        ref={(ref) => setRef && setRef(subCategory.id, ref)}
      >
        <View style={[styles.subHeaderRow, { opacity: 1, paddingBottom: 2 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
            {/* Tiny connector dot like in mockup */}
            <TouchableOpacity
              onPress={() => onToggleCollapse(subCategory.id)}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              style={{
                position: "absolute",
                left: -22.5, // Center on the border line (Offset: Padding 12 + Border 1 = 13 total. Dot center is at -12.5)
                top: "50%",
                marginTop: -10, // Adjust for hit area
                width: 20,
                height: 20, // Increased touch target
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "#A3ADC0",
                  opacity: isCollapsed ? 0.4 : 1, // Change opacity to give feedback
                }}
              />
            </TouchableOpacity>

            <CategoryTitleInput
              categoryId={subCategory.id}
              title={subCategory.title}
              onUpdate={onUpdateSubCategoryTitle}
              style={{
                fontSize: 14,
                fontFamily: "NotoSerifSC_700Bold",
                color: "#6E7891", // 柔和蓝灰色
                letterSpacing: 0.5,
                paddingVertical: 0,
                minHeight: 24, // 适配更大字号
              }}
              placeholder="分类标题"
            />
          </View>
        </View>

        {!isCollapsed && (
          <>
            {/* 1. Direct Items: ONLY if no children */}
            {!subCategory.children || subCategory.children.length === 0 ? (
              <FlatList
                data={subCategory.items}
                renderItem={({ item }) =>
                  renderItemCard(item, subCategory.id)
                }
                keyExtractor={(item) => item.id}
                horizontal={true}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalListContainer}
                ItemSeparatorComponent={() => (
                  <View style={{ width: cardDimensions.gap }} />
                )}
                ListFooterComponent={() => (
                  <View
                    style={{
                      marginLeft: subCategory.items.length > 0 ? 20 : 0,
                    }}
                  >
                    {renderAddCard(subCategory.id)}
                  </View>
                )}
              />
            ) : null}

            {/* 2. Recursive Children (Sub-Sub-Categories) */}
            {subCategory.children &&
              subCategory.children.map((child) => (
                <SubCategoryRow
                  key={child.id}
                  subCategory={child}
                  onUpdateTitle={(id, title) =>
                    onUpdateSubCategoryTitle(id, title, null)
                  }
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
  },
);

// Multi-Column Block (Main Header Also Foldable)
const MultiColumnCategoryBlock = React.memo(
  ({
    category,
    onUpdateTitle,
    onInteract,
    renderItemCard,
    renderAddCard,
    onUpdateSubCategoryTitle,
    isCollapsed,
    onToggleCollapse,
    checkCollapsed,
    cardDimensions,
  }) => {
    return (
      <View style={styles.categoryContainer}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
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
            onPress={(e) =>
              onInteract("open", category.id, { y: e.nativeEvent.pageY })
            }
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={24}
              color={COLORS.secondaryText}
            />
          </TouchableOpacity>
        </View>

        {/* If Main is Open, Show Children */}
        {!isCollapsed && (
          <>
            {category.children &&
              category.children.map((subCat) => (
                <SubCategoryRow
                  key={subCat.id}
                  subCategory={subCat}
                  onUpdateTitle={(id, title) =>
                    onUpdateSubCategoryTitle(id, title, null)
                  }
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
  },
);

export { CategoryTitleInput, CategoryBlock, SubCategoryRow, MultiColumnCategoryBlock };
