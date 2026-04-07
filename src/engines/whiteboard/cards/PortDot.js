/**
 * PortDot — 白板卡片四向连接端口（共享组件）
 *
 * 所有白板卡片（想法/实体/目标/项目/行动）共用。
 * 编辑模式下渲染在卡片四边，可拖拽连线。
 */

import React, { useRef } from 'react';
import { View, PanResponder, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const PORT_VISUAL = 8;
const PORT_HIT = 30;
const CARD_H_DEFAULT = 90;

// 端口位置计算（相对于卡片左上角）
export const getPortPositions = (w, h = CARD_H_DEFAULT) => ({
    top: { x: w / 2, y: 0 },
    bottom: { x: w / 2, y: h },
    left: { x: 0, y: h / 2 },
    right: { x: w, y: h / 2 },
});

const PortDot = ({ cardId, side, cardX, cardY, portX, portY, onPortDragStart, onPortDragMove, onPortDragEnd, setScrollEnabled, zoomScaleRef }) => {
    const ac = useAdaptiveColors('thoughts');
    const absX = cardX + portX;
    const absY = cardY + portY;

    const posRef = useRef({ absX, absY });
    posRef.current = { absX, absY };

    const cbRef = useRef({ onPortDragStart, onPortDragMove, onPortDragEnd, setScrollEnabled, zoomScaleRef });
    cbRef.current = { onPortDragStart, onPortDragMove, onPortDragEnd, setScrollEnabled, zoomScaleRef };

    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                const { absX: ax, absY: ay } = posRef.current;
                cbRef.current.setScrollEnabled?.(false);
                cbRef.current.onPortDragStart?.(cardId, side, ax, ay);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            },
            onPanResponderMove: (_, gs) => {
                const { absX: ax, absY: ay } = posRef.current;
                const z = cbRef.current.zoomScaleRef?.current || 1;
                cbRef.current.onPortDragMove?.(ax + gs.dx / z, ay + gs.dy / z);
            },
            onPanResponderRelease: (_, gs) => {
                const { absX: ax, absY: ay } = posRef.current;
                const z = cbRef.current.zoomScaleRef?.current || 1;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.onPortDragEnd?.(ax + gs.dx / z, ay + gs.dy / z);
            },
            onPanResponderTerminate: () => {
                const { absX: ax, absY: ay } = posRef.current;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.onPortDragEnd?.(ax, ay);
            },
        })
    ).current;

    return (
        <View
            {...pan.panHandlers}
            style={[styles.portHit, {
                left: absX - PORT_HIT / 2,
                top: absY - PORT_HIT / 2,
            }]}
        >
            <View style={[styles.portDot, { borderColor: ac.cardBg, shadowColor: ac.shadow }]} />
        </View>
    );
};

const styles = StyleSheet.create({
    portHit: {
        position: 'absolute', width: PORT_HIT, height: PORT_HIT,
        alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    },
    portDot: {
        width: PORT_VISUAL, height: PORT_VISUAL, borderRadius: PORT_VISUAL / 2,
        backgroundColor: '#818CF8',
        borderWidth: 1.5,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15, shadowRadius: 2,
    },
});

export default PortDot;
