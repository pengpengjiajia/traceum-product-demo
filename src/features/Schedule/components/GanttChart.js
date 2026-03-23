/**
 * GanttChart — 规划全景甘特图视角
 *
 * 纯 RN 实现，无第三方依赖。
 * 左侧固定标签列 + 右侧可水平滚动时间轴。
 * 遵循 sys-ui-design 骨架 + 灵魂色规范。
 */

import React, { useMemo, useRef } from 'react';
import {
    View, Text, ScrollView, StyleSheet, Dimensions,
    LayoutAnimation, UIManager, Platform,
} from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

if (Platform.OS === 'android') {
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const SCREEN_W = Dimensions.get('window').width;
const LABEL_W = 130;        // 左侧标签列宽度
const ROW_H = 36;            // 每行高度
const HEADER_H = 40;         // 月份标题行高度
const DAY_W = 4;             // 每天像素宽度
const BAR_H = 14;            // 甘特条高度
const BAR_RADIUS = 4;        // 甘特条圆角
const INDENT = 16;           // 缩进像素

/**
 * 解析 YYYY-MM-DD 字符串为 Date 对象（返回 local 日期）
 */
const parseDate = (str) => {
    if (!str) return null;
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
};

/**
 * 两个 Date 之间的天数差
 */
const diffDays = (a, b) => Math.round((b - a) / 86400000);

/**
 * 格式化月份标签
 */
const MONTH_LABELS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

/**
 * 将 goalGroups 扁平化为甘特图行
 */
const flattenRows = (goalGroups) => {
    const rows = [];
    goalGroups.forEach(({ goal, color, stages, looseChildren }) => {
        // 目标行
        rows.push({
            id: goal.id, type: 'goal', label: goal.title, color,
            indent: 0, start: goal.start_date, end: goal.end_date,
            plan: goal, planType: 'goal',
        });
        // 阶段 + 项目 + 行动
        stages.forEach((stage, si) => {
            rows.push({
                id: stage.id, type: 'stage',
                label: `阶段 ${String(si + 1).padStart(2, '0')}: ${stage.title}`,
                color, indent: 1,
                start: stage.start_date, end: stage.end_date,
                plan: stage, planType: 'stage',
            });
            stage.projects.forEach(proj => {
                rows.push({
                    id: proj.id, type: 'project', label: proj.title, color,
                    indent: 2, start: proj.start_date, end: proj.end_date,
                    plan: proj, planType: 'project',
                });
            });
            stage.actions.forEach(action => {
                rows.push({
                    id: action.id, type: 'action', label: action.title, color,
                    indent: 3, start: action.start_date, end: action.end_date,
                    plan: action, planType: 'habit',
                });
            });
        });
        // 游离子节点
        looseChildren.forEach(child => {
            rows.push({
                id: child.item.id,
                type: child.type === 'project' ? 'project' : 'action',
                label: child.item.title,
                color,
                indent: child.type === 'project' ? 2 : 3,
                start: child.item.start_date,
                end: child.item.end_date,
                plan: child.item,
                planType: child.type === 'project' ? 'project' : 'habit',
            });
        });
    });
    return rows;
};

const GanttChart = ({ goalGroups, onOpenPlanDetail }) => {
    const ac = useAdaptiveColors('schedule');
    const g = useMemo(() => getStyles(ac), [ac]);
    const timelineRef = useRef(null);
    const today = useMemo(() => new Date().toISOString().split('T')[0], []);
    const todayDate = useMemo(() => parseDate(today), [today]);

    // 扁平化行数据
    const rows = useMemo(() => flattenRows(goalGroups), [goalGroups]);

    // 计算时间范围
    const { rangeStart, rangeEnd, totalDays } = useMemo(() => {
        let minDate = null;
        let maxDate = null;
        rows.forEach(r => {
            const s = parseDate(r.start);
            const e = parseDate(r.end);
            if (s && (!minDate || s < minDate)) minDate = s;
            if (e && (!maxDate || e > maxDate)) maxDate = e;
        });
        // 默认：当天前后 3 个月
        if (!minDate) minDate = new Date(todayDate.getFullYear(), todayDate.getMonth() - 3, 1);
        if (!maxDate) maxDate = new Date(todayDate.getFullYear(), todayDate.getMonth() + 4, 0);
        // 确保 today 在范围内
        if (todayDate < minDate) minDate = new Date(todayDate.getFullYear(), todayDate.getMonth() - 1, 1);
        if (todayDate > maxDate) maxDate = new Date(todayDate.getFullYear(), todayDate.getMonth() + 2, 0);
        // 扩展前后各 1 个月
        const rs = new Date(minDate.getFullYear(), minDate.getMonth() - 1, 1);
        const re = new Date(maxDate.getFullYear(), maxDate.getMonth() + 2, 0);
        return { rangeStart: rs, rangeEnd: re, totalDays: diffDays(rs, re) + 1 };
    }, [rows, todayDate]);

    const timelineW = totalDays * DAY_W;
    const todayOffset = diffDays(rangeStart, todayDate) * DAY_W;

    // 计算月份标记
    const monthMarkers = useMemo(() => {
        const markers = [];
        let cur = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);
        while (cur <= rangeEnd) {
            const offset = diffDays(rangeStart, cur) * DAY_W;
            const daysInMonth = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
            markers.push({
                label: `${cur.getFullYear()}.${MONTH_LABELS[cur.getMonth()]}`,
                offset,
                width: daysInMonth * DAY_W,
            });
            cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
        }
        return markers;
    }, [rangeStart, rangeEnd]);

    // 初始滚动到今天附近
    const onTimelineLayout = () => {
        const scrollTo = Math.max(0, todayOffset - (SCREEN_W - LABEL_W) / 2);
        timelineRef.current?.scrollTo({ x: scrollTo, animated: false });
    };

    const renderBarRow = (row) => {
        const start = parseDate(row.start);
        const end = parseDate(row.end);

        if (!start && !end) {
            // 无日期 → 今天位置小圆点
            return (
                <View key={row.id} style={[g.barRow, { height: ROW_H }]}>
                    <View style={[g.dot, {
                        left: todayOffset - 3,
                        backgroundColor: row.color + '60',
                    }]} />
                </View>
            );
        }

        const barStart = start ? diffDays(rangeStart, start) * DAY_W : todayOffset;
        const barEnd = end ? diffDays(rangeStart, end) * DAY_W : barStart + 30 * DAY_W; // 默认 30 天
        const barW = Math.max(barEnd - barStart, 6); // 最小 6px

        let bgColor, opacity;
        switch (row.type) {
            case 'goal':
                bgColor = row.color;
                opacity = 0.85;
                break;
            case 'stage':
                bgColor = row.color;
                opacity = 0.45;
                break;
            case 'project':
                bgColor = row.color;
                opacity = 0.65;
                break;
            default: // action
                bgColor = row.color;
                opacity = 0.35;
                break;
        }

        return (
            <View key={row.id} style={[g.barRow, { height: ROW_H }]}>
                <View style={[g.bar, {
                    left: barStart,
                    width: barW,
                    backgroundColor: bgColor,
                    opacity,
                    height: row.type === 'goal' ? BAR_H + 4 : BAR_H,
                    borderRadius: BAR_RADIUS,
                }]} />
            </View>
        );
    };

    if (rows.length === 0) {
        return (
            <View style={g.emptyWrap}>
                <Text style={g.emptyText}>暂无目标数据</Text>
            </View>
        );
    }

    return (
        <View style={g.container}>
            {/* ── 左侧标签列 + 右侧时间轴并排 ── */}
            <View style={g.body}>
                {/* 左侧固定标签列 */}
                <View style={g.labelCol}>
                    {/* 月份头部占位 */}
                    <View style={[g.labelHeaderPlaceholder, { height: HEADER_H }]} />
                    {/* 行标签 */}
                    {rows.map(row => (
                        <Bounceable
                            key={row.id}
                            onPress={() => onOpenPlanDetail?.(row.plan, row.planType)}
                            scaleTo={0.97}
                            contentStyle={[g.labelRow, { height: ROW_H, paddingLeft: 8 + row.indent * INDENT }]}
                        >
                            {row.type === 'goal' && (
                                <View style={[g.goalDot, { backgroundColor: row.color }]} />
                            )}
                            <Text
                                style={[
                                    g.labelText,
                                    row.type === 'goal' && g.goalLabel,
                                    row.type === 'stage' && g.stageLabel,
                                ]}
                                numberOfLines={1}
                            >
                                {row.label}
                            </Text>
                        </Bounceable>
                    ))}
                </View>

                {/* 右侧可横滑时间轴 */}
                <ScrollView
                    ref={timelineRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={g.timelineScroll}
                    onLayout={onTimelineLayout}
                    bounces={false}
                >
                    <View style={[g.timeline, { width: timelineW }]}>
                        {/* ── 月份标题行 ── */}
                        <View style={[g.monthRow, { height: HEADER_H }]}>
                            {monthMarkers.map((m, i) => (
                                <View key={i} style={[g.monthCell, { left: m.offset, width: m.width }]}>
                                    <Text style={g.monthText}>{m.label}</Text>
                                    <View style={g.monthDivider} />
                                </View>
                            ))}
                        </View>

                        {/* ── 甘特条行 ── */}
                        {rows.map(renderBarRow)}

                        {/* ── 今日竖线 ── */}
                        <View style={[g.todayLine, {
                            left: todayOffset,
                            height: HEADER_H + rows.length * ROW_H,
                        }]} />
                    </View>
                </ScrollView>
            </View>
        </View>
    );
};

const getStyles = (ac) => StyleSheet.create({
    container: {
        flex: 1,
    },
    body: {
        flexDirection: 'row',
        flex: 1,
    },

    // ── 左侧标签列 ──
    labelCol: {
        width: LABEL_W,
        backgroundColor: ac.pageBg,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: ac.cardBorder,
    },
    labelHeaderPlaceholder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    goalDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
    labelText: {
        fontSize: 11,
        color: ac.text1,
        flex: 1,
    },
    goalLabel: {
        fontWeight: '700',
        fontSize: 12,
        color: ac.text1,
    },
    stageLabel: {
        fontWeight: '600',
        color: ac.text2,
        fontSize: 10,
    },

    // ── 右侧时间轴 ──
    timelineScroll: {
        flex: 1,
    },
    timeline: {
        position: 'relative',
    },

    // ── 月份行 ──
    monthRow: {
        position: 'relative',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    monthCell: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        justifyContent: 'center',
        paddingLeft: 6,
    },
    monthText: {
        fontSize: 10,
        color: ac.text2,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    monthDivider: {
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: StyleSheet.hairlineWidth,
        backgroundColor: ac.cardBorder,
    },

    // ── 甘特条行 ──
    barRow: {
        position: 'relative',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    bar: {
        position: 'absolute',
        top: '50%',
        marginTop: -7,
    },
    dot: {
        position: 'absolute',
        top: '50%',
        marginTop: -3,
        width: 6,
        height: 6,
        borderRadius: 3,
    },

    // ── 今日竖线 ──
    todayLine: {
        position: 'absolute',
        top: 0,
        width: 1.5,
        backgroundColor: '#FF3B30',
        opacity: 0.6,
        zIndex: 10,
    },

    // ── Empty ──
    emptyWrap: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 14,
        color: ac.text3,
    },
});

export default React.memo(GanttChart);
