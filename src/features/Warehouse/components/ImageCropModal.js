/**
 * ImageCropModal.js — 图片裁剪弹窗组件
 *
 * 从 AddItemScreen.js 提取。支持单指拖动 + 双指缩放的自由裁剪。
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  Modal,
  SafeAreaView,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { captureRef } from "react-native-view-shot";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";

const MIN_SCALE = 0.1;
const MAX_SCALE = 6;

const ImageCropModal = ({ visible, imageUri, onClose, onConfirm }) => {
  const { t } = useLanguage();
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
    () => Gesture.Simultaneous(panGesture, pinchGesture),
    [panGesture, pinchGesture],
  );

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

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
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000" }}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            padding: 16,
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
            <View
              ref={viewRef}
              collapsable={false}
              style={{
                width: cropSize,
                height: cropSize,
                overflow: "hidden",
                backgroundColor: "#FFF",
              }}
            >
              <Animated.Image
                source={{ uri: imageUri }}
                style={[
                  {
                    width: initialRenderSize.width,
                    height: initialRenderSize.height,
                    marginLeft: (cropSize - initialRenderSize.width) / 2,
                    marginTop: (cropSize - initialRenderSize.height) / 2,
                  },
                  animatedImageStyle,
                ]}
                resizeMode="contain"
              />
            </View>
          </GestureDetector>
          <Text style={{ color: "#999", marginTop: 20 }}>
            {t("warehouse.detail.cropInstruction", "单指拖动，双指缩放")}
          </Text>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default ImageCropModal;
