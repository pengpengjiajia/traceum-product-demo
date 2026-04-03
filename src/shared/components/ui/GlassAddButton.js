/**
 * GlassIconButton — 统一的毛玻璃风格图标按钮
 * 
 * 所有页面 Header 级别的圆形按钮统一使用此组件。
 * 风格：圆形毛玻璃背景 + 图标 + 弹性按压动画。
 * 
 * Props:
 *   onPress    — 点击回调
 *   icon       — Ionicons 图标名（默认 'add'）
 *   size       — 按钮尺寸（默认 36）
 *   iconSize   — 图标尺寸（默认 20）
 *   iconColor  — 图标颜色（默认 '#3C3C43'）
 *   style      — 外层容器样式覆盖
 *   active     — 激活态（高亮背景色）
 *   activeColor — 激活态背景色（默认 '#6366F1'）
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
import { useWallpaper } from '@shared/context/WallpaperContext';

const GlassIconButton = React.memo(({
    onPress,
    icon = 'add',
    size = 36,
    iconSize = 20,
    iconColor,
    style,
    active = false,
    activeColor = '#6366F1',
}) => {
    const { isWallpaperDark } = useWallpaper();
    const radius = size / 2;
    const defaultIconColor = isWallpaperDark ? '#E5E5EA' : '#3C3C43';
    const finalIconColor = iconColor || defaultIconColor;

    return (
        <Bounceable onPress={onPress} scaleTo={0.88} style={style}>
            {/* 外层：只负责阴影，overflow:visible */}
            <View style={[
                styles.shadowWrap,
                { width: size, height: size, borderRadius: radius },
                isWallpaperDark && !active && { shadowOpacity: 0.2 },
                active && { shadowOpacity: 0, elevation: 0 },
            ]}>
                {/* 内层：负责裁剪 BlurView，overflow:hidden */}
                <View style={[
                    styles.clipInner,
                    { width: size, height: size, borderRadius: radius },
                    isWallpaperDark && !active && { borderColor: 'rgba(255,255,255,0.15)' },
                    active && { backgroundColor: activeColor, borderColor: activeColor },
                ]}>
                    {!active && (
                        <>
                            <BlurView
                                tint={isWallpaperDark ? 'light' : 'default'}
                                intensity={isWallpaperDark ? 50 : 35}
                                style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
                            />
                            <View style={[
                                StyleSheet.absoluteFill,
                                { borderRadius: radius },
                                isWallpaperDark
                                    ? { backgroundColor: 'rgba(255,255,255,0.55)' }
                                    : { backgroundColor: 'rgba(255,255,255,0.15)' },
                            ]} />
                            {/* Inner Bevel 微倒角 — 与导航条一致 */}
                            <View style={[StyleSheet.absoluteFill, {
                                borderTopWidth: StyleSheet.hairlineWidth * 2,
                                borderTopColor: isWallpaperDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                                borderBottomWidth: StyleSheet.hairlineWidth,
                                borderBottomColor: isWallpaperDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                                borderLeftColor: 'transparent',
                                borderRightColor: 'transparent',
                            }]} pointerEvents="none" />
                        </>
                    )}
                    <Ionicons name={icon} size={iconSize} color={active ? '#FFF' : finalIconColor} />
                </View>
            </View>
        </Bounceable>
    );
});

GlassIconButton.displayName = 'GlassIconButton';

const styles = StyleSheet.create({
    // 外层：仅阴影，overflow:visible（阴影不能在 overflow:hidden 的容器里）
    shadowWrap: {
        shadowColor: '#1C1C1E',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    // 浅色 Rim Light 边框
    clipInner: {
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150, 150, 150, 0.12)',
    },
});

export default GlassIconButton;
