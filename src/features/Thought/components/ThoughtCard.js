/**
 * ThoughtCard — 想法/日记/想法堆卡片渲染组件
 *
 * 入场动画：想法堆打开时从源堆位置同步滑入，否则 stagger fade-up
 */

import React, { useCallback, useRef, useEffect, useState } from "react";
import { View, Text, Image, Animated, Easing } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getSoulAttribute } from "@shared/theme";
import Bounceable from "@shared/components/ui/Bounceable";
import { formatLocalDate } from "@shared/utils/date";
import styles from "./ThoughtCard.styles";
import ThoughtPileStackCard from "./ThoughtPileStackCard";
import ThoughtPinMarker from "./ThoughtPinMarker";

const DEFAULT_ENTRY_STAGGER_MS = 50;
const DEFAULT_ENTRY_DURATION_MS = 280;
const PILE_ENTRY_DURATION_MS = 280;
const DEFAULT_ENTRY_EASING = Easing.out(Easing.cubic);
const PILE_ENTRY_EASING = Easing.bezier(0.22, 1, 0.36, 1);

function ThoughtCard({
  item,
  COLORS,
  isSelectionMode,
  selectedThoughtIds,
  setSelectedThoughtIds,
  setIsSelectionMode,
  setIsEditing,
  startEditing,
  navigation,
  onOpenPile,
  enterAnimIndex, // number | undefined — 入场交错索引
  openFromPosition,
}) {
  // 想法堆内子卡片入场：有 pilePosition 时从源堆飞到最终卡位。
  const shouldAnimate = enterAnimIndex != null;
  const shouldFlyFromPile = shouldAnimate && !!openFromPosition;
  const enterAnim = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const cardRef = useRef(null);
  const enterStartedRef = useRef(false);
  const [entryDelta, setEntryDelta] = useState(null);

  const startEnterAnimation = useCallback(
    (delay, duration, easing = DEFAULT_ENTRY_EASING) => {
      if (enterStartedRef.current) return undefined;
      enterStartedRef.current = true;
      const timer = setTimeout(() => {
        Animated.timing(enterAnim, {
          toValue: 1,
          duration,
          easing,
          useNativeDriver: true,
        }).start();
      }, delay);
      return () => clearTimeout(timer);
    },
    [enterAnim],
  );

  useEffect(() => {
    if (!shouldAnimate || shouldFlyFromPile) return undefined;
    return startEnterAnimation(
      (enterAnimIndex || 0) * DEFAULT_ENTRY_STAGGER_MS,
      DEFAULT_ENTRY_DURATION_MS,
    );
  }, [enterAnimIndex, shouldAnimate, shouldFlyFromPile, startEnterAnimation]);

  useEffect(() => {
    if (!shouldFlyFromPile || !entryDelta) return undefined;
    return startEnterAnimation(0, PILE_ENTRY_DURATION_MS, PILE_ENTRY_EASING);
  }, [entryDelta, shouldFlyFromPile, startEnterAnimation]);

  const handleEntryLayout = useCallback(() => {
    if (!shouldFlyFromPile || entryDelta) return;

    requestAnimationFrame(() => {
      const node = cardRef.current;
      if (!node?.measureInWindow) {
        setEntryDelta({ x: 0, y: 0 });
        return;
      }

      node.measureInWindow((x, y, width, height) => {
        if (!width || !height) {
          setEntryDelta({ x: 0, y: 0 });
          return;
        }

        const sourceCenterX = openFromPosition.x + openFromPosition.width / 2;
        const sourceCenterY = openFromPosition.y + openFromPosition.height / 2;
        const targetCenterX = x + width / 2;
        const targetCenterY = y + height / 2;

        setEntryDelta({
          x: sourceCenterX - targetCenterX,
          y: sourceCenterY - targetCenterY,
        });
      });
    });
  }, [entryDelta, openFromPosition, shouldFlyFromPile]);

  const animStyle = shouldAnimate
    ? shouldFlyFromPile
      ? {
          opacity: entryDelta
            ? enterAnim.interpolate({
                inputRange: [0, 0.06, 1],
                outputRange: [0, 1, 1],
                extrapolate: "clamp",
              })
            : 0,
          zIndex: 1000 - (enterAnimIndex || 0),
          transform: [
            {
              translateX: enterAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [entryDelta?.x || 0, 0],
              }),
            },
            {
              translateY: enterAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [entryDelta?.y || 0, 0],
              }),
            },
          ],
        }
      : {
        opacity: enterAnim,
        transform: [
          {
            translateY: enterAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [18, 0],
            }),
          },
        ],
      }
    : {};

  const pileCardRef = useRef(null);

  // --- 1. 想法堆渲染 ---
  if (item.type === "pile") {
    const count = item.child_count || 0;
    const isSelected = selectedThoughtIds.has(item.id);

    const handlePilePress = () => {
      if (isSelectionMode) {
        const newSet = new Set(selectedThoughtIds);
        if (newSet.has(item.id)) newSet.delete(item.id);
        else newSet.add(item.id);
        setSelectedThoughtIds(newSet);
        return;
      }
      if (!onOpenPile) {
        navigation.push("ThoughtPile", { pile: item });
        return;
      }

      const node = pileCardRef.current;
      if (!node?.measureInWindow) {
        onOpenPile(item, null);
        return;
      }

      node.measureInWindow((x, y, width, height) => {
        onOpenPile(item, { x, y, width, height });
      });
    };

    const handlePileLongPress = () => {
      if (isSelectionMode) return;
      setIsSelectionMode(true);
      setSelectedThoughtIds(new Set([item.id]));
    };

    return (
      <Animated.View
        ref={cardRef}
        collapsable={false}
        onLayout={handleEntryLayout}
        style={animStyle}
      >
        <ThoughtPileStackCard
          ref={pileCardRef}
          item={item}
          count={count}
          isSelectionMode={isSelectionMode}
          isSelected={isSelected}
          selectionColor={COLORS.accent}
          onPress={handlePilePress}
          onLongPress={handlePileLongPress}
        />
      </Animated.View>
    );
  }

  // --- 2. BOARD 渲染 ---
  if (item.type === "board") {
    const count = item.child_count || 0;

    return (
      <Animated.View
        ref={cardRef}
        collapsable={false}
        onLayout={handleEntryLayout}
        style={animStyle}
      >
        <View style={styles.pileStackWrapper}>
          <View style={[styles.pileStackLayer, styles.pileBoardLayerBack]} />
          <Bounceable
            ref={pileCardRef}
            key={item.id}
            style={styles.pileCardOuter}
            contentStyle={[styles.pileCardContent, { backgroundColor: COLORS.card }]}
            onPress={() => {
              if (isSelectionMode) {
                const newSet = new Set(selectedThoughtIds);
                if (newSet.has(item.id)) newSet.delete(item.id);
                else newSet.add(item.id);
                setSelectedThoughtIds(newSet);
                return;
              }
              navigation.navigate({
                name: "Whiteboard",
                params: {
                  board: item._raw || item,
                  categoryId: item._warehouseCategoryId || null,
                },
                key: `wb_${item.id}`,
              });
            }}
            onLongPress={() => {
              if (isSelectionMode) return;
              setIsSelectionMode(true);
              setSelectedThoughtIds(new Set([item.id]));
            }}
          >
            {isSelectionMode && (
              <View style={styles.selectionOverlay}>
                <Ionicons
                  name={selectedThoughtIds.has(item.id) ? "checkbox" : "square-outline"}
                  size={24}
                  color={selectedThoughtIds.has(item.id) ? COLORS.accent : "#CCC"}
                />
              </View>
            )}
            <View style={styles.cardPad16}>
              <View style={styles.pileTitleWrap}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "600",
                    color: COLORS.primaryText,
                    lineHeight: 22,
                    letterSpacing: 0,
                    flex: 1,
                  }}
                >
                  {item.title}
                </Text>
                {item.is_pinned === 1 && <ThoughtPinMarker style={styles.pinInline} />}
              </View>
              <View style={[styles.pileFooter, { justifyContent: "flex-end" }]}>
                {count > 0 && (
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "500",
                      color: "#8E8E93",
                      letterSpacing: 0.2,
                      fontVariant: ["tabular-nums"],
                    }}
                  >
                    {count} 项
                  </Text>
                )}
              </View>
            </View>
          </Bounceable>
        </View>
      </Animated.View>
    );
  }

  // --- 3. 普通想法/日记渲染 ---
  const bgColor = "#FFFFFF";
  const textPrimaryColor = "#1C1C1E";
  const metaTextColor = COLORS.secondaryText;

  return (
    <Animated.View
      ref={cardRef}
      collapsable={false}
      onLayout={handleEntryLayout}
      style={animStyle}
    >
      <Bounceable
        key={item.id}
        scaleTo={0.96}
        haptic={true}
        contentStyle={[styles.thoughtCard, { backgroundColor: bgColor }]}
        onPress={() => {
          if (isSelectionMode) {
            const newSet = new Set(selectedThoughtIds);
            if (newSet.has(item.id)) newSet.delete(item.id);
            else newSet.add(item.id);
            setSelectedThoughtIds(newSet);
            return;
          }
          startEditing(item);
        }}
        onLongPress={() => {
          if (isSelectionMode) return;
          setIsSelectionMode(true);
          setSelectedThoughtIds(new Set([item.id]));
        }}
      >
        {isSelectionMode && (
          <View style={{ position: "absolute", top: 8, right: 8, zIndex: 10 }}>
            <Ionicons
              name={selectedThoughtIds.has(item.id) ? "checkbox" : "square-outline"}
              size={24}
              color={selectedThoughtIds.has(item.id) ? COLORS.accent : "#CCC"}
            />
          </View>
        )}

        {item.images && Array.isArray(item.images) && item.images.length > 0 && (
          <Image
            source={{ uri: item.images[0] }}
            style={styles.thoughtImage}
            resizeMode="cover"
          />
        )}

        <View style={styles.cardPad16}>
          {item.color &&
            (() => {
              const attr = getSoulAttribute(item.color);
              return (
                <View style={styles.tagChip}>
                  <Text style={styles.tagChipText}>{attr.label}</Text>
                </View>
              );
            })()}

          <View style={styles.titleRow}>
            <Text
              style={[
                styles.thoughtTitle,
                {
                  color: textPrimaryColor,
                  flex: 1,
                },
              ]}
            >
              {item.title || "无题"}
            </Text>
            {item.is_pinned === 1 && <ThoughtPinMarker style={styles.pinInline} />}
          </View>

          {item.content ? (
            <Text style={styles.thoughtContent} numberOfLines={3}>
              {item.content.replace(/<[^>]*>/g, "").replace(/[#*_~`>]/g, "")}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={12} color={metaTextColor} />
            <Text style={[styles.metaText, { color: metaTextColor }]}>
              {item.date || formatLocalDate(new Date(item.created_at))}
            </Text>
          </View>

          {(item.log_count > 0 || item.backlink_count > 0) && (
            <View style={styles.badgeRow}>
              {item.backlink_count > 0 && (
                <View style={styles.backlinkBadge}>
                  <Text style={styles.badgeEmoji}>🔗</Text>
                  <Text style={styles.backlinkText}>被引用 {item.backlink_count} 次</Text>
                </View>
              )}
              {item.log_count > 0 && (
                <View style={styles.iterBadge}>
                  <Text style={styles.badgeEmoji}>📝</Text>
                  <Text style={styles.iterText}>迭代 {item.log_count} 次</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </Bounceable>
    </Animated.View>
  );
}

export default React.memo(ThoughtCard);
