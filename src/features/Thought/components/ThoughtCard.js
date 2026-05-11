/**
 * ThoughtCard — 想法/日记/想法堆卡片渲染组件
 *
 * 想法堆动画：打开时从源堆位置同步滑入，返回时按同一路径收回。
 */

import React, { useCallback, useRef, useEffect, useState } from "react";
import { View, Text, Animated, Easing } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { getThoughtTagAttribute } from "@shared/theme/constants";
import Bounceable from "@shared/components/ui/Bounceable";
import {
  formatItemCount,
  formatIterationCount,
  formatReferenceCount,
} from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { openWhiteboard } from "@shared/navigation/openWhiteboard";
import { formatLocalDate } from "@shared/utils/date";
import styles from "./ThoughtCard.styles";
import ThoughtPileStackCard from "./ThoughtPileStackCard";
import ThoughtPinMarker from "./ThoughtPinMarker";

const DEFAULT_ENTRY_STAGGER_MS = 50;
const DEFAULT_ENTRY_DURATION_MS = 280;
const PILE_TRANSITION_DURATION_MS = 280;
const ENTRY_MEASURE_RETRY_LIMIT = 6;
const PILE_OPEN_MEASURE_RETRY_LIMIT = 8;
const DEFAULT_ENTRY_EASING = Easing.out(Easing.cubic);
const PILE_ENTRY_EASING = Easing.bezier(0.22, 1, 0.36, 1);

const isValidPilePosition = (position) =>
  Boolean(position) &&
  Number.isFinite(position.x) &&
  Number.isFinite(position.y) &&
  Number.isFinite(position.width) &&
  Number.isFinite(position.height) &&
  position.width > 0 &&
  position.height > 0;

const getConcreteThoughtTag = (item) => {
  const attr = getThoughtTagAttribute(item?.tag_label ?? item?.tagLabel, item?.color);
  const label = typeof attr?.label === "string" ? attr.label.trim() : "";
  if (!label || label === "标签") return null;
  return { ...attr, label };
};

const hasSelectedId = (selectedIds, id) =>
  selectedIds.has(id) || selectedIds.has(String(id));

const toggleSelectedId = (selectedIds, id) => {
  const next = new Set(selectedIds);
  if (next.has(id)) {
    next.delete(id);
  } else if (next.has(String(id))) {
    next.delete(String(id));
  } else {
    next.add(id);
  }
  return next;
};

const getItemSelectionKind = (item) => (item?.type === "pile" ? "pile" : "content");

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
  onOpenPileAsMoveTarget,
  onNavigateStart,
  isMoveMode,
  selectionSourceKind,
  canMoveSelectionIntoPile,
  enterAnimIndex, // number | undefined — 入场交错索引
  openFromPosition,
  pileTransitionDirection = "enter",
}) {
  const { t } = useLanguage();
  // 想法堆内子卡片动画：同一组 delta 负责滑入和反向收回。
  const shouldAnimate = enterAnimIndex != null;
  const shouldFlyFromPile = shouldAnimate && isValidPilePosition(openFromPosition);
  const isPileExit = pileTransitionDirection === "exit";
  const transitionStartValue = shouldAnimate ? (isPileExit ? 1 : 0) : 1;
  const entryKey = shouldAnimate
    ? shouldFlyFromPile
      ? [
          "pile",
          pileTransitionDirection,
          item?.id,
          enterAnimIndex ?? 0,
          openFromPosition.x,
          openFromPosition.y,
          openFromPosition.width,
          openFromPosition.height,
        ].join(":")
      : ["fade", item?.id, enterAnimIndex ?? 0].join(":")
    : "idle";
  const enterAnim = useRef(new Animated.Value(transitionStartValue)).current;
  const cardRef = useRef(null);
  const enterStartedRef = useRef(false);
  const lastEntryKeyRef = useRef(entryKey);
  const [entryDelta, setEntryDelta] = useState(null);

  const startTransitionAnimation = useCallback(
    (delay, duration, easing = DEFAULT_ENTRY_EASING, toValue = 1) => {
      if (enterStartedRef.current) return undefined;
      enterStartedRef.current = true;
      const timer = setTimeout(() => {
        Animated.timing(enterAnim, {
          toValue,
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
    if (lastEntryKeyRef.current === entryKey) return;
    lastEntryKeyRef.current = entryKey;
    enterStartedRef.current = false;
    setEntryDelta(null);
    enterAnim.setValue(transitionStartValue);
  }, [enterAnim, entryKey, transitionStartValue]);

  useEffect(() => {
    if (!shouldAnimate || shouldFlyFromPile) return undefined;
    return startTransitionAnimation(
      (enterAnimIndex || 0) * DEFAULT_ENTRY_STAGGER_MS,
      DEFAULT_ENTRY_DURATION_MS,
    );
  }, [enterAnimIndex, shouldAnimate, shouldFlyFromPile, startTransitionAnimation]);

  useEffect(() => {
    if (!shouldFlyFromPile || !entryDelta) return undefined;
    return startTransitionAnimation(
      0,
      PILE_TRANSITION_DURATION_MS,
      PILE_ENTRY_EASING,
      isPileExit ? 0 : 1,
    );
  }, [entryDelta, isPileExit, shouldFlyFromPile, startTransitionAnimation]);

  const measureEntryTarget = useCallback(() => {
    if (!shouldFlyFromPile) return;

    const run = (attempt) => {
      requestAnimationFrame(() => {
        const node = cardRef.current;
        if (!node?.measureInWindow) {
          if (attempt < ENTRY_MEASURE_RETRY_LIMIT) {
            run(attempt + 1);
            return;
          }
          setEntryDelta({ x: 0, y: 0 });
          return;
        }

        node.measureInWindow((x, y, width, height) => {
          if (!width || !height) {
            if (attempt < ENTRY_MEASURE_RETRY_LIMIT) {
              run(attempt + 1);
              return;
            }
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
    };

    run(0);
  }, [openFromPosition, shouldFlyFromPile]);

  const handleEntryLayout = useCallback(() => {
    if (!shouldFlyFromPile || entryDelta) return;
    measureEntryTarget();
  }, [entryDelta, measureEntryTarget, shouldFlyFromPile]);

  // useEffect + onLayout 双触发：展开时 onLayout 先成功，收起时 useEffect 先成功
  // 两者共用 entryDelta 守卫，先到先得，不会重复工作
  useEffect(() => {
    if (!shouldFlyFromPile || entryDelta) return;
    measureEntryTarget();
  }, [entryDelta, measureEntryTarget, shouldFlyFromPile]);

  const animStyle = shouldAnimate
    ? shouldFlyFromPile
      ? {
          opacity: entryDelta
            ? enterAnim.interpolate({
                inputRange: [0, 0.06, 1],
                outputRange: [0, 1, 1],
                extrapolate: "clamp",
              })
            : isPileExit
              ? 1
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
  const openPileFromMeasuredCard = useCallback(
    (pile) => {
      const run = (attempt) => {
        const node = pileCardRef.current;
        if (!node?.measureInWindow) {
          if (attempt < PILE_OPEN_MEASURE_RETRY_LIMIT) {
            requestAnimationFrame(() => run(attempt + 1));
            return;
          }
          onNavigateStart?.(pile);
          onOpenPile?.(pile, null);
          return;
        }

        node.measureInWindow((x, y, width, height) => {
          if (!width || !height) {
            if (attempt < PILE_OPEN_MEASURE_RETRY_LIMIT) {
              requestAnimationFrame(() => run(attempt + 1));
              return;
            }
            onNavigateStart?.(pile);
            onOpenPile?.(pile, null);
            return;
          }

          onNavigateStart?.(pile);
          onOpenPile?.(pile, { x, y, width, height });
        });
      };

      run(0);
    },
    [onNavigateStart, onOpenPile],
  );

  // --- 1. 想法堆渲染 ---
  if (item.type === "pile") {
    const count = item.child_count || 0;
    const isSelected = hasSelectedId(selectedThoughtIds, item.id);
    const itemSelectionKind = getItemSelectionKind(item);
    const canSelectThisItem =
      !selectionSourceKind || selectionSourceKind === itemSelectionKind || isSelected;

    const handlePilePress = () => {
      if (isMoveMode && canMoveSelectionIntoPile && !isSelected) {
        onNavigateStart?.(item);
        onOpenPileAsMoveTarget?.(item);
        return;
      }

      if (isSelectionMode && !canSelectThisItem) {
        return;
      }

      if (isSelectionMode) {
        setSelectedThoughtIds(toggleSelectedId(selectedThoughtIds, item.id));
        return;
      }
      if (!onOpenPile) {
        onNavigateStart?.(item);
        navigation.push("ThoughtPile", { pile: item });
        return;
      }

      openPileFromMeasuredCard(item);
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
          isSelectionMode={isSelectionMode && (canSelectThisItem || isSelected)}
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
    const isSelected = hasSelectedId(selectedThoughtIds, item.id);
    const itemSelectionKind = getItemSelectionKind(item);
    const canSelectThisItem =
      !selectionSourceKind || selectionSourceKind === itemSelectionKind || isSelected;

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
              if (isSelectionMode && !canSelectThisItem) {
                return;
              }

              if (isSelectionMode) {
                setSelectedThoughtIds(toggleSelectedId(selectedThoughtIds, item.id));
                return;
              }
              onNavigateStart?.(item);
              openWhiteboard(navigation, {
                board: item._raw || item,
                categoryId: item._warehouseCategoryId || null,
              });
            }}
            onLongPress={() => {
              if (isSelectionMode) return;
              setIsSelectionMode(true);
              setSelectedThoughtIds(new Set([item.id]));
            }}
          >
            {isSelectionMode && (canSelectThisItem || isSelected) && (
              <View style={styles.selectionOverlay}>
                <Ionicons
                  name={hasSelectedId(selectedThoughtIds, item.id) ? "checkbox" : "square-outline"}
                  size={24}
                  color={hasSelectedId(selectedThoughtIds, item.id) ? COLORS.accent : "#CCC"}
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
                    {formatItemCount(t, count)}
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
  const thoughtTag = getConcreteThoughtTag(item);
  const isSelected = hasSelectedId(selectedThoughtIds, item.id);
  const itemSelectionKind = getItemSelectionKind(item);
  const canSelectThisItem =
    !selectionSourceKind || selectionSourceKind === itemSelectionKind || isSelected;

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
          if (isSelectionMode && !canSelectThisItem) {
            return;
          }

          if (isSelectionMode) {
            setSelectedThoughtIds(toggleSelectedId(selectedThoughtIds, item.id));
            return;
          }
          onNavigateStart?.(item);
          startEditing(item);
        }}
        onLongPress={() => {
          if (isSelectionMode) return;
          setIsSelectionMode(true);
          setSelectedThoughtIds(new Set([item.id]));
        }}
      >
        {isSelectionMode && (canSelectThisItem || isSelected) && (
          <View style={{ position: "absolute", top: 8, right: 8, zIndex: 10 }}>
            <Ionicons
              name={hasSelectedId(selectedThoughtIds, item.id) ? "checkbox" : "square-outline"}
              size={24}
              color={hasSelectedId(selectedThoughtIds, item.id) ? COLORS.accent : "#CCC"}
            />
          </View>
        )}

        {item.images && Array.isArray(item.images) && item.images.length > 0 && (
          <Image
            source={{ uri: item.images[0] }}
            style={styles.thoughtImage}
            contentFit="cover"
            transition={150}
            recyclingKey={item.id}
          />
        )}

        <View style={styles.cardPad16}>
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
              {item.title || t("common.untitled", "无题")}
            </Text>
            {item.is_pinned === 1 && <ThoughtPinMarker style={styles.pinInline} />}
          </View>

          {item.content ? (
            <Text style={styles.thoughtContent} numberOfLines={3}>
              {item.content.replace(/<[^>]*>/g, "").replace(/[#*_~`>]/g, "")}
            </Text>
          ) : null}

          <View style={styles.metaFooter}>
            <View style={styles.metaRow}>
              <Ionicons name="time-outline" size={12} color={metaTextColor} />
              <Text style={[styles.metaText, { color: metaTextColor }]}>
                {item.date || formatLocalDate(new Date(item.created_at))}
              </Text>
            </View>
            {thoughtTag ? (
              <View style={styles.tagChip}>
                <View
                  style={[
                    styles.tagChipDot,
                    { backgroundColor: thoughtTag.color || metaTextColor },
                  ]}
                />
                <Text style={styles.tagChipText} numberOfLines={1}>
                  {thoughtTag.label}
                </Text>
              </View>
            ) : null}
          </View>

          {(item.log_count > 0 || item.backlink_count > 0) && (
            <View style={styles.badgeRow}>
              {item.backlink_count > 0 && (
                <View style={styles.backlinkBadge}>
                  <Text style={styles.badgeEmoji}>🔗</Text>
                  <Text style={styles.backlinkText}>
                    {formatReferenceCount(t, item.backlink_count)}
                  </Text>
                </View>
              )}
              {item.log_count > 0 && (
                <View style={styles.iterBadge}>
                  <Text style={styles.badgeEmoji}>📝</Text>
                  <Text style={styles.iterText}>
                    {formatIterationCount(t, item.log_count)}
                  </Text>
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
