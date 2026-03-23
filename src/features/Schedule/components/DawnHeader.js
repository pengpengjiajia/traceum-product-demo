/**
 * DawnHeader.js — 晨曦区域（一日之形 + 智能语句）
 *
 * 根据时段 + 昨日/今日行动数据，生成情境化的晨语。
 * 从 DaseinView.js 提取，减轻主文件体积。
 */

import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import styles from './DaseinView.styles';
import DailyShape from '@shared/components/charts/DailyShape';
import { getSoulAttribute } from '@shared/theme/constants';

// ── 分钟格式化 ──
const fmtMin = (m) => {
    if (m >= 60) {
        const h = Math.floor(m / 60);
        const r = Math.round(m % 60);
        return r > 0 ? `${h}h${r}m` : `${h}h`;
    }
    return `${Math.round(m)}m`;
};

const colorLabel = (ct) => getSoulAttribute(ct)?.label || ct;

const DawnHeader = React.memo(({
    selectedActions,
    checkedCount,
    todayStr,
    isCheckedToday,
    streamDailyData,
    selectedDate,
    lingxiText,
    ac,
}) => {
    const dawnSentence = useMemo(() => {
        const hour = new Date().getHours();

        // 昨天的日期
        const yesterdayD = new Date(todayStr + 'T00:00:00');
        yesterdayD.setDate(yesterdayD.getDate() - 1);
        const yesterdayStr = yesterdayD.toISOString().slice(0, 10);

        // 从 streamDailyData 提取昨天/今天的数据
        const yesterdayStream = streamDailyData.filter(r => r.date === yesterdayStr);
        const yesterdaySorted = [...yesterdayStream].sort((a, b) => b.minutes - a.minutes);
        const totalYesterday = yesterdaySorted.reduce((s, r) => s + r.minutes, 0);
        const todayStream = streamDailyData.filter(r => r.date === todayStr);
        const todayColorCount = new Set(todayStream.map(r => r.colorType)).size;

        // 早晨（6-12）：聚焦昨天
        if (hour >= 6 && hour < 12) {
            // 周日早晨特别版：周回顾
            const todayDate = new Date(todayStr + 'T00:00:00');
            if (todayDate.getDay() === 0) {
                const weekStart = new Date(todayDate);
                weekStart.setDate(weekStart.getDate() - 6);
                const weekStartStr = weekStart.toISOString().slice(0, 10);
                const weekStream = streamDailyData.filter(r => r.date >= weekStartStr && r.date <= todayStr);
                const weekTotal = weekStream.reduce((s, r) => s + r.minutes, 0);
                const weekColors = new Set(weekStream.map(r => r.colorType)).size;
                if (weekTotal > 0) {
                    return `这一周，河流流过了 ${weekColors} 种颜色，共 ${fmtMin(weekTotal)}。`;
                }
                return '这一周很安静。安静的周也是完整的周。';
            }

            if (yesterdaySorted.length >= 2 && totalYesterday > 0) {
                const top2 = yesterdaySorted.slice(0, 2);
                return `昨天，你在${top2.map(r => colorLabel(r.colorType)).join('和')}中度过了最浓的 ${fmtMin(totalYesterday)}。`;
            }
            if (yesterdaySorted.length === 1 && totalYesterday > 0) {
                return `昨天，${colorLabel(yesterdaySorted[0].colorType)}陪了你 ${fmtMin(totalYesterday)}。`;
            }
            return '新的一天。空白也是一种形状。';
        }

        // 下午（12-18）：聚焦今天进度
        if (hour >= 12 && hour < 18) {
            const total = selectedActions.length;
            if (total > 0 && checkedCount > 0) {
                return `今天已经 ${checkedCount}/${total}。河流在流动。`;
            }
            if (total > 0) {
                return `今天有 ${total} 件事。不急，它们在那里。`;
            }
            return '下午好。今天很安静。';
        }

        // 黄昏（20-24）：峰值回顾（§3.4 ❹ Kahneman 峰终定律）
        if (hour >= 20) {
            const todayActions = selectedActions.filter(a => isCheckedToday(a.id));
            if (todayActions.length > 0) {
                const moods = ['', '😣', '😐', '😊', '🔥'];
                const withMood = todayActions.filter(a => a._lastMood && a._lastMood > 0);
                if (withMood.length > 0) {
                    const peak = withMood.sort((a, b) => (b._lastMood || 0) - (a._lastMood || 0))[0];
                    return `今天最浓的时刻：${peak.title} · ${moods[peak._lastMood] || ''}`;
                }
            }
        }

        // 晚上（18-24, 0-6）：聚焦河流
        if (todayColorCount >= 2) {
            return `今天的河流，流过了 ${todayColorCount} 种颜色。`;
        }
        if (checkedCount > 0) {
            return `今天做了 ${checkedCount} 件事。今天的形状，正在慢慢长出来。`;
        }
        return '今天很安静。安静也是一种形状。';
    }, [streamDailyData, selectedActions, checkedCount, todayStr, isCheckedToday]);

    // ★ 灵犀优先：有深度洞察时替代时段问候语
    const displaySentence = lingxiText?.text || dawnSentence;

    return (
        <View style={styles.dawnRow}>
            <DailyShape actions={selectedActions} size={40} />
            {displaySentence ? (
                <Text style={[styles.dawnSentence, ac?.isDark && { color: ac.text2 }]} numberOfLines={2}>{displaySentence}</Text>
            ) : null}
        </View>
    );
});

export default DawnHeader;
