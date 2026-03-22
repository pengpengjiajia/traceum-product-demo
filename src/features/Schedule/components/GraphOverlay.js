/**
 * GraphOverlay — 下拉呼出的全屏关系图谱覆盖层
 *
 * ⚠️ 跟手交互核心组件，勿修改以下行为（见 _agents/workflows/gesture-principles.md）：
 * - peekAnim.interpolate 驱动 translateY（跟手定位）
 * - visible && <GraphView> 条件渲染（防 WebView 拦截触摸）
 * - pointerEvents={visible ? 'auto' : 'none'}
 * - useNativeDriver: false（因为 DaseinView 用 setValue）
 */

import React, { useContext } from 'react';
import {
    View, TouchableOpacity, StyleSheet,
    Animated, Dimensions, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import GraphView from '@shared/components/charts/GraphView';
import { WallpaperContext } from '@shared/context/WallpaperContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const GraphOverlay = ({
    visible,
    peekAnim,
    onClose,
    graphData = { nodes: [], links: [] },
    onNodePress,
}) => {
    const insets = useSafeAreaInsets();
    const ctx = useContext(WallpaperContext);
    const graphWallpaperUri = ctx?.graphWallpaperUri;
    const glassIntensity = ctx?.glassIntensity ?? 75;

    // 不可见且 peekAnim 为 0 时不渲染
    // 使用 peekAnim 驱动位置：0 = 完全隐藏在顶部, SCREEN_HEIGHT = 完全可见
    const handleClose = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClose?.();
    };

    return (
        <Animated.View
            style={[
                s.overlay,
                {
                    top: -insets.top,
                    bottom: 0,
                    left: 0,
                    right: 0,
                    transform: [{
                        translateY: peekAnim.interpolate({
                            inputRange: [0, SCREEN_HEIGHT],
                            outputRange: [-SCREEN_HEIGHT, 0],
                            extrapolate: 'clamp',
                        }),
                    }],
                },
            ]}
            pointerEvents={visible ? 'auto' : 'none'}
        >
            {/* 默认背景：确保下拉预览时可见 */}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: '#F7F8FC' }]} />
            {/* 壁纸背景层 */}
            {graphWallpaperUri && (
                <>
                    <Image
                        source={{ uri: graphWallpaperUri }}
                        style={[StyleSheet.absoluteFill, { resizeMode: 'cover' }]}
                    />
                    <BlurView
                        intensity={glassIntensity}
                        tint="light"
                        style={StyleSheet.absoluteFill}
                    />
                </>
            )}

            {/* 图谱填满整个屏幕 — 仅 visible 时渲染，避免 WebView 拦截触摸 */}
            <View style={{ flex: 1 }}>
                {visible && (
                    <GraphView
                        nodes={graphData.nodes}
                        links={graphData.links}
                        onNodePress={onNodePress}
                        transparentBg={!!graphWallpaperUri}
                    />
                )}
            </View>

            {/* 浮动关闭按钮 */}
            {visible && (
                <TouchableOpacity
                    onPress={handleClose}
                    style={[s.closeBtn, { top: insets.top + 8, right: 16 }]}
                >
                    <Ionicons name="chevron-up" size={18} color="#6B7280" />
                </TouchableOpacity>
            )}
        </Animated.View>
    );
};

const s = StyleSheet.create({
    overlay: {
        position: 'absolute',
        zIndex: 100,
    },
    closeBtn: {
        position: 'absolute',
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(237, 237, 239, 0.85)',
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default GraphOverlay;
