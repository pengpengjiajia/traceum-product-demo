import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Dimensions, Modal, PanResponder, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";

const ENTER_DURATION = 220;
const EXIT_DURATION = 180;
const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.65;
const ACTIVATION_DISTANCE = 18;
const AXIS_LOCK_RATIO = 1.35;
const SCREEN_WIDTH = Dimensions.get("window").width;

const ScheduleHorizontalDetailModal = ({
  visible,
  onClose,
  disabled = false,
  nativeStack = false,
  children,
}) => {
  const [mounted, setMounted] = useState(visible);
  const translateX = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const closeCallbackRef = useRef(null);
  const thresholdCrossedRef = useRef(false);
  const dismissingRef = useRef(false);
  const mountedRef = useRef(mounted);

  useEffect(() => {
    mountedRef.current = mounted;
  }, [mounted]);

  const animateIn = useCallback(() => {
    dismissingRef.current = false;
    thresholdCrossedRef.current = false;
    closeCallbackRef.current = null;
    translateX.stopAnimation();
    translateX.setValue(SCREEN_WIDTH);
    Animated.timing(translateX, {
      toValue: 0,
      duration: ENTER_DURATION,
      useNativeDriver: true,
    }).start();
  }, [translateX]);

  const requestClose = useCallback(
    (afterClose) => {
      if (dismissingRef.current) {
        return;
      }

      closeCallbackRef.current = typeof afterClose === "function" ? afterClose : null;
      dismissingRef.current = true;
      thresholdCrossedRef.current = false;
      translateX.stopAnimation();
      Animated.timing(translateX, {
        toValue: SCREEN_WIDTH,
        duration: EXIT_DURATION,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) {
          return;
        }

        const afterClose = closeCallbackRef.current;
        closeCallbackRef.current = null;
        setMounted(false);
        translateX.setValue(SCREEN_WIDTH);
        onClose?.();
        afterClose?.();
      });
    },
    [onClose, translateX],
  );

  const nativeRequestClose = useCallback(
    (afterClose) => {
      onClose?.();
      typeof afterClose === "function" && afterClose();
    },
    [onClose],
  );

  const animateBack = useCallback(() => {
    Animated.spring(translateX, {
      toValue: 0,
      speed: 18,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  }, [translateX]);

  const shouldStartDismissGesture = useCallback(
    (gestureState) => {
      if (disabled || dismissingRef.current) {
        return false;
      }

      const absDx = Math.abs(gestureState.dx);
      const absDy = Math.abs(gestureState.dy);
      return gestureState.dx > ACTIVATION_DISTANCE && absDx > absDy * AXIS_LOCK_RATIO;
    },
    [disabled],
  );

  useEffect(() => {
    if (!visible) {
      if (mountedRef.current && !dismissingRef.current) {
        requestClose();
      }
      return undefined;
    }

    setMounted(true);
    const frame = requestAnimationFrame(animateIn);
    return () => cancelAnimationFrame(frame);
  }, [animateIn, requestClose, visible]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          shouldStartDismissGesture(gestureState),
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          shouldStartDismissGesture(gestureState),
        onPanResponderGrant: () => {
          thresholdCrossedRef.current = false;
          translateX.stopAnimation();
        },
        onPanResponderMove: (_, gestureState) => {
          const nextX = Math.max(0, gestureState.dx);
          translateX.setValue(nextX);

          if (nextX > DISMISS_DISTANCE && !thresholdCrossedRef.current) {
            thresholdCrossedRef.current = true;
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
          } else if (nextX <= DISMISS_DISTANCE) {
            thresholdCrossedRef.current = false;
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          const shouldDismiss =
            gestureState.dx > DISMISS_DISTANCE || gestureState.vx > DISMISS_VELOCITY;

          if (shouldDismiss) {
            requestClose();
            return;
          }

          animateBack();
        },
        onPanResponderTerminate: () => {
          animateBack();
        },
      }),
    [animateBack, requestClose, shouldStartDismissGesture, translateX],
  );

  const requestCloseForContent = nativeStack ? nativeRequestClose : requestClose;
  const content =
    typeof children === "function"
      ? children({ requestClose: requestCloseForContent })
      : children;

  if (nativeStack) {
    return <View style={styles.container}>{content}</View>;
  }

  return (
    <Modal visible={mounted} animationType="none" onRequestClose={requestClose}>
      <Animated.View
        style={[styles.container, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        {content}
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default React.memo(ScheduleHorizontalDetailModal);
