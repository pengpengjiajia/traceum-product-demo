/**
 * ThoughtCard — 想法/日记/想法文件夹卡片渲染组件
 *
 * 入场动画：stagger fade-up（文件夹内页面卡片依次淡入上移）
 */

import React, { useRef, useEffect } from "react";
import { View, Text, Image, Animated, Easing } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { getSoulAttribute } from "@shared/theme/constants";
import Bounceable from "@shared/components/ui/Bounceable";
import { formatLocalDate } from "@shared/utils/date";
import styles from "./ThoughtCard.styles";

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
  enterAnimIndex, // number | undefined — 入场交错索引
}) {
  // 文件夹内子卡片 stagger fade-up 入场
  const shouldAnimate = enterAnimIndex != null;
  const enterAnim = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const cardRef = useRef(null);

  useEffect(() => {
    if (!shouldAnimate) return;
    const delay = (enterAnimIndex || 0) * 50;
    const timer = setTimeout(() => {
      Animated.timing(enterAnim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }, delay);
    return () => clearTimeout(timer);
  }, [enterAnim, enterAnimIndex, shouldAnimate]);

  const animStyle = shouldAnimate
    ? {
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

  // --- 文件夹点击时测量自身坐标 ---
  const pileCardRef = useRef(null);

  // --- 1. 想法文件夹渲染 ---
  if (item.type === "pile") {
    const count = item.child_count || 0;

    return (
      <Animated.View ref={cardRef} style={animStyle}>
        <View style={styles.folderCardOuter}>
          <Bounceable
            ref={pileCardRef}
            key={item.id}
            style={styles.folderCardPress}
            onPress={() => {
              if (isSelectionMode) {
                const newSet = new Set(selectedThoughtIds);
                if (newSet.has(item.id)) newSet.delete(item.id);
                else newSet.add(item.id);
                setSelectedThoughtIds(newSet);
                return;
              }
              navigation.push("ThoughtPile", { pile: item });
            }}
            onLongPress={() => {
              if (isSelectionMode) return;
              setIsSelectionMode(true);
              setSelectedThoughtIds(new Set([item.id]));
            }}
          >
            <View style={styles.folderIconStage}>
              <View style={styles.folderIconShadow} pointerEvents="none" />
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 166 142"
                style={styles.folderSvg}
                pointerEvents="none"
              >
                <Defs>
                  <LinearGradient id="folderRearLayerGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.94" />
                    <Stop offset="1" stopColor="#F1F1F3" stopOpacity="0.62" />
                  </LinearGradient>
                  <LinearGradient id="folderInnerCardGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.98" />
                    <Stop offset="0.62" stopColor="#F7F7F8" stopOpacity="0.82" />
                    <Stop offset="1" stopColor="#EFEFF1" stopOpacity="0.58" />
                  </LinearGradient>
                  <LinearGradient id="folderPocketGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.98" />
                    <Stop offset="0.56" stopColor="#FAFAFB" stopOpacity="0.94" />
                    <Stop offset="1" stopColor="#F0F0F2" stopOpacity="0.88" />
                  </LinearGradient>
                </Defs>
                <Rect
                  x="7"
                  y="3"
                  width="152"
                  height="118"
                  rx="23"
                  fill="url(#folderRearLayerGrad)"
                  stroke="rgba(60,60,67,0.08)"
                  strokeWidth="1"
                />
                <Path
                  d="M18 5H148C154 5 158 10 159 18"
                  fill="none"
                  stroke="rgba(255,255,255,0.82)"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                <Rect
                  x="22"
                  y="24"
                  width="124"
                  height="74"
                  rx="14"
                  fill="url(#folderInnerCardGrad)"
                  stroke="rgba(60,60,67,0.09)"
                  strokeWidth="1"
                />
                <Path
                  d="M31 25H138C143 25 146 29 147 35"
                  fill="none"
                  stroke="rgba(255,255,255,0.94)"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                <Rect
                  x="36"
                  y="43"
                  width="5"
                  height="5"
                  rx="2.5"
                  fill="#D1D1D6"
                  opacity="0.52"
                />
                <Rect
                  x="49"
                  y="44"
                  width="72"
                  height="3"
                  rx="1.5"
                  fill="#D1D1D6"
                  opacity="0.54"
                />
                <Rect
                  x="36"
                  y="57"
                  width="5"
                  height="5"
                  rx="2.5"
                  fill="#D1D1D6"
                  opacity="0.36"
                />
                <Rect
                  x="49"
                  y="58"
                  width="55"
                  height="3"
                  rx="1.5"
                  fill="#D1D1D6"
                  opacity="0.34"
                />
                <Path
                  d="M8 66C8 56 20 50 37 50H127C142 50 149 63 158 56V118C158 133 148 141 132 141H34C18 141 8 132 8 117V66Z"
                  fill="url(#folderPocketGrad)"
                  stroke="rgba(60,60,67,0.14)"
                  strokeWidth="1"
                />
                <Path
                  d="M15 65C15 59 27 54 39 54H126C140 54 148 66 157 60"
                  fill="none"
                  stroke="rgba(255,255,255,0.95)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <Path
                  d="M22 139C27 141 32 142 39 142H130C144 142 153 135 155 123"
                  fill="none"
                  stroke="rgba(60,60,67,0.07)"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
                <Path
                  d="M12 66C12 60 24 55 38 54"
                  fill="none"
                  stroke="rgba(255,255,255,0.66)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.28"
                />
              </Svg>
              <Text style={styles.folderCardTitle} numberOfLines={1}>
                {item.title}
              </Text>
              {isSelectionMode && (
                <View style={styles.selectionOverlay}>
                  <Ionicons
                    name={selectedThoughtIds.has(item.id) ? "checkbox" : "square-outline"}
                    size={24}
                    color={selectedThoughtIds.has(item.id) ? COLORS.accent : "#CCC"}
                  />
                </View>
              )}
              {item.is_pinned === 1 && !isSelectionMode && (
                <Ionicons
                  name="pin"
                  size={15}
                  color="#3C3C43"
                  style={styles.folderPin}
                />
              )}
              {count > 0 && (
                <Text style={styles.folderCountText}>
                  {count} 项
                </Text>
              )}
            </View>
          </Bounceable>
        </View>
      </Animated.View>
    );
  }

  // --- 2. BOARD 渲染 ---
  if (item.type === "board") {
    const count = item.child_count || 0;

    return (
      <Animated.View ref={cardRef} style={animStyle}>
        <View style={[styles.pileStackWrapper, { marginBottom: 12 }]}>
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
                {item.is_pinned === 1 && (
                  <Ionicons
                    name="pin"
                    size={15}
                    color="#3C3C43"
                    style={styles.pinInline}
                  />
                )}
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
    <Animated.View ref={cardRef} style={animStyle}>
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
            {item.is_pinned === 1 && (
              <Ionicons name="pin" size={15} color="#3C3C43" style={styles.pinInline} />
            )}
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
