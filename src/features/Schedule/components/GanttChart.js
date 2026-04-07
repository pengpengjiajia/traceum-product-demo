/**
 * GanttChart — 规划全景甘特视角
 *
 * 设计：
 *   Goal    → 时间轴上的细色线段
 *   Project → 时间轴上的描边方框（内列行动名称）
 *   Stage   → 不渲染
 *   无日期   → 从今日起 45 天兜底
 *
 * 代码保持极简：左固定标签列 + 右横向 ScrollView，高度完全同步。
 */

import React, { useMemo, useRef } from 'react';
import {
    View, Text, ScrollView, StyleSheet, Dimensions,
} from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

// ─── 布局常量 ────────────────────────────────────────────
const SCREEN_W   = Dimensions.get('window').width;
const LABEL_W    = 120;   // 左侧标签列宽
const HEADER_H   = 34;   // 月份标题行高
const DAY_W      = 5;    // 每天像素宽
const DEFAULT_DAYS = 45; // 无日期时默认跨度

const GOAL_H       = 36;  // 目标行高（细线）
const PROJ_TITLE_H = 28;  // 项目框标题区高度
const ACTION_ROW_H = 22;  // 框内每条行动高度
const BOX_PAD_V   = 4;   // 项目框上下内边距

// ─── 工具函数 ─────────────────────────────────────────────
const parseDate = str => {
    if (!str) return null;
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
};
const diffDays = (a, b) => Math.round((b - a) / 86400000);

const MONTHS = ['1月','2月','3月','4月','5月','6月',
                '7月','8月','9月','10月','11月','12月'];

// ─── 项目框高度 ──────────────────────────────────────────
const boxHeight = nActions =>
    BOX_PAD_V * 2 + PROJ_TITLE_H + nActions * ACTION_ROW_H;

// ─── 数据扁平化 ──────────────────────────────────────────
// 返回 block 数组：{ type:'goal'|'project', height, ... }
const buildBlocks = (goalGroups, getActiveActions) => {
    const out = [];
    goalGroups.forEach(({ goal, color, stages, looseChildren }) => {
        // Goal block
        out.push({
            key: `g-${goal.id}`, type: 'goal',
            label: goal.title, color, height: GOAL_H,
            start: goal.start_date, end: goal.end_date,
            plan: goal, planType: 'goal',
        });

        // 收集所有项目（跨阶段）
        const projs = [];
        stages.forEach(st => st.projects.forEach(p => projs.push(p)));
        looseChildren.filter(c => c.type === 'project').forEach(c => projs.push(c.item));

        projs.forEach(proj => {
            const actions = getActiveActions ? getActiveActions(proj.id) : [];
            out.push({
                key: `p-${proj.id}`, type: 'project',
                label: proj.title, color,
                height: boxHeight(actions.length),
                start: proj.start_date, end: proj.end_date,
                actions,
                plan: proj, planType: 'project',
            });
        });
    });
    return out;
};

// ─── 组件 ────────────────────────────────────────────────
const GanttChart = ({ goalGroups, onOpenPlanDetail, getActiveActions }) => {
    const ac = useAdaptiveColors('schedule');
    const g = useMemo(() => makeStyles(ac), [ac]);
    const ref = useRef(null);

    // 今日
    const today = useMemo(() => {
        const t = new Date();
        return new Date(t.getFullYear(), t.getMonth(), t.getDate());
    }, []);

    // 数据
    const blocks = useMemo(
        () => buildBlocks(goalGroups, getActiveActions),
        [goalGroups, getActiveActions],
    );

    // 时间范围：今日前 3 个月 ~ 后 6 个月（固定，始终可见）
    const rangeStart = useMemo(
        () => new Date(today.getFullYear(), today.getMonth() - 3, 1), [today]);
    const rangeEnd = useMemo(
        () => new Date(today.getFullYear(), today.getMonth() + 7, 0), [today]);

    const totalDays  = diffDays(rangeStart, rangeEnd) + 1;
    const timelineW  = totalDays * DAY_W;
    const todayX     = diffDays(rangeStart, today) * DAY_W;
    const totalH     = blocks.reduce((s, b) => s + b.height, 0);

    // 月份标记
    const months = useMemo(() => {
        const res = [];
        let cur = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1);
        while (cur <= rangeEnd) {
            const x = diffDays(rangeStart, cur) * DAY_W;
            const days = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate();
            res.push({
                x, w: days * DAY_W,
                label: `${String(cur.getFullYear()).slice(2)}.${MONTHS[cur.getMonth()]}`,
                isCur: cur.getMonth() === today.getMonth()
                    && cur.getFullYear() === today.getFullYear(),
            });
            cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
        }
        return res;
    }, [rangeStart, rangeEnd, today]);

    // 初始滚动到今日居中
    const onLayout = () => {
        const x = Math.max(0, todayX - (SCREEN_W - LABEL_W) / 2);
        ref.current?.scrollTo({ x, animated: false });
    };

    // 计算某 item 的时间条位置 { x, w }（相对于 rangeStart）
    const bar = (start, end) => {
        const s = parseDate(start);
        const e = parseDate(end);
        const x = s ? diffDays(rangeStart, s) * DAY_W : todayX;
        const w = (s && e) ? diffDays(s, e) * DAY_W : DEFAULT_DAYS * DAY_W;
        return { x, w: Math.max(w, DAY_W * 3) };
    };

    if (blocks.length === 0) {
        return (
            <View style={g.empty}>
                <Text style={g.emptyText}>暂无目标数据</Text>
            </View>
        );
    }

    return (
        <ScrollView style={g.outer} showsVerticalScrollIndicator={false}>
            <View style={g.body}>

                {/* ── 左侧固定标签列 ── */}
                <View style={g.labelCol}>
                    {/* 月份占位 */}
                    <View style={{ height: HEADER_H, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ac.cardBorder }} />

                    {blocks.map(b => (
                        <Bounceable
                            key={b.key}
                            onPress={() => onOpenPlanDetail?.(b.plan, b.planType)}
                            scaleTo={0.97}
                            contentStyle={[
                                g.labelRow,
                                { height: b.height },
                                b.type === 'goal' && g.labelGoalRow,
                            ]}
                        >
                            {b.type === 'goal' && (
                                <View style={[g.goalDot, { backgroundColor: b.color }]} />
                            )}
                            <Text
                                style={[
                                    g.labelText,
                                    b.type === 'goal' && g.labelGoalText,
                                    b.type === 'project' && g.labelProjText,
                                ]}
                                numberOfLines={2}
                            >
                                {b.label}
                            </Text>
                        </Bounceable>
                    ))}
                </View>

                {/* ── 右侧横向时间轴 ── */}
                <ScrollView
                    ref={ref}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    bounces={false}
                    style={g.timeline}
                    onLayout={onLayout}
                >
                    <View style={{ width: timelineW }}>

                        {/* 月份标题行 */}
                        <View style={[g.monthRow, { height: HEADER_H }]}>
                            {months.map((m, i) => (
                                <View key={i} style={[g.monthCell, { left: m.x, width: m.w }]}>
                                    <View style={[g.monthDivider, m.isCur && g.monthDividerCur]} />
                                    <Text style={[g.monthText, m.isCur && g.monthTextCur]}>
                                        {m.label}
                                    </Text>
                                </View>
                            ))}
                        </View>

                        {/* Blocks */}
                        {blocks.map(b => {
                            const { x, w } = bar(b.start, b.end);

                            if (b.type === 'goal') {
                                return (
                                    <View key={b.key} style={[g.goalRow, { height: GOAL_H }]}>
                                        <View style={[g.goalLine, {
                                            left: x, width: w,
                                            backgroundColor: b.color,
                                        }]} />
                                    </View>
                                );
                            }

                            // Project box
                            const boxH = b.height - BOX_PAD_V * 2;
                            return (
                                <View key={b.key} style={[g.projRow, { height: b.height }]}>
                                    <View style={[g.projBox, {
                                        left: x, width: w,
                                        height: boxH,
                                        top: BOX_PAD_V,
                                        borderColor: b.color + '70',
                                    }]}>
                                        {/* 项目标题条 */}
                                        <View style={[g.projTitleBar, {
                                            height: PROJ_TITLE_H,
                                            backgroundColor: b.color + '20',
                                        }]}>
                                            <View style={[g.projColorStrip, { backgroundColor: b.color }]} />
                                        </View>

                                        {/* 行动列表（文字，无单独条）*/}
                                        {b.actions.map((action, ai) => (
                                            <View key={action.id} style={[g.actionLine, {
                                                height: ACTION_ROW_H,
                                                borderTopWidth: ai === 0 ? StyleSheet.hairlineWidth : 0,
                                                borderTopColor: b.color + '30',
                                            }]}>
                                                <View style={[g.actionDot, { backgroundColor: b.color + '90' }]} />
                                                <Text style={g.actionText} numberOfLines={1}>
                                                    {action.title}
                                                </Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            );
                        })}

                        {/* 今日红线 */}
                        <View style={[g.todayLine, {
                            left: todayX,
                            height: HEADER_H + totalH,
                        }]} />

                    </View>
                </ScrollView>
            </View>
        </ScrollView>
    );
};

// ─── 样式 ────────────────────────────────────────────────
const makeStyles = ac => StyleSheet.create({
    outer: { flex: 1 },
    body: { flexDirection: 'row' },

    // 标签列
    labelCol: {
        width: LABEL_W,
        backgroundColor: ac.pageBg,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: ac.cardBorder,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    labelGoalRow: {
        backgroundColor: ac.pageBg,
    },
    goalDot: {
        width: 6, height: 6, borderRadius: 3,
        marginRight: 6, flexShrink: 0,
    },
    labelText: {
        fontSize: 11, color: ac.text2, flex: 1,
    },
    labelGoalText: {
        fontSize: 13, fontWeight: '700', color: ac.text1,
    },
    labelProjText: {
        fontSize: 11, color: ac.text1, paddingLeft: 10,
    },

    // 时间轴
    timeline: { flex: 1 },

    // 月份行
    monthRow: {
        position: 'relative',
        borderBottomWidth: 1,
        borderBottomColor: ac.cardBorder,
        backgroundColor: ac.pageBg,
    },
    monthCell: {
        position: 'absolute', top: 0, bottom: 0,
        justifyContent: 'center', paddingLeft: 6,
    },
    monthDivider: {
        position: 'absolute', left: 0, top: 4, bottom: 4,
        width: StyleSheet.hairlineWidth,
        backgroundColor: ac.cardBorder,
    },
    monthDividerCur: {
        backgroundColor: 'rgba(0,122,255,0.4)', width: 1,
    },
    monthText: {
        fontSize: 10, color: ac.text3, fontWeight: '500',
        fontVariant: ['tabular-nums'],
    },
    monthTextCur: {
        color: '#007AFF', fontWeight: '700',
    },

    // 目标行（细线）
    goalRow: {
        position: 'relative',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    goalLine: {
        position: 'absolute',
        height: 3,
        top: (GOAL_H - 3) / 2,
        borderRadius: 2,
        opacity: 0.5,
    },

    // 项目行（方框容器）
    projRow: {
        position: 'relative',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
    },
    projBox: {
        position: 'absolute',
        borderWidth: 1,
        borderRadius: 8,
        borderCurve: 'continuous',
        overflow: 'hidden',
    },
    projTitleBar: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    projColorStrip: {
        width: 3,
        alignSelf: 'stretch',
    },

    // 行动行（框内文字）
    actionLine: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 6,
    },
    actionDot: {
        width: 4, height: 4, borderRadius: 2,
        marginRight: 5, flexShrink: 0,
    },
    actionText: {
        fontSize: 10,
        color: '#555',
        flex: 1,
    },

    // 今日线
    todayLine: {
        position: 'absolute', top: 0,
        width: 1.5,
        backgroundColor: '#FF3B30',
        opacity: 0.7,
        zIndex: 20,
    },

    // 空状态
    empty: { alignItems: 'center', paddingVertical: 80 },
    emptyText: { fontSize: 15, color: ac.text3 },
});

export default React.memo(GanttChart);
