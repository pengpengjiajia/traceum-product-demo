import React, { useLayoutEffect, useRef, useState } from "react";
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
  const inactiveChrome = getFlatPillChrome({
    isDark,
    state: "inactive",
    tintColor: pillColor,
  });
  const selectedChrome = getFlatPillChrome({
    isDark,
    state: "selected",
    tintColor: pillColor,
  });
  const transitionValue = useRef(new Animated.Value(visualState === "selected" ? 1 : 0)).current;
  const shadowTransitionValue = useRef(
    new Animated.Value(visualState === "selected" ? 1 : 0),
  ).current;
  const previousSelectedRef = useRef(visualState === "selected");
  const transitionFromSelectedRef = useRef(visualState === "selected");
  const selectionAnimationRunRef = useRef(0);
  const [showSelectedShadow, setShowSelectedShadow] = useState(visualState === "selected");
  const [isSelectionAnimating, setIsSelectionAnimating] = useState(false);
  const isSelected = visualState === "selected";
  const hasPendingSelectionChange = previousSelectedRef.current !== isSelected;
  const shouldRenderSelectionTransition =
    visualState !== "spotlight" && (isSelectionAnimating || hasPendingSelectionChange);
  const transitionFromSelected = hasPendingSelectionChange
    ? previousSelectedRef.current
    : transitionFromSelectedRef.current;
  const selectedShadowLayers =
    visualState !== "spotlight" &&
    (showSelectedShadow || (hasPendingSelectionChange && isSelected))
      ? selectedChrome.shadowLayers
      : null;

  useLayoutEffect(() => {
    const nextSelected = isSelected;
    const runId = selectionAnimationRunRef.current + 1;
    selectionAnimationRunRef.current = runId;

    if (previousSelectedRef.current === nextSelected) {
      transitionValue.stopAnimation();
      shadowTransitionValue.stopAnimation();
      transitionValue.setValue(nextSelected ? 1 : 0);
      shadowTransitionValue.setValue(nextSelected ? 1 : 0);
      transitionFromSelectedRef.current = nextSelected;
      setShowSelectedShadow(nextSelected);
      setIsSelectionAnimating(false);
      return;
    }

    transitionValue.stopAnimation();
    shadowTransitionValue.stopAnimation();
    transitionFromSelectedRef.current = previousSelectedRef.current;
    previousSelectedRef.current = nextSelected;
    setIsSelectionAnimating(true);

    if (nextSelected) {
      setShowSelectedShadow(true);
      Animated.parallel([
        Animated.timing(transitionValue, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(shadowTransitionValue, {
          toValue: 1,
          duration: 150,
          useNativeDriver: false,
        }),
      ]).start(({ finished }) => {
        if (finished && selectionAnimationRunRef.current === runId) {
          transitionValue.setValue(1);
          shadowTransitionValue.setValue(1);
          setIsSelectionAnimating(false);
        }
      });
      return;
    }

    Animated.parallel([
      Animated.timing(transitionValue, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
      Animated.timing(shadowTransitionValue, {
        toValue: 0,
        duration: 130,
        useNativeDriver: false,
      }),
    ]).start(({ finished }) => {
      if (finished && selectionAnimationRunRef.current === runId) {
        transitionValue.setValue(0);
        shadowTransitionValue.setValue(0);
        setShowSelectedShadow(false);
        setIsSelectionAnimating(false);
      }
    });
  }, [isSelected, shadowTransitionValue, transitionValue]);

  const inactiveOpacity = transitionValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const renderStaticSurface = (layerChrome) => (
    <View
      style={[
        styles.pill,
        canEdit && styles.pillEditing,
        {
          borderRadius: PILL_H / 2,
          borderWidth: 1,
          backgroundColor: layerChrome.backgroundColor,
          borderColor: layerChrome.borderColor,
          borderTopColor: layerChrome.borderTopColor ?? layerChrome.borderColor,
          borderBottomColor: layerChrome.borderBottomColor,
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
        style={styles.pillPressable}
      >
        <Text
          style={[
            styles.pillText,
            {
              color: layerChrome.textColor,
              fontWeight: layerChrome.textWeight,
            },
          ]}
        >
          {pill.label}
        </Text>
      </Pressable>
    </View>
  );

  const renderPreviousStateOverlay = (layerChrome, opacity) => (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pill,
        canEdit && styles.pillEditing,
        StyleSheet.absoluteFillObject,
        {
          borderRadius: PILL_H / 2,
          borderWidth: 1,
          backgroundColor: layerChrome.backgroundColor,
          borderColor: layerChrome.borderColor,
          borderTopColor: layerChrome.borderTopColor ?? layerChrome.borderColor,
          borderBottomColor: layerChrome.borderBottomColor,
          borderCurve: "continuous",
          opacity,
        },
      ]}
    >
      <Text
        style={[
          styles.pillText,
          {
            color: layerChrome.textColor,
            fontWeight: layerChrome.textWeight,
          },
        ]}
      >
        {pill.label}
      </Text>
    </Animated.View>
  );

  const renderPillSurface = () => {
    const targetSurface = renderStaticSurface(chrome);
    if (visualState === "spotlight" || !shouldRenderSelectionTransition) {
      return targetSurface;
    }

    const previousChrome = transitionFromSelected ? selectedChrome : inactiveChrome;
    const previousOpacity = transitionFromSelected ? transitionValue : inactiveOpacity;

    return (
      <View
        style={{
          borderRadius: PILL_H / 2,
          borderCurve: "continuous",
        }}
      >
        {targetSurface}
        {renderPreviousStateOverlay(previousChrome, previousOpacity)}
      </View>
    );
  };

  const surface = renderPillSurface();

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
      <Animated.View
        style={[
          {
            borderRadius: PILL_H / 2,
            borderCurve: "continuous",
          },
          selectedShadowLayers
            ? [
                selectedShadowLayers[0],
                {
                  shadowOpacity: shadowTransitionValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, selectedShadowLayers[0].shadowOpacity],
                  }),
                },
              ]
            : chrome.shadowStyle,
          isOverlay && {
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
            elevation: 10,
          },
        ]}
      >
        {selectedShadowLayers ? (
          <Animated.View
            style={[
              {
                borderRadius: PILL_H / 2,
                borderCurve: "continuous",
              },
              selectedShadowLayers[1],
              {
                shadowOpacity: shadowTransitionValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, selectedShadowLayers[1].shadowOpacity],
                }),
              },
            ]}
          >
            <Animated.View
              style={[
                {
                  borderRadius: PILL_H / 2,
                  borderCurve: "continuous",
                },
                selectedShadowLayers[2],
                {
                  shadowOpacity: shadowTransitionValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, selectedShadowLayers[2].shadowOpacity],
                  }),
                },
              ]}
            >
              {surface}
            </Animated.View>
          </Animated.View>
        ) : (
          surface
        )}
      </Animated.View>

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
