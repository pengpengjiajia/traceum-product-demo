import React from "react";
import { View, Text, Animated, Pressable, Alert, StyleSheet } from "react-native";
import { prompt } from "@shared/services/platformDialogs";
import { getSoulAttribute } from "@shared/theme/constants";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import { SelectionPillSurface } from "@shared/components/ui/SelectionPill";
import { useLanguage } from "@shared/i18n/LanguageContext";

import { styles } from "./DraggablePillRow.styles";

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
  const { t } = useLanguage();
  const pillPressScale = getPressScale(pill.id);
  const visualState = isSpotlight || isActive ? "selected" : "inactive";
  const pillColor = pill.color_type ? getSoulAttribute(pill.color_type).color : "#1C1C1E";
  const renderPillContent = ({ chrome, isTransitionOverlay }) => {
    if (isTransitionOverlay) {
      return (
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
      );
    }

    return (
      <Pressable
        onPress={() => handlePillPress(pill)}
        onLongPress={() => canEdit && handleLongPress(pill.id)}
        onPressIn={() => handlePressIn(pill.id)}
        onPressOut={() => handlePressOut(pill.id)}
        delayLongPress={400}
        style={styles.pillPressable}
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
    );
  };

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
      <SelectionPillSurface
        state={visualState}
        isDark={isDark}
        tintColor={pillColor}
        surfaceStyle={canEdit && styles.pillEditing}
        renderContent={renderPillContent}
        shadowStyle={
          isOverlay && {
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
            elevation: 10,
          }
        }
      />

      {canEdit && !isPlaceholder && (
        <View style={{ position: "absolute", top: -6, right: -6, zIndex: 10 }}>
          <InlineIconButton
            onPress={() => {
              const actions = [
                {
                  text: t("common.rename", "重命名"),
                  onPress: () => {
                    prompt(
                      t("warehouse.detail.renameCategory", "重命名分类"),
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
                  text: t("common.delete", "删除"),
                  style: "destructive",
                  onPress: () => handleDelete(pill),
                });
              }
              actions.push({ text: t("common.cancel", "取消"), style: "cancel" });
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
