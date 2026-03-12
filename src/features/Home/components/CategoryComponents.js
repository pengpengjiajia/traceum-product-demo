/**
 * CategoryComponents.js — 仓库分类组件集
 *
 * 组件：
 * - CategoryTitleInput: 可编辑分类标题
 * - CategoryBlock: 单栏/多栏分类区块（含树状层级线）
 * - SubCategoryRow: 子分类行（递归，最深 5 层）
 * - MultiColumnCategoryBlock: 多栏分类区块
 *
 * ┌─────────────────────────── 树状层级线坐标系 ───────────────────────────┐
 * │                                                                       │
 * │  categoryContainer (paddingHorizontal: 0)                             │
 * │  ├── 绝对竖线: left=16, top=20, bottom=0  ← 🔒 DO NOT MODIFY        │
 * │  ├── headerRow (paddingHorizontal: 20)                                │
 * │  │   └── 金色圆点: marginLeft=-7 → 圆心 X ≈ 16.5  ← 🔒              │
 * │  └── 子分类 wrapper: marginLeft=28  ← 🔒                             │
 * │      └── SubCategoryRow (depth=1, 无自身 borderLeft)                  │
 * │          └── 灰色圆点: position=absolute, left=-22.5                  │
 * │              → 圆心 X = 28 - 22.5 + 10(半触摸区) = 15.5 ≈ 竖线位置   │
 * │                                                                       │
 * │  ⚠️  修改以上任何一个值都会破坏树状对齐，                              │
 * │      必须同时计算并调整所有相关值。                                     │
 * └───────────────────────────────────────────────────────────────────────┘
 */

import React from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Bounceable from '@shared/components/ui/Bounceable';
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
    onFocus,
    onLongPressTitle,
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
          { marginTop: index === 0 ? 0 : 24, marginBottom: 0 }, // 🔒 DRAMATIC MARGIN (reduced from 40 to 24)
        ]}
        ref={(ref) => setRef && setRef(category.id, ref)}
      >
        {/* 树状竖线：绝对定位，从金色圆点延伸到子分类底部 */}
        {!isCollapsed && category.children && category.children.length > 0 && (
          <View
            style={{
              position: "absolute",
              left: 16.5, // 🔒 中心对齐
              top: 32,  // 🔒 延伸起点
              bottom: 0,
              width: require('react-native').StyleSheet.hairlineWidth, // 极致细线
              backgroundColor: "#E5E5EA", // 更加冰冷克制的淡灰线
            }}
          />
        )}

        {/* 🔒 HUGE BOTTOM PADDING REDUCED */}
        <View style={[styles.headerRow, { paddingBottom: 4 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1, position: "relative" }}>
            {/* 圆点：marginLeft:-7 让圆心与子分类竖线上的圆点对齐 */}
            <TouchableOpacity
              onPress={() => onToggleCollapse(category.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={{ marginLeft: -7, marginRight: 8, zIndex: 2 }} // 🔒
            >
              <View
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 4.5,
                  borderWidth: 1.5,
                  borderColor: "#BCA384", // 高级复古金边界
                  backgroundColor: "#F7F5F2", // 穿透背景色或者白色
                  opacity: isCollapsed ? 0.4 : 1,
                }}
              />
            </TouchableOpacity>
            <Bounceable
              onPress={() => onFocus && onFocus(category.id)}
              onLongPress={() => onLongPressTitle && onLongPressTitle(category.id)}
              scaleTo={0.93}
              haptic
              style={{ flex: 1 }}
            >
              <Text
                style={{
                  fontSize: 24, // 更大的画集感标题
                  fontFamily: "NotoSerifSC_700Bold",
                  color: "#111111", // 极致黑对比
                  letterSpacing: 1.5,
                }}
                numberOfLines={1}
              >
                {category.title}
              </Text>
            </Bounceable>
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
                  initialNumToRender={5}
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

            {/* 2. Sub-Columns Layer — 🔒 marginLeft:28 = left(16) + 竖线(1) + 间距(11) */}
            {category.children && category.children.length > 0 && (
              <View style={{ marginLeft: 28, paddingLeft: 1 }}>
                {category.children.map((subCat, idx) => (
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
              </View>
            )}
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

    // Dynamic Styles based on depth (depth=1 的线由外层容器负责)
    const indentWithBorder = {
      marginLeft: 16,
      borderLeftWidth: 1,
      borderLeftColor: "#E2E4EB",
      paddingLeft: 12,
      marginTop: 0,
      marginBottom: 0,
    };

    return (
      <View
        style={[
          styles.subCategoryContainer,
          // depth>=2 时才自带竖线缩进，depth=1 由外层包裹
          depth >= 2 && !isCollapsed && indentWithBorder,
          depth >= 2 && isCollapsed && {
            marginLeft: 16,
            paddingLeft: 12,
            borderLeftWidth: 1,
            borderLeftColor: "#E2E4EB",
          },
          { marginTop: 0, marginBottom: 0 },
          isLast && { marginBottom: 0 },
        ]}
        ref={(ref) => setRef && setRef(subCategory.id, ref)}
      >
        <View style={[styles.subHeaderRow, { opacity: 1, paddingBottom: 0 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
            {/* Tiny connector dot like in mockup */}
            <TouchableOpacity
              onPress={() => onToggleCollapse(subCategory.id)}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
              style={{
                position: "absolute",
                left: -22.5, // 居中在竖线上
                top: "50%",
                marginTop: -10,
                width: 20,
                height: 20,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 3.5,
                  borderWidth: 1,
                  borderColor: "#9AA5B4", // 银灰色边缘
                  backgroundColor: "#F7F5F2", // 镂空
                  opacity: isCollapsed ? 0.4 : 1,
                }}
              />
            </TouchableOpacity>

            <CategoryTitleInput
              categoryId={subCategory.id}
              title={subCategory.title}
              onUpdate={onUpdateSubCategoryTitle}
              style={{
                fontSize: 15, // 稍微加大
                fontFamily: "NotoSerifSC_700Bold",
                color: "#5B6476", // 深邃内敛沉色
                letterSpacing: 1, // 增加字间距增强呼吸感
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
                initialNumToRender={5}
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
