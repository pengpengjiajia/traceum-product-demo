/**
 * EnergyArcDetailScreen — 能量弧线详情页
 *
 * 展示：
 *   1. 大尺寸 30 天能量弧线图
 *   2. 统计卡片行：平均/最高/连续专注天数
 *   3. 每日专注时长列表
 */

import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import EnergyArc from '@shared/components/charts/EnergyArc';
import GlassCard from '@shared/components/ui/GlassCard';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const { width: SCREEN_W } = Dimensions.get('window');

export default function EnergyArcDetailScreen({ route }) {
    const { focusDailyData = [], focusEmaDailyData = [], moodDailyData = [] } = route.params || {};
    const insets = useSafeAreaInsets();
    const ac = useAdaptiveColors('schedule');
    const styles = useMemo(() => getStyles(ac), [ac]);

    // ── 统计计算 ──
    const stats = useMemo(() => {
        if (!focusDailyData || focusDailyData.length === 0) {
            return { avg: 0, max: 0, maxDate: '', streak: 0, totalDays: 0, activeDays: 0 };
        }

        const values = focusDailyData.map(d => d.minutes || 0);
        const total = values.reduce((a, b) => a + b, 0);
        const activeDays = values.filter(v => v > 0).length;
        const avg = activeDays > 0 ? Math.round(total / activeDays) : 0;
        const maxVal = Math.max(...values);
        const maxItem = focusDailyData.find(d => (d.minutes || 0) === maxVal);

        // 连续专注天数（从最近往回数）
        let streak = 0;
        const sorted = [...focusDailyData].sort((a, b) => b.date.localeCompare(a.date));
        for (const d of sorted) {
            if ((d.minutes || 0) > 0) streak++;
            else break;
        }

        return {
            avg,
            max: maxVal,
            maxDate: maxItem?.date || '',
            streak,
            totalDays: focusDailyData.length,
            activeDays,
        };
    }, [focusDailyData]);

    // ── 近期列表（倒序，最新在上） ──
    const recentDays = useMemo(() => {
        return [...focusDailyData]
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 30);
    }, [focusDailyData]);

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [, m, d] = dateStr.split('-');
        return `${parseInt(m)}月${parseInt(d)}日`;
    };

    const formatMinutes = (min) => {
        if (min >= 60) {
            const h = Math.floor(min / 60);
            const m = min % 60;
            return m > 0 ? `${h}h ${m}m` : `${h}h`;
        }
        return `${min}m`;
    };

    return (
        <View style={[styles.container, { paddingBottom: insets.bottom }]}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ── 大图表 ── */}
                <GlassCard style={styles.chartCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <Ionicons name="pulse" size={15} color="#007AFF" style={{ marginRight: 6 }} />
                        <Text style={styles.chartTitle}>近 30 天能量弧线</Text>
                    </View>
                    <Text style={styles.chartSubtitle}>实线 = 每日专注 · 虚线 = EMA 基线（能力地板）</Text>
                    <EnergyArc
                        focusDailyData={focusDailyData}
                        focusEmaDailyData={focusEmaDailyData}
                        moodDailyData={moodDailyData}
                        color="#007AFF"
                        days={30}
                        height={180}
                        showYAxis={true}
                    />
                </GlassCard>

                {/* ── 统计卡片 ── */}
                <View style={styles.statsRow}>
                    <StatCard
                        icon="time-outline"
                        iconColor="#007AFF"
                        label="日均专注"
                        value={formatMinutes(stats.avg)}
                        styles={styles}
                    />
                    <StatCard
                        icon="trending-up-outline"
                        iconColor="#FF9500"
                        label="最高记录"
                        value={formatMinutes(stats.max)}
                        sub={formatDate(stats.maxDate)}
                        styles={styles}
                    />
                    <StatCard
                        icon="flame-outline"
                        iconColor="#FF3B30"
                        label="连续天数"
                        value={`${stats.streak}天`}
                        styles={styles}
                    />
                </View>

                {/* ── 活跃概要 ── */}
                <GlassCard style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryValue}>{stats.activeDays}</Text>
                            <Text style={styles.summaryLabel}>活跃天</Text>
                        </View>
                        <View style={[styles.summaryDivider]} />
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryValue}>{stats.totalDays}</Text>
                            <Text style={styles.summaryLabel}>总天数</Text>
                        </View>
                        <View style={[styles.summaryDivider]} />
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryValue}>
                                {stats.totalDays > 0 ? Math.round((stats.activeDays / stats.totalDays) * 100) : 0}%
                            </Text>
                            <Text style={styles.summaryLabel}>出勤率</Text>
                        </View>
                    </View>
                </GlassCard>

                {/* ── 每日记录 ── */}
                <View style={styles.listSection}>
                    <Text style={styles.listTitle}>每日记录</Text>
                    {recentDays.map((day) => {
                        const minutes = day.minutes || 0;
                        const barWidth = stats.max > 0 ? (minutes / stats.max) * 100 : 0;
                        return (
                            <View key={day.date} style={styles.dayRow}>
                                <Text style={styles.dayDate}>{formatDate(day.date)}</Text>
                                <View style={styles.dayBarBg}>
                                    <View style={[styles.dayBarFill, {
                                        width: `${Math.max(barWidth, 2)}%`,
                                        backgroundColor: minutes > 0 ? '#007AFF' : '#E5E5EA',
                                    }]} />
                                </View>
                                <Text style={[styles.dayValue, minutes === 0 && { color: '#C7C7CC' }]}>
                                    {minutes > 0 ? formatMinutes(minutes) : '—'}
                                </Text>
                            </View>
                        );
                    })}
                </View>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

// ── 统计卡片组件 ──
const StatCard = ({ icon, iconColor, label, value, sub, styles }) => (
    <GlassCard style={styles.statCard}>
        <Ionicons name={icon} size={18} color={iconColor} style={{ marginBottom: 6 }} />
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
        {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </GlassCard>
);

const getStyles = (ac) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: ac.pageBg,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    chartCard: {
        marginBottom: 12,
    },
    chartTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: ac.text1,
    },
    chartSubtitle: {
        fontSize: 11,
        color: ac.text3,
        marginBottom: 12,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 12,
    },
    statCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 8,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '800',
        color: ac.text1,
        letterSpacing: -0.5,
    },
    statLabel: {
        fontSize: 10,
        color: ac.text3,
        fontWeight: '600',
        marginTop: 2,
    },
    statSub: {
        fontSize: 9,
        color: ac.text3,
        marginTop: 2,
    },
    summaryCard: {
        marginBottom: 16,
    },
    summaryRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    summaryItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 4,
    },
    summaryValue: {
        fontSize: 22,
        fontWeight: '800',
        color: ac.text1,
        letterSpacing: -0.5,
    },
    summaryLabel: {
        fontSize: 11,
        color: ac.text3,
        fontWeight: '500',
        marginTop: 2,
    },
    summaryDivider: {
        width: StyleSheet.hairlineWidth,
        height: 28,
        backgroundColor: ac.isDark ? '#48484A' : '#D1D1D6',
    },
    listSection: {
        marginTop: 4,
    },
    listTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: ac.text3,
        letterSpacing: 0.5,
        marginBottom: 10,
        paddingHorizontal: 4,
    },
    dayRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
    },
    dayDate: {
        width: 60,
        fontSize: 13,
        color: ac.text2,
        fontWeight: '500',
    },
    dayBarBg: {
        flex: 1,
        height: 4,
        borderRadius: 2,
        backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)',
        marginHorizontal: 10,
    },
    dayBarFill: {
        height: '100%',
        borderRadius: 2,
    },
    dayValue: {
        width: 48,
        textAlign: 'right',
        fontSize: 13,
        fontWeight: '600',
        color: ac.text1,
        fontVariant: ['tabular-nums'],
    },
});
