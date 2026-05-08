import React, { useCallback, useEffect, useMemo } from "react";
import {
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const RESET_DURATION = 140;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const normalizeImageSource = (source) => {
  if (!source) return null;
  if (typeof source === "string") return { uri: source };
  if (source?.uri) return source;
  return null;
};

export default function ZoomableImagePreviewModal({
  visible,
  uri,
  onClose,
  onDelete,
  showCloseButton = false,
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchStartScale = useSharedValue(1);

  const imageSource = useMemo(() => normalizeImageSource(uri), [uri]);

  useEffect(() => {
    if (!visible) return;
    Keyboard.dismiss();
    scale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    panStartX.value = 0;
    panStartY.value = 0;
    pinchStartScale.value = 1;
  }, [panStartX, panStartY, pinchStartScale, scale, translateX, translateY, uri, visible]);

  const resetTransform = useCallback(() => {
    scale.value = withTiming(1, { duration: RESET_DURATION });
    translateX.value = withTiming(0, { duration: RESET_DURATION });
    translateY.value = withTiming(0, { duration: RESET_DURATION });
  }, [scale, translateX, translateY]);

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onStart(() => {
          pinchStartScale.value = scale.value;
        })
        .onUpdate((event) => {
          scale.value = clamp(
            pinchStartScale.value * event.scale,
            MIN_SCALE,
            MAX_SCALE,
          );
        })
        .onEnd(() => {
          if (scale.value <= MIN_SCALE + 0.02) {
            scale.value = withTiming(MIN_SCALE, { duration: RESET_DURATION });
            translateX.value = withTiming(0, { duration: RESET_DURATION });
            translateY.value = withTiming(0, { duration: RESET_DURATION });
          }
        }),
    [pinchStartScale, scale, translateX, translateY],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .onStart(() => {
          panStartX.value = translateX.value;
          panStartY.value = translateY.value;
        })
        .onUpdate((event) => {
          if (scale.value <= MIN_SCALE + 0.02) {
            translateX.value = 0;
            translateY.value = 0;
            return;
          }
          translateX.value = panStartX.value + event.translationX;
          translateY.value = panStartY.value + event.translationY;
        }),
    [panStartX, panStartY, scale, translateX, translateY],
  );

  const imageGesture = useMemo(
    () => Gesture.Simultaneous(pinchGesture, panGesture),
    [panGesture, pinchGesture],
  );

  const imageStageStyle = useMemo(
    () => ({
      width,
      height: Math.max(220, height * 0.82),
    }),
    [height, width],
  );

  const animatedImageStageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const buttonTop = Math.max(18, insets.top + 10);

  if (!imageSource) return null;

  return (
    <Modal
      visible={!!visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Animated.View style={styles.container}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="关闭图片预览"
        />

        <GestureDetector gesture={imageGesture}>
          <Animated.View
            style={[styles.imageStage, imageStageStyle, animatedImageStageStyle]}
          >
            <Image source={imageSource} style={styles.image} contentFit="contain" />
          </Animated.View>
        </GestureDetector>

        {onDelete ? (
          <Pressable
            style={[styles.topButton, styles.deleteButton, { top: buttonTop }]}
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel="删除图片"
            hitSlop={10}
          >
            <Ionicons name="trash-outline" size={22} color="#FF453A" />
          </Pressable>
        ) : null}

        {showCloseButton ? (
          <Pressable
            style={[styles.topButton, styles.closeButton, { top: buttonTop }]}
            onPress={() => {
              resetTransform();
              onClose?.();
            }}
            accessibilityRole="button"
            accessibilityLabel="关闭图片预览"
            hitSlop={10}
          >
            <Ionicons name="close" size={24} color="#FFF" />
          </Pressable>
        ) : null}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.94)",
  },
  imageStage: {
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  topButton: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(28,28,30,0.42)",
  },
  deleteButton: {
    left: 18,
  },
  closeButton: {
    right: 18,
  },
});
