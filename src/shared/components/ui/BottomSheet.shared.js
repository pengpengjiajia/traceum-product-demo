/**
 * BottomSheet — 跨平台通用底部弹出壳层
 *
 * 纯壳层组件，零业务逻辑：
 *   Modal(transparent) + Animated.spring + 顶部 grabber PanResponder 拖拽关闭
 *   内容通过 children 注入
 *   surfaceColor 可按业务需要覆盖卡片面色，默认仍走自适应主题
 *
 * 平台差异只允许通过 keyboardEvents 注入：
 *   iOS    → keyboardWillShow / keyboardWillHide
 *   Android → keyboardDidShow / keyboardDidHide
 */

import React, { useEffect, useRef, useCallback, useMemo, useState } from "react";
import {
  View,
  Modal,
  Animated,
  TouchableWithoutFeedback,
  PanResponder,
  StyleSheet,
  Dimensions,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const DISMISS_THRESHOLD = 120;

export default function BottomSheetBase({
  visible,
  onClose,
  onBeforeClose,
  height = 0.65,
  showGrabber = true,
  surfaceColor,
  elevated = true,
  children,
  keyboardEvents,
}) {
  const insets = useSafeAreaInsets();
  const ac = useAdaptiveColors("schedule");
  const sheetHeight = SCREEN_HEIGHT * height;
  const slideAnim = useRef(new Animated.Value(sheetHeight)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(keyboardEvents.show, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(keyboardEvents.hide, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardEvents.hide, keyboardEvents.show]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onBeforeCloseRef = useRef(onBeforeClose);
  onBeforeCloseRef.current = onBeforeClose;
  const sheetHeightRef = useRef(sheetHeight);
  sheetHeightRef.current = sheetHeight;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) => {
          return gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.5;
        },
        onPanResponderGrant: () => {
          Keyboard.dismiss();
        },
        onPanResponderMove: (_, gs) => {
          const dy = gs.dy > 0 ? gs.dy : gs.dy * 0.15;
          slideAnim.setValue(dy);
          const progress = Math.max(0, 1 - gs.dy / sheetHeightRef.current);
          fadeAnim.setValue(progress);
        },
        onPanResponderRelease: async (_, gs) => {
          if (gs.dy > DISMISS_THRESHOLD || gs.vy > 0.8) {
            if (onBeforeCloseRef.current) {
              await onBeforeCloseRef.current();
            }
            Animated.parallel([
              Animated.timing(slideAnim, {
                toValue: sheetHeightRef.current,
                duration: 200,
                useNativeDriver: true,
              }),
              Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }),
            ]).start(() => {
              onCloseRef.current?.();
            });
          } else {
            Animated.parallel([
              Animated.spring(slideAnim, {
                toValue: 0,
                damping: 20,
                stiffness: 300,
                useNativeDriver: true,
              }),
              Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
      }),
    [fadeAnim, slideAnim],
  );

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          damping: 28,
          stiffness: 300,
          mass: 0.8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(sheetHeight);
      fadeAnim.setValue(0);
    }
  }, [fadeAnim, sheetHeight, slideAnim, visible]);

  const handleClose = useCallback(async () => {
    Keyboard.dismiss();
    if (onBeforeClose) {
      await onBeforeClose();
    }
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: sheetHeight,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  }, [fadeAnim, onBeforeClose, onClose, sheetHeight, slideAnim]);

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
      </TouchableWithoutFeedback>

      <View style={[styles.cardWrapper, { paddingBottom: keyboardHeight }]}>
        <Animated.View
          style={[
            styles.card,
            !elevated && styles.flatCard,
            {
              backgroundColor: surfaceColor || (ac.isDark ? "#1C1C1E" : "#FFFFFF"),
              maxHeight: SCREEN_HEIGHT - (insets.top || 20) - 20,
              paddingBottom: keyboardHeight > 0 ? 8 : insets.bottom || 16,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {showGrabber ? (
            <View
              style={styles.grabberWrap}
              collapsable={false}
              {...panResponder.panHandlers}
            >
              <View
                style={[
                  styles.grabber,
                  { backgroundColor: ac.isDark ? "#48484A" : "#E5E5EA" },
                ]}
              />
            </View>
          ) : null}

          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  cardWrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
  },
  flatCard: {
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  grabberWrap: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 32,
    paddingTop: 10,
    paddingBottom: 8,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#E5E5EA",
  },
});
