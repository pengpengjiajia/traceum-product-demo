/**
 * EnergyArcDetailScreen — 能量弧线全景页
 *
 * 对齐 SKILL §1 产品哲学：
 *   - 无 streak / 出勤率 / 红绿灯（不催促、不评判）
 *   - 零展示：无专注的天数直接隐藏
 *   - 颜色统一 RIVER_COLOR (#F5A623)
 *
 * 交互：
 *   - 长按拖拽 → 探索模式（连续游标 + 寄生珠卡片）
 *   - 双指捏合 → 14/30/90 天切换
 *   - 寄生珠点击 → 跳转 BioDetailScreen
 */

import React, { useMemo, useRef, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import TimeRiver from '@shared/components/charts/TimeRiver';
import GlassCard from '@shared/components/ui/GlassCard';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

const { width: SCREEN_W } = Dimensions.get('window');
const RIVER_COLOR = '#F5A623';

export default function EnergyArcDetailScreen({ route }) {
    const { streamDailyData = [], focusDailyData = [], focusEmaDailyData = [], moodDailyData = [], lifeTextureData = [], lifeTextureDetailedData = [] } = route.params || {};
    const insets = useSafeAreaInsets();
    const navigation = useNavigation();
    const ac = useAdaptiveColors('schedule');
    const styles = useMemo(() => getStyles(ac), [ac]);

    // ── ScrollView ref: 探索模式时锁定滚动 ──
    const scrollViewRef = useRef(null);
    const handleScrollLock = useCallback((locked) => {
        scrollViewRef.current?.setNativeProps({ scrollEnabled: !locked });
    }, []);

    // ── 寄生珠点击 → 跳转想法/日记详情 ──
    const handlePearlPress = useCallback((pearl) => {
        if (!pearl?.id) return;
        navigation?.navigate('BioDetail', {
            bioItem: { id: pearl.id, title: pearl.title, date: pearl.date, source: pearl.source },
            onSave: null,
            onDelete: null,
        });
    }, [navigation]);

    // ── 统计计算（仅日均 + 最高，无 streak/出勤率）──
    const stats = useMemo(() => {
        if (!focusDailyData || focusDailyData.length === 0) {
            return { avg: 0, max: 0, maxDate: '' };
        }

        const values = focusDailyData.map(d => d.minutes || 0);
        const activeDays = values.filter(v => v > 0).length;
        const total = values.reduce((a, b) => a + b, 0);
        const avg = activeDays > 0 ? Math.round(total / activeDays) : 0;
        const maxVal = Math.max(...values);
        const maxItem = focusDailyData.find(d => (d.minutes || 0) === maxVal);

        return {
            avg,
            max: maxVal,
            maxDate: maxItem?.date || '',
        };
    }, [focusDailyData]);

    // ── 近期列表（倒序，零展示：过滤掉 0 分钟的天）──
    const recentDays = useMemo(() => {
        return [...focusDailyData]
            .filter(d => (d.minutes || 0) > 0)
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
                ref={scrollViewRef}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ── 大图表 ── */}
                <GlassCard style={styles.chartCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <Ionicons name="pulse" size={15} color={RIVER_COLOR} style={{ marginRight: 6 }} />
                        <Text style={styles.chartTitle}>能量弧线全景</Text>
                    </View>
                    <Text style={styles.chartSubtitle}>长按并拖拽穿越时光，双指缩放切换跨度</Text>
                    <TimeRiver
                        weekNav={false}
                        days={30}
                        streamData={streamDailyData}
                        focusDailyData={focusDailyData}
                        moodDailyData={moodDailyData}
                        lifeTextureData={lifeTextureData}
                        textureDetailedData={lifeTextureDetailedData}
                        height={180}
                        compact={false}
                        onScrollLock={handleScrollLock}
                        onPearlPress={handlePearlPress}
                    />
                </GlassCard>

                {/* ── 统计卡片（仅日均 + 最高，无 streak/出勤率）── */}
                <View style={styles.statsRow}>
                    <StatCard
                        icon="time-outline"
                        iconColor={RIVER_COLOR}
                        label="日均专注"
                        value={formatMinutes(stats.avg)}
                        styles={styles}
                    />
                    <StatCard
                        icon="trending-up-outline"
                        iconColor={RIVER_COLOR}
                        label="最高记录"
                        value={formatMinutes(stats.max)}
                        sub={formatDate(stats.maxDate)}
                        styles={styles}
                    />
                </View>

                {/* ── 每日记录（零展示：只显示有专注的天）── */}
                {recentDays.length > 0 && (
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
                                            backgroundColor: RIVER_COLOR,
                                        }]} />
                                    </View>
                                    <Text style={styles.dayValue}>
                                        {formatMinutes(minutes)}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                )}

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
