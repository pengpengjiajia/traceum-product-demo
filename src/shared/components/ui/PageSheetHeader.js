/**
 * PageSheetHeader — pageSheet 模态顶栏
 *
 * 统一所有 pageSheet Modal 的头部样式：
 *   左侧关闭 | 中间标题/自定义内容 | 右侧操作（可选）
 *
 * Props:
 *   onClose       — 关闭回调
 *   title         — 中间标题文字（与 center 二选一）
 *   center        — 中间自定义内容 ReactNode（与 title 二选一）
 *   closeIcon     — 关闭按钮图标名（默认 'chevron-down'）
 *   closeLabel    — 关闭按钮文字（如 '取消'，与 closeIcon 二选一）
 *   right         — 右侧自定义 ReactNode
 *   rightLabel    — 右侧按钮文字（简写）
 *   rightOnPress  — 右侧按钮回调（简写）
 *   rightDisabled — 右侧按钮禁用
 *   rightStyle    — 右侧按钮额外样式
 *   backgroundColor — 头部背景色
 *   borderColor   — 底部分割线颜色（传 'none' 禁用）
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from './Bounceable';

export default function PageSheetHeader({
    onClose,
    title,
    center,
    closeIcon = 'chevron-down',
    closeLabel,
    right,
    rightLabel,
    rightOnPress,
    rightDisabled = false,
    rightStyle,
    backgroundColor,
    borderColor,
}) {
    const ac = useAdaptiveColors('schedule');
    const bg = backgroundColor || ac.modalBg || ac.pageBg;
    const border = borderColor === 'none' ? 'transparent' : (borderColor || (ac.isDark ? 'rgba(255,255,255,0.06)' : '#E5E5EA'));

    return (
        <View style={[st.header, { backgroundColor: bg, borderBottomColor: border }]}>
            {/* 左：关闭 */}
            <Bounceable onPress={onClose} contentStyle={st.closeBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                {closeLabel ? (
                    <Text style={[st.closeLabel, { color: ac.text3 }]}>{closeLabel}</Text>
                ) : (
                    <Ionicons name={closeIcon} size={28} color={ac.text3} />
                )}
            </Bounceable>

            {/* 中: 标题或自定义 */}
            {center || (title ? (
                <Text style={[st.title, { color: ac.text1 }]} numberOfLines={1}>{title}</Text>
            ) : (
                <View style={st.spacer} />
            ))}

            {/* 右: 自定义或按钮 */}
            {right || (rightLabel ? (
                <Bounceable
                    onPress={rightOnPress}
                    disabled={rightDisabled}
                    contentStyle={[st.rightBtn, { backgroundColor: ac.isDark ? '#FFF' : '#1C1C1E' }, rightStyle]}
                >
                    <Text style={[st.rightLabel, { color: ac.isDark ? '#000' : '#FFF', opacity: rightDisabled ? 0.4 : 1 }]}>
                        {rightLabel}
                    </Text>
                </Bounceable>
            ) : (
                <View style={st.closeBtn} />
            ))}
        </View>
    );
}

const st = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    closeBtn: {
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeLabel: {
        fontSize: 16,
    },
    title: {
        fontSize: 17,
        fontWeight: '600',
        flex: 1,
        textAlign: 'center',
    },
    spacer: {
        flex: 1,
    },
    rightBtn: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 16,
    },
    rightLabel: {
        fontSize: 15,
        fontWeight: '600',
    },
});
