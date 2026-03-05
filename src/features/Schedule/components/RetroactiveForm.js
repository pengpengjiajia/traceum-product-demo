/**
 * RetroactiveForm.js
 * 
 * 专注计时器 — 补录表单组件（双卡片式时间选择）
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pad2 } from './FocusWheelPicker';

const RetroactiveForm = ({ retroStart, retroEnd, onChangeStart, onChangeEnd, themeColor }) => {

    const diffMs = retroEnd.getTime() - retroStart.getTime();
    const diffMinutes = Math.max(0, Math.round(diffMs / 60000));

    const adjustTime = (target, field, delta) => {
        const setter = target === 'start' ? onChangeStart : onChangeEnd;
        const d = new Date(target === 'start' ? retroStart : retroEnd);
        if (field === 'hour') d.setHours(d.getHours() + delta);
        else d.setMinutes(d.getMinutes() + delta * 5);
        setter(d);
    };

    const adjustDay = (delta) => {
        const ds = new Date(retroStart);
        ds.setDate(ds.getDate() + delta);
        onChangeStart(ds);
        const de = new Date(retroEnd);
        de.setDate(de.getDate() + delta);
        onChangeEnd(de);
    };

    const formatDateLabel = (d) => {
        const today = new Date();
        const isToday = d.toDateString() === today.toDateString();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const isYesterday = d.toDateString() === yesterday.toDateString();
        const month = d.getMonth() + 1;
        const day = d.getDate();
        if (isToday) return `今天 ${month}/${day}`;
        if (isYesterday) return `昨天 ${month}/${day}`;
        return `${month}月${day}日`;
    };

    const TimeCard = ({ label, date, target }) => (
        <View style={retroStyles.card}>
            <Text style={retroStyles.cardLabel}>{label}</Text>
            <View style={retroStyles.timeRow}>
                {/* 小时 */}
                <View style={retroStyles.timeUnit}>
                    <TouchableOpacity onPress={() => adjustTime(target, 'hour', 1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-up" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                    <Text style={retroStyles.timeDigit}>{pad2(date.getHours())}</Text>
                    <TouchableOpacity onPress={() => adjustTime(target, 'hour', -1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                </View>
                <Text style={retroStyles.colon}>:</Text>
                {/* 分钟 */}
                <View style={retroStyles.timeUnit}>
                    <TouchableOpacity onPress={() => adjustTime(target, 'minute', 1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-up" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                    <Text style={retroStyles.timeDigit}>{pad2(Math.round(date.getMinutes() / 5) * 5)}</Text>
                    <TouchableOpacity onPress={() => adjustTime(target, 'minute', -1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={retroStyles.container}>
            {/* 日期切换 */}
            <View style={retroStyles.dateRow}>
                <TouchableOpacity style={retroStyles.dateArrow} onPress={() => adjustDay(-1)}>
                    <Ionicons name="chevron-back" size={16} color="rgba(255,255,255,0.5)" />
                </TouchableOpacity>
                <Text style={retroStyles.dateLabel}>{formatDateLabel(retroStart)}</Text>
                <TouchableOpacity style={retroStyles.dateArrow} onPress={() => adjustDay(1)}>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.5)" />
                </TouchableOpacity>
            </View>

            {/* 双卡片时间选择 */}
            <View style={retroStyles.cardsRow}>
                <TimeCard label="开始" date={retroStart} target="start" />
                <View style={retroStyles.arrowCenter}>
                    <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.25)" />
                </View>
                <TimeCard label="结束" date={retroEnd} target="end" />
            </View>

            {/* 时长显示 */}
            <View style={retroStyles.durationRow}>
                <Text style={retroStyles.durationLabel}>专注时长</Text>
                <Text style={[retroStyles.durationValue, { color: diffMinutes > 0 ? themeColor : '#FF3B30' }]}>
                    {diffMinutes > 0 ? `${diffMinutes} 分钟` : '时间无效'}
                </Text>
            </View>
        </View>
    );
};

const retroStyles = StyleSheet.create({
    container: {
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    dateArrow: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dateLabel: {
        fontSize: 15,
        color: '#FFFFFF',
        fontWeight: '600',
        marginHorizontal: 16,
        minWidth: 100,
        textAlign: 'center',
    },
    cardsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    card: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    cardLabel: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.4)',
        fontWeight: '500',
        marginBottom: 6,
        letterSpacing: 0.5,
    },
    timeRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    timeUnit: {
        alignItems: 'center',
    },
    arrowBtn: {
        width: 36,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    timeDigit: {
        fontSize: 32,
        fontWeight: '300',
        color: '#FFFFFF',
        fontVariant: ['tabular-nums'],
        minWidth: 48,
        textAlign: 'center',
    },
    colon: {
        fontSize: 28,
        fontWeight: '300',
        color: 'rgba(255,255,255,0.3)',
        marginHorizontal: 2,
    },
    arrowCenter: {
        paddingHorizontal: 2,
        paddingTop: 18,
    },
    durationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.1)',
        marginTop: 10,
    },
    durationLabel: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.4)',
    },
    durationValue: {
        fontSize: 18,
        fontWeight: '700',
    },
});

export default RetroactiveForm;
