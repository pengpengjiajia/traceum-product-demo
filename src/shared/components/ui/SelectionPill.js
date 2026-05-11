import React, { useLayoutEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

import { isAndroid } from "@shared/platform/platformCapabilities";
import { PILL, getFlatPillChrome } from "@shared/theme";

import Bounceable from "./Bounceable";

const getStateFromProps = ({ state, selected }) => {
  if (state) return state;
  return selected ? "selected" : "inactive";
};

export const SelectionPillSurface = React.memo(function SelectionPillSurface({
  label,
  state = "inactive",
  isDark = false,
  tintColor,
  renderContent,
  surfaceStyle,
  textStyle,
  shadowStyle,
  selectedShadowEnabled = true,
  disabled = false,
}) {
  const visualState = state;
  const chrome = getFlatPillChrome({
    isDark,
    state: visualState,
    tintColor,
  });
  const inactiveChrome = getFlatPillChrome({
    isDark,
    state: "inactive",
    tintColor,
  });
  const selectedChrome = getFlatPillChrome({
    isDark,
    state: "selected",
    tintColor,
  });
  const transitionValue = useRef(
    new Animated.Value(visualState === "selected" ? 1 : 0),
  ).current;
  const shadowTransitionValue = useRef(
    new Animated.Value(visualState === "selected" ? 1 : 0),
  ).current;
  const previousSelectedRef = useRef(visualState === "selected");
  const transitionFromSelectedRef = useRef(visualState === "selected");
  const selectionAnimationRunRef = useRef(0);
  const [showSelectedShadow, setShowSelectedShadow] = useState(
    selectedShadowEnabled && visualState === "selected",
  );
  const [isSelectionAnimating, setIsSelectionAnimating] = useState(false);
  const isSelected = visualState === "selected";
  const hasPendingSelectionChange = previousSelectedRef.current !== isSelected;
  const shouldRenderSelectionTransition =
    visualState !== "spotlight" && (isSelectionAnimating || hasPendingSelectionChange);
  const transitionFromSelected = hasPendingSelectionChange
    ? previousSelectedRef.current
    : transitionFromSelectedRef.current;
  const selectedShadowLayers =
    selectedShadowEnabled &&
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
      setShowSelectedShadow(selectedShadowEnabled && nextSelected);
      setIsSelectionAnimating(false);
      return;
    }

    transitionValue.stopAnimation();
    shadowTransitionValue.stopAnimation();
    transitionFromSelectedRef.current = previousSelectedRef.current;
    previousSelectedRef.current = nextSelected;
    setIsSelectionAnimating(true);

    if (nextSelected) {
      setShowSelectedShadow(selectedShadowEnabled);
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
  }, [isSelected, selectedShadowEnabled, shadowTransitionValue, transitionValue]);

  const inactiveOpacity = transitionValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const renderDefaultContent = (layerChrome) => (
    <View style={styles.contentRow}>
      <Text
        style={[
          styles.text,
          {
            color: layerChrome.textColor,
            fontWeight: layerChrome.textWeight,
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );

  const renderLayerContent = (layerChrome, isTransitionOverlay = false) => {
    if (renderContent) {
      return renderContent({ chrome: layerChrome, isTransitionOverlay });
    }
    return renderDefaultContent(layerChrome);
  };

  const renderStaticSurface = (layerChrome) => (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: layerChrome.backgroundColor,
          borderColor: layerChrome.borderColor,
          borderTopColor: layerChrome.borderTopColor ?? layerChrome.borderColor,
          borderBottomColor: layerChrome.borderBottomColor,
        },
        surfaceStyle,
        disabled && styles.disabledSurface,
      ]}
    >
      {renderLayerContent(layerChrome, false)}
    </View>
  );

  const renderPreviousStateOverlay = (layerChrome, opacity) => (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.surface,
        StyleSheet.absoluteFillObject,
        {
          backgroundColor: layerChrome.backgroundColor,
          borderColor: layerChrome.borderColor,
          borderTopColor: layerChrome.borderTopColor ?? layerChrome.borderColor,
          borderBottomColor: layerChrome.borderBottomColor,
          opacity,
        },
        surfaceStyle,
        disabled && styles.disabledSurface,
      ]}
    >
      {renderLayerContent(layerChrome, true)}
    </Animated.View>
  );

  const renderSurface = () => {
    const targetSurface = renderStaticSurface(chrome);
    // Android: overflow:hidden + borderRadius 无法正确裁剪 Animated.View 子组件，
    // 导致 opacity 过渡期间 overlay 矩形边界穿透圆角（方形闪烁）。
    // 跳过 crossfade overlay，Bounceable 缩放回弹仍提供触觉反馈。
    if (isAndroid || visualState === "spotlight" || !shouldRenderSelectionTransition) {
      return targetSurface;
    }

    const previousChrome = transitionFromSelected ? selectedChrome : inactiveChrome;
    const previousOpacity = transitionFromSelected ? transitionValue : inactiveOpacity;

    return (
      <View style={styles.transitionShell}>
        {targetSurface}
        {renderPreviousStateOverlay(previousChrome, previousOpacity)}
      </View>
    );
  };

  const surface = renderSurface();
  const staticShadowStyle =
    visualState === "selected" && !selectedShadowEnabled ? null : chrome.shadowStyle;

  if (!selectedShadowLayers) {
    return (
      <Animated.View style={[styles.shadowShell, staticShadowStyle, shadowStyle]}>
        {surface}
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.shadowShell,
        selectedShadowLayers[0],
        {
          shadowOpacity: shadowTransitionValue.interpolate({
            inputRange: [0, 1],
            outputRange: [0, selectedShadowLayers[0].shadowOpacity],
          }),
        },
        shadowStyle,
      ]}
    >
      <Animated.View
        style={[
          styles.shadowShell,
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
            styles.shadowShell,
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
    </Animated.View>
  );
});

const SelectionPill = React.memo(function SelectionPill({
  label,
  selected = false,
  state,
  isDark = false,
  tintColor,
  prefix,
  onPress,
  onLongPress,
  delayLongPress,
  disabled = false,
  hitSlop,
  style,
  contentStyle,
  surfaceStyle,
  textStyle,
  shadowStyle,
  renderContent,
  selectedShadowEnabled = true,
  scaleTo = 0.96,
}) {
  const visualState = getStateFromProps({ state, selected });
  const renderDefaultContent = ({ chrome }) => (
    <View style={styles.contentRow}>
      <Text
        style={[
          styles.text,
          {
            color: chrome.textColor,
            fontWeight: chrome.textWeight,
          },
          textStyle,
        ]}
      >
        {prefix ? `${prefix} ${label}` : label}
      </Text>
    </View>
  );
  const renderPillContent = renderContent || renderDefaultContent;

  return (
    <Bounceable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
      disabled={disabled}
      hitSlop={hitSlop}
      scaleTo={scaleTo}
      style={style}
      contentStyle={contentStyle}
    >
      <SelectionPillSurface
        label={label}
        state={visualState}
        isDark={isDark}
        tintColor={tintColor}
        surfaceStyle={surfaceStyle}
        renderContent={renderPillContent}
        shadowStyle={shadowStyle}
        selectedShadowEnabled={selectedShadowEnabled}
        disabled={disabled}
      />
    </Bounceable>
  );
});

const styles = StyleSheet.create({
  shadowShell: {
    borderRadius: PILL.radius,
    borderCurve: "continuous",
  },
  transitionShell: {
    borderRadius: PILL.radius,
    borderCurve: "continuous",
  },
  surface: {
    height: PILL.height,
    minWidth: PILL.height,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: PILL.radius,
    borderCurve: "continuous",
    overflow: "hidden",
    borderWidth: 1,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: PILL.textSize,
    lineHeight: 18,
  },
  disabledSurface: {
    opacity: 0.48,
  },
});

SelectionPill.displayName = "SelectionPill";
SelectionPillSurface.displayName = "SelectionPillSurface";

export default SelectionPill;
