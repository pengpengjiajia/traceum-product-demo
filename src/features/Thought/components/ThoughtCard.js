/**
 * ThoughtCard — 想法/日记/想法文件夹卡片渲染组件
 *
 * 入场动画：stagger fade-up（文件夹内页面卡片依次淡入上移）
 */

import React, { useRef, useEffect } from "react";
import { View, Text, Image, Animated, Easing } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { GLASS, getSoulAttribute } from "@shared/theme";
import Bounceable from "@shared/components/ui/Bounceable";
import { formatLocalDate } from "@shared/utils/date";
import styles from "./ThoughtCard.styles";

const FOLDER_RIM_COLOR = GLASS.borderColor;
const FOLDER_RIM_BOTTOM_COLOR = GLASS.borderBottomColor;
const FOLDER_BEVEL_TOP_COLOR = GLASS.bevelTopColorLight;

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
                viewBox="0 0 166 124"
                style={styles.folderSvg}
                pointerEvents="none"
              >
                <Defs>
                  <LinearGradient id="folderRearLayerGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.96" />
                    <Stop offset="1" stopColor="#F1F1F3" stopOpacity="0.64" />
                  </LinearGradient>
                  <LinearGradient id="folderInnerCardGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.98" />
                    <Stop offset="0.7" stopColor="#F7F7F8" stopOpacity="0.82" />
                    <Stop offset="1" stopColor="#EFEFF1" stopOpacity="0.54" />
                  </LinearGradient>
                  <LinearGradient id="folderPocketGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
                    <Stop offset="0.56" stopColor="#FFFFFF" stopOpacity="0.99" />
                    <Stop offset="1" stopColor="#F4F4F6" stopOpacity="0.96" />
                  </LinearGradient>
                </Defs>
                <Path
                  d="M12 10C12 7 16 5 22 5H145C156 5 163 13 163 23V106C163 117 155 123 140 123H28C15 123 8 117 8 106V24C8 17 9 12 12 10Z"
                  fill="url(#folderRearLayerGrad)"
                  stroke={FOLDER_RIM_COLOR}
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
                <Path
                  d="M25 24H141C149 24 154 30 154 38V67C154 74 148 78 139 78H27C18 78 12 74 12 67V38C12 30 17 24 25 24Z"
                  fill="url(#folderInnerCardGrad)"
                  stroke={FOLDER_RIM_COLOR}
                  strokeOpacity="0.24"
                  strokeWidth="1"
                />
                <Rect
                  x="31"
                  y="36"
                  width="4.5"
                  height="4.5"
                  rx="2.25"
                  fill="#D1D1D6"
                  opacity="0.34"
                />
                <Rect
                  x="44"
                  y="37"
                  width="77"
                  height="3"
                  rx="1.5"
                  fill="#D1D1D6"
                  opacity="0.34"
                />
                <Rect
                  x="44"
                  y="50"
                  width="62"
                  height="3"
                  rx="1.5"
                  fill="#D1D1D6"
                  opacity="0.16"
                />
                <Path
                  d="M2 55C2 49 15 45 30 45C43 45 50 53 60 56C63 57 67 57 71 57H105C109 57 113 57 116 56C126 53 133 45 146 45C158 45 164 52 164 63V100C164 116 153 123 136 123H30C13 123 2 116 2 100V55Z"
                  fill="url(#folderPocketGrad)"
                  stroke={FOLDER_RIM_COLOR}
                  strokeOpacity="0.8"
                  strokeWidth="1"
                />
                <Path
                  d="M12 54C17 50 23 49 31 49C42 49 49 55 60 58C63 59 67 59 71 59H105C109 59 113 59 116 58C127 55 134 49 145 49C153 49 158 52 160 58"
                  fill="none"
                  stroke={FOLDER_BEVEL_TOP_COLOR}
                  strokeOpacity="0.72"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <Path
                  d="M20 121C27 123 35 124 43 124H131C148 124 158 118 161 105"
                  fill="none"
                  stroke={FOLDER_RIM_BOTTOM_COLOR}
                  strokeOpacity="0.58"
                  strokeWidth="1"
                  strokeLinecap="round"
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
                <View style={styles.folderPin} pointerEvents="none">
                  <View style={styles.folderPinNeedle} />
                  <View style={styles.folderPinHead}>
                    <View style={styles.folderPinDot} />
                  </View>
                </View>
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
