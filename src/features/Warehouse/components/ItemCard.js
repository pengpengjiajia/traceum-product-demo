import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import Bounceable from "@shared/components/ui/Bounceable";
import { GLASS, HOME_TEXT, READING, SHADOW } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";

/**
 * ItemCard
 * 极简高端的实体/物品卡片
 * - 物理弹簧按压感
 * - 深邃悬浮阴影
 * - 极细内边框
 * - 编辑模式：选中/取消选中（✓ 勾选标记）
 *
 * 性能注意：selectedIdsRef 使用 ref 传递而非 value，
 * 避免每次选中/取消时重建整个 FlatList 的 renderItem 闭包。
 */

const getCardPalette = (isDarkBg) => ({
  shadow: "#000000",
  surface: isDarkBg ? "rgba(255,255,255,0.06)" : "#FFFFFF",
  rim: isDarkBg ? GLASS.borderColorDark : GLASS.borderColor,
  rimBottom: isDarkBg ? GLASS.borderBottomColorDark : GLASS.borderBottomColor,
  gridDivider: "rgba(255,255,255,0.5)",
  gradient: isDarkBg ? ["#1C1C1E", "#3A3A3C"] : ["#FDFBFB", "#EBEDEE"],
  placeholderIcon: isDarkBg ? "#8E8E93" : "#C4C8CC",
  imageFallback: isDarkBg ? "#1C1C1E" : "#F4F5F9",
  overlayBackground: isDarkBg ? "rgba(0,0,0,0.55)" : "rgba(28,28,30,0.45)",
  overlayBorder: "rgba(255,255,255,0.2)",
  overlayText: "#FFF",
  selectionActive: isDarkBg ? "#E5E5EA" : "#1C1C1E",
  selectionInactiveBg: isDarkBg ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.15)",
  selectionInactiveBorder: "rgba(255,255,255,0.8)",
  title: isDarkBg ? "#F4F5F9" : READING.body.color,
  subtitle: HOME_TEXT.micro.color,
  titleShadow: isDarkBg ? "rgba(0,0,0,0.8)" : "transparent",
  subtitleShadow: isDarkBg ? "rgba(0,0,0,0.6)" : "transparent",
  pin: "#3C3C43",
  pinGlow: "transparent",
});

function EntityCoverPlaceholder({
  colors,
  iconSize = 32,
  iconColor,
  showIcon = true,
}) {
  return (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.centerFill}
    >
      {showIcon ? (
        <Ionicons name="cube-outline" size={iconSize} color={iconColor} />
      ) : null}
    </LinearGradient>
  );
}

function EntityCoverImage({
  source,
  fallbackColors,
  fallbackColor,
  iconSize = 32,
  iconColor,
  showIcon = true,
}) {
  const [hasFailed, setHasFailed] = React.useState(false);
  const [retryCount, setRetryCount] = React.useState(0);

  React.useEffect(() => {
    setHasFailed(false);
    setRetryCount(0);
  }, [source]);

  React.useEffect(() => {
    if (!source || !hasFailed || retryCount >= 3) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setRetryCount((count) => count + 1);
      setHasFailed(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [hasFailed, retryCount, source]);

  if (!source || (hasFailed && retryCount >= 3)) {
    return (
      <EntityCoverPlaceholder
        colors={fallbackColors}
        iconSize={iconSize}
        iconColor={iconColor}
        showIcon={showIcon}
      />
    );
  }

  return (
    <Image
      key={`${source}:${retryCount}`}
      source={source}
      style={[styles.fullSize, { backgroundColor: fallbackColor }]}
      contentFit="cover"
      onError={() => setHasFailed(true)}
    />
  );
}

export const renderItemCardFactory = ({
  navigation,
  handleSaveItem,
  handleDeleteItem,
  handleSaveStack,
  cardDimensions,
  isEditing,
  selectedIdsRef,
  onToggleSelectRef,
  isDarkBg,
  onCardLongPress,
  onNavigateStart,
  t,
}) =>
  function renderItemCard(item, categoryId, options = {}) {
    const palette = getCardPalette(isDarkBg);
    const isFarewell = item.status === "告别";
    const isNeglected = item.status === "冷落期";
    const isSelected = isEditing && selectedIdsRef?.current?.has(item.id);
    const navigateStart = options.onNavigateStart || onNavigateStart;
    const cardRadius = cardDimensions.imageRadius || 18;
    const selectionFill = isSelected ? palette.selectionActive : palette.selectionInactiveBg;
    const selectionBorder = isSelected
      ? palette.selectionActive
      : palette.selectionInactiveBorder;

    return (
      <Bounceable
        key={item.id}
        scaleTo={0.93}
        haptic={true}
        style={[
          styles.cardPressable,
          {
            width: cardDimensions.cardWidth,
            opacity: isFarewell ? 0.5 : isNeglected ? 0.8 : 1,
          },
        ]}
        onLongPress={
          onCardLongPress
            ? (event) => {
                const { pageX, pageY } = event.nativeEvent;
                onCardLongPress(item, pageX, pageY);
              }
            : undefined
        }
        delayLongPress={300}
        onPress={() => {
          if (isEditing) {
            onToggleSelectRef?.current?.(item.id);
            return;
          }

          navigateStart?.(item);

          if (item.isStack) {
            navigation.navigate("AddItem", {
              item,
              categoryTitle: t?.("warehouse.detail.entityGroup", "实体组合") || "实体组合",
              onSave: (updatedStack) =>
                handleSaveStack(
                  categoryId,
                  updatedStack,
                  updatedStack._deletedChildIds || [],
                ),
              onDelete: () => handleDeleteItem(categoryId, item.id),
            });
            return;
          }

          navigation.navigate("AddItem", {
            item,
            categoryTitle: t?.("warehouse.detail.entityDetail", "实体详情") || "实体详情",
            onSave: (newItem) => handleSaveItem(categoryId, newItem),
            onDelete: () => handleDeleteItem(categoryId, item.id),
          });
        }}
      >
        <View
          style={[
            styles.imageShell,
            {
              width: cardDimensions.cardWidth,
              height: cardDimensions.cardWidth,
              borderRadius: cardRadius,
              shadowColor: palette.shadow,
            },
          ]}
        >
          <View
            style={[
              styles.imageSurface,
              {
                borderRadius: cardRadius,
                backgroundColor: palette.surface,
                borderColor: palette.rim,
                borderBottomColor: palette.rimBottom,
              },
            ]}
          >
            {item.isStack && item.children && item.children.length > 0 ? (
              <View style={styles.stackGrid}>
                {[0, 1, 2, 3].map((idx) => {
                  const child = item.children[idx];
                  const isLeft = idx % 2 === 0;
                  const isTop = idx < 2;

                  return (
                    <View
                      key={child?.id || `empty_${idx}`}
                      style={[
                        styles.stackCell,
                        {
                          borderRightWidth: isLeft ? StyleSheet.hairlineWidth : 0,
                          borderBottomWidth: isTop ? StyleSheet.hairlineWidth : 0,
                          borderColor: palette.gridDivider,
                        },
                      ]}
                    >
                      {child?.image ? (
                        <EntityCoverImage
                          source={child.image}
                          fallbackColors={palette.gradient}
                          fallbackColor={palette.imageFallback}
                          iconSize={16}
                          iconColor={palette.placeholderIcon}
                          showIcon={Boolean(child)}
                        />
                      ) : (
                        <EntityCoverPlaceholder
                          colors={palette.gradient}
                          iconSize={16}
                          iconColor={palette.placeholderIcon}
                          showIcon={Boolean(child)}
                        />
                      )}
                    </View>
                  );
                })}

                {item.children.length > 4 && (
                  <View
                    style={[
                      styles.stackCountBadge,
                      { backgroundColor: palette.overlayBackground },
                    ]}
                  >
                    <Text style={styles.stackCountText}>+{item.children.length - 4}</Text>
                  </View>
                )}
              </View>
            ) : item.image ? (
              <EntityCoverImage
                source={item.image}
                fallbackColors={palette.gradient}
                fallbackColor={palette.imageFallback}
                iconColor={palette.placeholderIcon}
              />
            ) : (
              <EntityCoverPlaceholder
                colors={palette.gradient}
                iconColor={palette.placeholderIcon}
              />
            )}
          </View>

          {!isEditing && item.linkCount > 0 && (
            <View
              style={[
                styles.linkBadge,
                {
                  backgroundColor: palette.overlayBackground,
                  borderColor: palette.overlayBorder,
                },
              ]}
            >
              <Text style={styles.linkBadgeText}>{item.linkCount}</Text>
            </View>
          )}

          {isEditing && (
            <View
              style={[
                styles.selectionBadge,
                {
                  backgroundColor: selectionFill,
                  borderColor: selectionBorder,
                },
              ]}
            >
              {isSelected && <Ionicons name="checkmark" size={16} color={palette.overlayText} />}
            </View>
          )}
        </View>

        <View style={[styles.textBlock, { width: cardDimensions.cardWidth }]}>
          <View style={styles.titleRow}>
            <Text
              numberOfLines={1}
              style={[
                styles.titleText,
                {
                  color: palette.title,
                  textShadowColor: palette.titleShadow,
                  fontSize: HOME_TEXT.caption.fontSize,
                  lineHeight: HOME_TEXT.caption.lineHeight,
                  fontWeight: READING.body.fontWeight,
                  letterSpacing: READING.body.letterSpacing,
                },
              ]}
            >
              {item.title}
            </Text>

            {item.isPinned && (
              <Ionicons
                name="pin"
                size={14}
                color={palette.pin}
                style={[styles.pinIcon, { textShadowColor: palette.pinGlow }]}
              />
            )}
          </View>

          {!!item.subtitle && (
            <Text
              numberOfLines={1}
              style={[
                styles.subtitleText,
                {
                  color: palette.subtitle,
                  textShadowColor: palette.subtitleShadow,
                  fontSize: HOME_TEXT.micro.fontSize,
                  lineHeight: HOME_TEXT.micro.lineHeight,
                  fontWeight: HOME_TEXT.micro.fontWeight,
                  letterSpacing: HOME_TEXT.micro.letterSpacing,
                },
              ]}
            >
              {item.subtitle}
            </Text>
          )}
        </View>
      </Bounceable>
    );
  };

const styles = StyleSheet.create({
  cardPressable: {
    height: "auto",
    backgroundColor: "transparent",
    justifyContent: "flex-start",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: 0,
  },
  imageShell: {
    borderCurve: "continuous",
    shadowOffset: SHADOW.light.shadowOffset,
    shadowOpacity: SHADOW.light.shadowOpacity,
    shadowRadius: SHADOW.light.shadowRadius,
    elevation: 2,
  },
  imageSurface: {
    ...StyleSheet.absoluteFillObject,
    borderCurve: "continuous",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  stackGrid: {
    width: "100%",
    height: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
  },
  stackCell: {
    width: "50%",
    height: "50%",
  },
  fullSize: {
    width: "100%",
    height: "100%",
  },
  centerFill: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  stackCountBadge: {
    position: "absolute",
    bottom: 4,
    right: 4,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  stackCountText: {
    fontSize: 9,
    color: "#FFF",
    fontWeight: "600",
  },
  linkBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  linkBadgeText: {
    fontSize: 11,
    color: "#FFF",
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  selectionBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  textBlock: {
    marginTop: HOME_LAYOUT.warehouseGrid.imageTextGap,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
  },
  titleText: {
    letterSpacing: 0,
    textAlign: "center",
    marginBottom: 2,
    textShadowOffset: { width: 0, height: 1 },
    flexShrink: 1,
  },
  pinIcon: {
    padding: 4,
    marginLeft: 0,
    marginTop: -2,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 0,
  },
  subtitleText: {
    textAlign: "center",
    textShadowOffset: { width: 0, height: 1 },
  },
});
