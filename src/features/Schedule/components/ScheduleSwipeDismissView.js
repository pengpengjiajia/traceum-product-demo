import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, PanResponder, StyleSheet } from "react-native";
import * as Haptics from "expo-haptics";

const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.65;
const ACTIVATION_DISTANCE = 18;
const AXIS_LOCK_RATIO = 1.35;
const SCREEN_WIDTH = Dimensions.get("window").width;

const ScheduleSwipeDismissView = ({
  children,
  disabled = false,
  onDismiss,
  resetKey,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const thresholdCrossedRef = useRef(false);
  const dismissingRef = useRef(false);

  const resetDismissState = useCallback(() => {
    dismissingRef.current = false;
    thresholdCrossedRef.current = false;
    translateX.stopAnimation();
    translateX.setValue(0);
  }, [translateX]);

  useEffect(() => {
    resetDismissState();
  }, [resetDismissState, resetKey]);

  const animateBack = useCallback(() => {
    Animated.spring(translateX, {
      toValue: 0,
      speed: 18,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  }, [translateX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          if (disabled || dismissingRef.current) {
            return false;
          }

          const absDx = Math.abs(gestureState.dx);
          const absDy = Math.abs(gestureState.dy);

          return gestureState.dx > ACTIVATION_DISTANCE && absDx > absDy * AXIS_LOCK_RATIO;
        },
        onPanResponderGrant: () => {
          thresholdCrossedRef.current = false;
          translateX.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          const nextX = Math.max(0, gestureState.dx);
          translateX.setValue(nextX);

          if (Math.abs(nextX) > DISMISS_DISTANCE && !thresholdCrossedRef.current) {
            thresholdCrossedRef.current = true;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          } else if (Math.abs(nextX) <= DISMISS_DISTANCE) {
            thresholdCrossedRef.current = false;
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss =
            gestureState.dx > DISMISS_DISTANCE || gestureState.vx > DISMISS_VELOCITY;

          if (!shouldDismiss) {
            animateBack();
            return;
          }

          dismissingRef.current = true;
          Animated.timing(translateX, {
            toValue: SCREEN_WIDTH,
            duration: 180,
            useNativeDriver: true,
          }).start(() => {
            onDismiss?.();
          });
        },
        onPanResponderTerminate: () => {
          animateBack();
        },
      }),
    [animateBack, disabled, onDismiss, translateX],
  );

  return (
    <Animated.View
      style={[styles.container, { transform: [{ translateX }] }]}
      {...panResponder.panHandlers}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default React.memo(ScheduleSwipeDismissView);
