/**
 * ImageCropModal.js — 图片裁剪弹窗组件
 *
 * 从 AddItemScreen.js 提取。支持单指拖动 + 双指缩放的自由裁剪。
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  Text,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";

const MIN_SCALE = 0.1;
const MAX_SCALE = 6;
const HEADER_HORIZONTAL_PADDING = 16;
const HEADER_BOTTOM_PADDING = 16;
const HEADER_TOP_GAP = 8;
const HEADER_MIN_TOP_PADDING = 28;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const getTouches = (event) => Array.from(event.nativeEvent.touches || []);
const getTouchCenter = (touches) => {
  const [first, second] = touches;
  if (!second) return { x: first.pageX, y: first.pageY };
  return {
    x: (first.pageX + second.pageX) / 2,
    y: (first.pageY + second.pageY) / 2,
  };
};
const getTouchDistance = (touches) => {
  const [first, second] = touches;
  if (!second) return 0;
  return Math.hypot(second.pageX - first.pageX, second.pageY - first.pageY);
};

const ImageCropModal = ({ visible, imageUri, onClose, onConfirm }) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const screenWidth = Dimensions.get("window").width;
  const cropSize = screenWidth;

  const viewRef = useRef();
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const panStartX = useSharedValue(0);
  const panStartY = useSharedValue(0);
  const pinchStartScale = useSharedValue(1);
  const pinchStartX = useSharedValue(0);
  const pinchStartY = useSharedValue(0);
  const responderStartRef = useRef({
    mode: null,
    pointX: 0,
    pointY: 0,
    centerX: 0,
    centerY: 0,
    distance: 0,
    scale: 1,
    translateX: 0,
    translateY: 0,
  });

  const [initialRenderSize, setInitialRenderSize] = useState({
    width: cropSize,
    height: cropSize,
  });

  useEffect(() => {
    if (!imageUri) return;

    Image.getSize(imageUri, (w, h) => {
      const aspectRatio = w / h;
      let initW = cropSize;
      let initH = cropSize;
      if (aspectRatio > 1) {
        initW = cropSize;
        initH = cropSize / aspectRatio;
      } else {
        initH = cropSize;
        initW = cropSize * aspectRatio;
      }
      setInitialRenderSize({ width: initW, height: initH });

      scale.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      panStartX.value = 0;
      panStartY.value = 0;
      pinchStartScale.value = 1;
      pinchStartX.value = 0;
      pinchStartY.value = 0;
    });
  }, [
    cropSize,
    imageUri,
    panStartX,
    panStartY,
    pinchStartScale,
    pinchStartX,
    pinchStartY,
    scale,
    translateX,
    translateY,
  ]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .onStart(() => {
          panStartX.value = translateX.value;
          panStartY.value = translateY.value;
        })
        .onUpdate((event) => {
          translateX.value = panStartX.value + event.translationX;
          translateY.value = panStartY.value + event.translationY;
        }),
    [panStartX, panStartY, translateX, translateY],
  );

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .onStart(() => {
          pinchStartScale.value = scale.value;
          pinchStartX.value = translateX.value;
          pinchStartY.value = translateY.value;
        })
        .onUpdate((event) => {
          const nextScale = Math.max(
            MIN_SCALE,
            Math.min(MAX_SCALE, pinchStartScale.value * event.scale),
          );
          const scaleRatio = nextScale / pinchStartScale.value;
          const focalX = event.focalX - cropSize / 2;
          const focalY = event.focalY - cropSize / 2;

          scale.value = nextScale;
          translateX.value =
            focalX - scaleRatio * (focalX - pinchStartX.value);
          translateY.value =
            focalY - scaleRatio * (focalY - pinchStartY.value);
        }),
    [
      cropSize,
      pinchStartScale,
      pinchStartX,
      pinchStartY,
      scale,
      translateX,
      translateY,
    ],
  );

  const composedGesture = useMemo(
    () => Gesture.Simultaneous(pinchGesture, panGesture),
    [panGesture, pinchGesture],
  );

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const syncResponderStart = useCallback(
    (touches) => {
      if (touches.length >= 2) {
        const center = getTouchCenter(touches);
        responderStartRef.current = {
          mode: "pinch",
          pointX: 0,
          pointY: 0,
          centerX: center.x,
          centerY: center.y,
          distance: getTouchDistance(touches),
          scale: scale.value,
          translateX: translateX.value,
          translateY: translateY.value,
        };
        return;
      }

      if (touches.length === 1) {
        responderStartRef.current = {
          mode: "pan",
          pointX: touches[0].pageX,
          pointY: touches[0].pageY,
          centerX: 0,
          centerY: 0,
          distance: 0,
          scale: scale.value,
          translateX: translateX.value,
          translateY: translateY.value,
        };
        return;
      }

      responderStartRef.current.mode = null;
    },
    [scale, translateX, translateY],
  );

  const handleCropTouchStart = useCallback(
    (event) => {
      syncResponderStart(getTouches(event));
    },
    [syncResponderStart],
  );

  const handleCropTouchMove = useCallback(
    (event) => {
      const touches = getTouches(event);
      const start = responderStartRef.current;

      if (touches.length >= 2) {
        if (start.mode !== "pinch" || start.distance <= 0) {
          syncResponderStart(touches);
          return;
        }

        const center = getTouchCenter(touches);
        const nextScale = clamp(
          start.scale * (getTouchDistance(touches) / start.distance),
          MIN_SCALE,
          MAX_SCALE,
        );
        scale.value = nextScale;
        translateX.value = start.translateX + center.x - start.centerX;
        translateY.value = start.translateY + center.y - start.centerY;
        return;
      }

      if (touches.length === 1) {
        if (start.mode !== "pan") {
          syncResponderStart(touches);
          return;
        }

        translateX.value = start.translateX + touches[0].pageX - start.pointX;
        translateY.value = start.translateY + touches[0].pageY - start.pointY;
        return;
      }

      responderStartRef.current.mode = null;
    },
    [scale, syncResponderStart, translateX, translateY],
  );

  const handleCropTouchEnd = useCallback(
    (event) => {
      syncResponderStart(getTouches(event));
    },
    [syncResponderStart],
  );

  if (!imageUri) return null;

  const handleConfirm = async () => {
    try {
      const resultUri = await captureRef(viewRef, {
        format: "jpg",
        quality: 0.9,
        result: "tmpfile",
      });
      onConfirm(resultUri);
    } catch (error) {
      console.error("Crop failed", error);
      Alert.alert(
        t("warehouse.detail.cropFailedTitle", "裁剪失败"),
        t("warehouse.detail.retry", "请重试"),
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaView
          edges={["left", "right", "bottom"]}
          style={{ flex: 1, backgroundColor: "#000" }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingTop: Math.max(
                insets.top + HEADER_TOP_GAP,
                HEADER_MIN_TOP_PADDING,
              ),
              paddingHorizontal: HEADER_HORIZONTAL_PADDING,
              paddingBottom: HEADER_BOTTOM_PADDING,
              zIndex: 10,
            }}
          >
            <Bounceable onPress={onClose}>
              <Text style={{ color: "#FFF", fontSize: 18 }}>
                {t("common.cancel", "取消")}
              </Text>
            </Bounceable>
            <Text style={{ color: "#FFF", fontSize: 18, fontWeight: "600" }}>
              {t("warehouse.detail.freeCrop", "自由裁剪")}
            </Text>
            <Bounceable onPress={handleConfirm}>
              <Text style={{ color: "#FFF", fontSize: 18 }}>
                {t("common.done", "已完成")}
              </Text>
            </Bounceable>
          </View>

          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <GestureDetector gesture={composedGesture}>
              <Animated.View
                ref={viewRef}
                collapsable={false}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={handleCropTouchStart}
                onResponderMove={handleCropTouchMove}
                onResponderRelease={handleCropTouchEnd}
                onResponderTerminate={handleCropTouchEnd}
                onResponderTerminationRequest={() => false}
                onStartShouldSetResponder={() => true}
                style={{
                  width: cropSize,
                  height: cropSize,
                  overflow: "hidden",
                  backgroundColor: "#FFF",
                }}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    {
                      position: "absolute",
                      top: 0,
                      right: 0,
                      bottom: 0,
                      left: 0,
                      alignItems: "center",
                      justifyContent: "center",
                    },
                    animatedImageStyle,
                  ]}
                >
                  <Image
                    source={{ uri: imageUri }}
                    style={{
                      width: initialRenderSize.width,
                      height: initialRenderSize.height,
                    }}
                    resizeMode="contain"
                  />
                </Animated.View>
              </Animated.View>
            </GestureDetector>
            <Text style={{ color: "#999", marginTop: 20 }}>
              {t("warehouse.detail.cropInstruction", "单指拖动，双指缩放")}
            </Text>
          </View>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
};

export default ImageCropModal;
