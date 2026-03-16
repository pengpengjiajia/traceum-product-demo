/**
 * DurationPickerModal — 打卡完成度选择器（暗黑精致风）
 * 
 * 从 DaseinView.js 提取，负责：
 * - 显示实际投入时间的滑块选择器
 * - 触觉反馈的拖拽交互
 * - 确认后保存 FocusSession
 */

import React, { useState, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import * as Haptics from 'expo-haptics';
import { saveFocusSession } from '@shared/database';
import { durationStyles } from './DaseinView.styles';

const DurationPickerModal = React.memo(({
    visible,
    pendingCheckIn,
    onClose,         // skip/dismiss
    onComplete,      // after confirm
}) => {
    const [selectedMinutes, setSelectedMinutes] = useState(0);
    const sliderTrackRef = useRef(null);
    const durationSliderWidth = useRef(0);
    const durationSliderLeft = useRef(0);
    const lastSliderValue = useRef(0);

    // 当弹窗显示时，重新设为计划时长
    React.useEffect(() => {
        if (visible && pendingCheckIn?.plannedMinutes) {
            setSelectedMinutes(pendingCheckIn.plannedMinutes);
            lastSliderValue.current = 0;
        }
    }, [visible, pendingCheckIn]);

    const handleConfirm = useCallback(async () => {
        if (pendingCheckIn && selectedMinutes > 0) {
            await saveFocusSession(
                pendingCheckIn.planId,
                selectedMinutes * 60,
                null,
                'checkin',
                null,
                pendingCheckIn.dateStr,
            );
        }
        onComplete?.();
    }, [pendingCheckIn, selectedMinutes, onComplete]);

    const handleSliderEvent = useCallback((evt) => {
        if (!durationSliderWidth.current || !pendingCheckIn) return;
        const x = evt.nativeEvent.pageX - durationSliderLeft.current;
        const maxMin = Math.max(pendingCheckIn.plannedMinutes, 30);
        const ratio = Math.max(0, Math.min(1, x / durationSliderWidth.current));
        const finalMins = Math.max(1, Math.round(ratio * maxMin));
        if (finalMins !== lastSliderValue.current) {
            lastSliderValue.current = finalMins;
            Haptics.selectionAsync();
            setSelectedMinutes(finalMins);
        }
    }, [pendingCheckIn]);

    const fillPercent = pendingCheckIn?.plannedMinutes > 0
        ? `${Math.min((selectedMinutes / Math.max(pendingCheckIn.plannedMinutes, 30)) * 100, 100)}%`
        : '0%';

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={durationStyles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <TouchableOpacity activeOpacity={1} style={durationStyles.sheet}>
                    <View style={durationStyles.handle} />

                    <Text style={durationStyles.label}>实际投入</Text>
                    <View style={durationStyles.valueRow}>
                        <Text style={durationStyles.valueNum}>{selectedMinutes}</Text>
                        <Text style={durationStyles.valueUnit}>分钟</Text>
                    </View>

                    <View
                        ref={sliderTrackRef}
                        style={durationStyles.sliderContainer}
                        onLayout={() => {
                            if (sliderTrackRef.current) {
                                requestAnimationFrame(() => {
                                    sliderTrackRef.current?.measure((fx, fy, w, h, px, py) => {
                                        durationSliderWidth.current = w;
                                        durationSliderLeft.current = px;
                                    });
                                });
                            }
                        }}
                        onStartShouldSetResponder={() => true}
                        onMoveShouldSetResponder={() => true}
                        onResponderGrant={handleSliderEvent}
                        onResponderMove={handleSliderEvent}
                    >
                        <View style={durationStyles.sliderTrackBg} />
                        <View style={[durationStyles.sliderFill, { width: fillPercent }]} />
                        <View style={[durationStyles.sliderThumb, { left: fillPercent }]} />
                    </View>

                    <TouchableOpacity style={durationStyles.confirmBtn} onPress={handleConfirm}>
                        <Text style={durationStyles.confirmBtnText}>记录</Text>
                    </TouchableOpacity>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
});

DurationPickerModal.displayName = 'DurationPickerModal';

export default DurationPickerModal;
