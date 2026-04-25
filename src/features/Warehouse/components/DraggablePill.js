import React from "react";
import { View, Text, Animated, Pressable, Alert, StyleSheet } from "react-native";
import { prompt } from "@shared/services/platformDialogs";
import { getSoulAttribute } from "@shared/theme/constants";
import { getFlatPillChrome } from "@shared/theme";
import InlineIconButton from "@shared/components/ui/InlineIconButton";

import { PILL_H, styles } from "./DraggablePillRow.styles";

const DraggablePill = React.memo(function DraggablePill({
  pill,
  isActive,
  isSpotlight,
  isDragging,
  canEdit,
  canDelete,
  isDark,
  isPlaceholder = false,
  isOverlay = false,
  dragPan,
  dragScale,
  dragStartLayoutRef,
  getPressScale,
  handlePillLayout,
  handlePillPress,
  handleLongPress,
  handlePressIn,
  handlePressOut,
  handleDelete,
  onRename,
}) {
  const pillPressScale = getPressScale(pill.id);
  const visualState = isSpotlight ? "spotlight" : isActive ? "selected" : "inactive";
  const pillColor = pill.color_type ? getSoulAttribute(pill.color_type).color : "#1C1C1E";
  const chrome = getFlatPillChrome({
    isDark,
    state: visualState,
    tintColor: pillColor,
  });
  const selectedShadowLayers = visualState === "selected" ? chrome.shadowLayers : null;

  const surface = (
    <View
      style={[
        styles.pill,
        canEdit && styles.pillEditing,
        {
          borderRadius: PILL_H / 2,
          borderWidth: 1,
          backgroundColor: chrome.backgroundColor,
          borderColor: chrome.borderColor,
          borderTopColor: chrome.borderTopColor ?? chrome.borderColor,
          borderBottomColor: chrome.borderBottomColor,
          borderCurve: "continuous",
        },
      ]}
    >
      <Pressable
        onPress={() => handlePillPress(pill)}
        onLongPress={() => canEdit && handleLongPress(pill.id)}
        onPressIn={() => handlePressIn(pill.id)}
        onPressOut={() => handlePressOut(pill.id)}
        delayLongPress={400}
        style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
      >
        <Text
          style={[
            styles.pillText,
            {
              color: chrome.textColor,
              fontWeight: chrome.textWeight,
            },
          ]}
        >
          {pill.label}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <Animated.View
      onLayout={(event) => {
        if (!isOverlay) {
          handlePillLayout(pill.id, event);
        }
      }}
      style={[
        isOverlay &&
          dragStartLayoutRef?.current && {
            position: "absolute",
            top: dragStartLayoutRef.current.y,
            left: dragStartLayoutRef.current.x,
            width: dragStartLayoutRef.current.width,
            zIndex: 999,
          },
        {
          opacity: isPlaceholder ? 0 : 1,
          transform: [
            ...(isOverlay ? dragPan.getTranslateTransform() : []),
            {
              scale:
                isOverlay || isDragging
                  ? Animated.multiply(dragScale, pillPressScale)
                  : pillPressScale,
            },
          ],
        },
        isOverlay && { zIndex: 100 },
      ]}
    >
      <View
        style={[
          {
            borderRadius: PILL_H / 2,
            borderCurve: "continuous",
          },
          selectedShadowLayers?.[0] ?? chrome.shadowStyle,
          isOverlay && {
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
            elevation: 10,
          },
        ]}
      >
        {selectedShadowLayers ? (
          <View
            style={[
              {
                borderRadius: PILL_H / 2,
                borderCurve: "continuous",
              },
              selectedShadowLayers[1],
            ]}
          >
            <View
              style={[
                {
                  borderRadius: PILL_H / 2,
                  borderCurve: "continuous",
                },
                selectedShadowLayers[2],
              ]}
            >
              {surface}
            </View>
          </View>
        ) : (
          surface
        )}
      </View>

      {canEdit && !isPlaceholder && (
        <View style={{ position: "absolute", top: -6, right: -6, zIndex: 10 }}>
          <InlineIconButton
            onPress={() => {
              const actions = [
                {
                  text: "重命名",
                  onPress: () => {
                    prompt(
                      "重命名分类",
                      null,
                      (newTitle) => {
                        if (newTitle && newTitle.trim()) {
                          onRename?.(pill.id, newTitle.trim());
                        }
                      },
                      "plain-text",
                      pill.label,
                    );
                  },
                },
              ];
              if (canDelete) {
                actions.push({
                  text: "删除",
                  style: "destructive",
                  onPress: () => handleDelete(pill),
                });
              }
              actions.push({ text: "取消", style: "cancel" });
              Alert.alert(pill.label, null, actions);
            }}
            icon="pencil"
            size={20}
            iconSize={12}
            color="#1C1C1E"
            backgroundColor={isDark ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.94)"}
            borderWidth={StyleSheet.hairlineWidth}
            borderColor={isDark ? "rgba(255,255,255,0.22)" : "rgba(150,150,150,0.12)"}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.deleteBadge}
          />
        </View>
      )}
    </Animated.View>
  );
});

DraggablePill.displayName = "DraggablePill";

export default DraggablePill;
