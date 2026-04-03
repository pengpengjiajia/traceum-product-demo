/**
 * GlassEditBar — 毛玻璃悬浮编辑栏
 *
 * 严格遵循 sys-ui-design 六层嵌套模型：
 *   ① 变换容器
 *   ② 第3层阴影（氛围光）
 *   ③ 第2层阴影（弥散光）
 *   ④ 第1层阴影（本影）
 *   ⑤ 内容层（overflow:hidden → BlurView + 颜色叠加 + Rim Light）
 *   ⑥ children（按钮组）
 *
 * 胶囊铁律：borderRadius = height / 2（完美半圆）
 * 阴影参数：shadowOffset {0,0}, baseOpacity 0.06, baseRadius 3
 */

import React, { useRef, useEffect } from 'react';
import { View, Platform, StyleSheet, Animated, Easing } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BAR_HEIGHT = 64;
const BAR_RADIUS = BAR_HEIGHT / 2; // 32 — 完美胶囊

const BASE_OPACITY = 0.06;
const BASE_RADIUS = 3;

const GlassEditBar = ({ children, bottom, style, isVisible = false }) => {
  const insets = useSafeAreaInsets();
  const defaultBottom = insets.bottom > 0 ? insets.bottom - 16 : 6;
  const finalBottom = bottom !== undefined ? bottom : defaultBottom;

  const translateY = useRef(new Animated.Value(200)).current;
  const activeAnim = useRef(null);

  useEffect(() => {
    // 中断当前占用中的动画（可中断铁律）
    if (activeAnim.current) activeAnim.current.stop();

    if (isVisible) {
      // 进入：spiring 物理曲线，自然弹入
      activeAnim.current = Animated.spring(translateY, {
        toValue: 0,
        damping: 28,
        stiffness: 280,
        mass: 1,
        useNativeDriver: true,
      });
    } else {
      // 退出：280ms 线性（进入时长的~65%），更果断
      activeAnim.current = Animated.timing(translateY, {
        toValue: 200,
        duration: 280,
        useNativeDriver: true,
      });
    }
    activeAnim.current.start();
  }, [isVisible]);

  return (
    // ② 第3层 · 氛围光
    <Animated.View 
      pointerEvents={isVisible ? 'auto' : 'none'}
      style={[
        styles.positionWrap,
        { bottom: finalBottom, transform: [{ translateY }] },
        styles.shadow3,
        style,
      ]}
    >
      {/* ③ 第2层 · 弥散光 */}
      <View style={styles.shadow2}>
        {/* ④ 第1层 · 本影 */}
        <View style={styles.shadow1}>
          {/* ⑤ 内容层 — overflow:hidden 裁切 BlurView */}
          <View style={styles.contentClip}>
            {/* 毛玻璃底 */}
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={25}
                tint="systemMaterialLight"
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            {/* 颜色叠加（Glass Wash） */}
            <View style={[StyleSheet.absoluteFill, styles.glassWash]} />

            {/* Inner Bevel 微倒角 */}
            <View style={[StyleSheet.absoluteFill, styles.innerBevel]} pointerEvents="none" />

            {/* ⑥ children — 按钮组 */}
            <View style={styles.buttonRow}>
              {children}
            </View>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  positionWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: BAR_HEIGHT,
    borderCurve: 'continuous',
  },
  // 三层弥散阴影 — 遵循 shadow-system.md 规范
  shadow3: {
    borderRadius: BAR_RADIUS,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.3,   // 0.018
    shadowRadius: BASE_RADIUS * 2.5,     // 7.5
    elevation: 6,
    overflow: 'visible',
    borderCurve: 'continuous',
  },
  shadow2: {
    flex: 1,
    borderRadius: BAR_RADIUS,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.4,   // 0.024
    shadowRadius: BASE_RADIUS * 1.2,     // 3.6
    overflow: 'visible',
    borderCurve: 'continuous',
  },
  shadow1: {
    flex: 1,
    borderRadius: BAR_RADIUS,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY,          // 0.06
    shadowRadius: BASE_RADIUS,            // 3
    overflow: 'visible',
    borderCurve: 'continuous',
  },
  contentClip: {
    flex: 1,
    borderRadius: BAR_RADIUS,
    overflow: 'hidden',
    borderCurve: 'continuous',
    // Rim Light — 边缘高光
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(150, 150, 150, 0.12)',
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
    // Android fallback
    ...Platform.select({
      android: {
        backgroundColor: 'rgba(255, 255, 255, 0.92)',
      },
    }),
  },
  glassWash: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  innerBevel: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: 'rgba(255, 255, 255, 0.7)',     // 受光面
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',        // 背光面
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderRadius: BAR_RADIUS,
  },
  buttonRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
});

// 导出复用常量供调用方使用
export const EDIT_BAR_BTN = { alignItems: 'center', paddingHorizontal: 16 };
export const EDIT_BAR_DIVIDER = { width: 1, height: 28, backgroundColor: 'rgba(0,0,0,0.08)' };
export const EDIT_BAR_TEXT = { fontSize: 12, fontWeight: '600', marginTop: 2 };

export default GlassEditBar;
