/**
 * ImageCropModal.js — 图片裁剪弹窗组件
 *
 * 从 AddItemScreen.js 提取。支持单指拖动 + 双指缩放的自由裁剪。
 */

import React, { useState, useEffect } from 'react';
import {
    View, Text, Modal, Image, Animated,
    PanResponder, SafeAreaView, Alert, Dimensions,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';
import Bounceable from '@shared/components/ui/Bounceable';

const ImageCropModal = ({ visible, imageUri, onClose, onConfirm }) => {
    const screenWidth = Dimensions.get('window').width;
    const cropSize = screenWidth;

    const viewRef = React.useRef();
    const scale = React.useRef(new Animated.Value(1)).current;
    const translateX = React.useRef(new Animated.Value(0)).current;
    const translateY = React.useRef(new Animated.Value(0)).current;

    const gestureValues = React.useRef({
        scale: 1, lastScale: 1,
        x: 0, y: 0, lastX: 0, lastY: 0,
        initialDistance: 0,
    });

    const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
    const [initialRenderSize, setInitialRenderSize] = useState({
        width: cropSize, height: cropSize,
    });

    useEffect(() => {
        if (imageUri) {
            Image.getSize(imageUri, (w, h) => {
                setImageSize({ width: w, height: h });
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

                scale.setValue(1);
                translateX.setValue(0);
                translateY.setValue(0);
                gestureValues.current = {
                    scale: 1, lastScale: 1,
                    x: 0, y: 0, lastX: 0, lastY: 0,
                    initialDistance: 0,
                };
            });
        }
    }, [imageUri]);

    const calcDistance = (x1, y1, x2, y2) => {
        const dx = x1 - x2;
        const dy = y1 - y2;
        return Math.sqrt(dx * dx + dy * dy);
    };

    const panResponder = React.useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (evt) => {
                if (evt.nativeEvent.touches.length === 2) {
                    const t1 = evt.nativeEvent.touches[0];
                    const t2 = evt.nativeEvent.touches[1];
                    gestureValues.current.initialDistance = calcDistance(
                        t1.pageX, t1.pageY, t2.pageX, t2.pageY,
                    );
                }
            },
            onPanResponderMove: (evt, gestureState) => {
                if (evt.nativeEvent.touches.length === 1) {
                    const newX = gestureValues.current.lastX + gestureState.dx;
                    const newY = gestureValues.current.lastY + gestureState.dy;
                    gestureValues.current.x = newX;
                    gestureValues.current.y = newY;
                    translateX.setValue(newX);
                    translateY.setValue(newY);
                } else if (evt.nativeEvent.touches.length === 2) {
                    const t1 = evt.nativeEvent.touches[0];
                    const t2 = evt.nativeEvent.touches[1];
                    const dist = calcDistance(t1.pageX, t1.pageY, t2.pageX, t2.pageY);
                    if (gestureValues.current.initialDistance > 0) {
                        const factor = dist / gestureValues.current.initialDistance;
                        const newScale = gestureValues.current.lastScale * factor;
                        const constrainedScale = Math.max(0.1, newScale);
                        gestureValues.current.scale = constrainedScale;
                        scale.setValue(constrainedScale);
                    }
                }
            },
            onPanResponderRelease: (evt) => {
                if (evt.nativeEvent.touches.length === 0) {
                    gestureValues.current.lastX = gestureValues.current.x;
                    gestureValues.current.lastY = gestureValues.current.y;
                    gestureValues.current.lastScale = gestureValues.current.scale;
                }
            },
            onPanResponderTerminate: () => { },
        }),
    ).current;

    if (!imageUri) return null;

    const handleConfirm = async () => {
        try {
            const resultUri = await captureRef(viewRef, {
                format: 'jpg', quality: 0.9, result: 'tmpfile',
            });
            onConfirm(resultUri);
        } catch (error) {
            console.error('Crop failed', error);
            Alert.alert('裁剪失败', '请重试');
        }
    };

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 16, zIndex: 10 }}>
                    <Bounceable onPress={onClose}>
                        <Text style={{ color: '#FFF', fontSize: 18 }}>取消</Text>
                    </Bounceable>
                    <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold' }}>自由裁剪</Text>
                    <Bounceable onPress={handleConfirm}>
                        <Text style={{ color: '#1C1C1E', fontSize: 18 }}>完成</Text>
                    </Bounceable>
                </View>

                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <View
                        ref={viewRef}
                        style={{ width: cropSize, height: cropSize, overflow: 'hidden', backgroundColor: '#FFF' }}
                        {...panResponder.panHandlers}
                    >
                        <Animated.Image
                            source={{ uri: imageUri }}
                            style={{
                                width: initialRenderSize.width,
                                height: initialRenderSize.height,
                                marginLeft: (cropSize - initialRenderSize.width) / 2,
                                marginTop: (cropSize - initialRenderSize.height) / 2,
                                transform: [
                                    { translateX: translateX },
                                    { translateY: translateY },
                                    { scale: scale },
                                ],
                            }}
                            resizeMode="contain"
                        />
                    </View>
                    <Text style={{ color: '#999', marginTop: 20 }}>单指拖动，双指缩放</Text>
                </View>
            </SafeAreaView>
        </Modal>
    );
};

export default ImageCropModal;
