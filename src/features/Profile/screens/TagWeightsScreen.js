/**
 * TagWeightsScreen — 标签能量权重管理
 *
 * 紧凑行列表：色点 + 名称 + 权重条 + 百分比
 * 点击行展开：颜色色盘 + 名称编辑 + 精细权重滑条
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View, Text, ScrollView, TouchableOpacity, TextInput,
    StyleSheet, SafeAreaView, LayoutAnimation, Platform, UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Slider from '@react-native-community/slider';
import { useTheme } from '@shared/context/ThemeContext';
import { SOUL_COLORS, CUSTOM_PALETTE_OPTIONS, loadSoulOverrides } from '@shared/theme/constants';
import { getAllTagWeights, setTagWeight } from '@shared/database';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const TagWeightsScreen = ({ navigation }) => {
    const { theme } = useTheme();
    const COLORS = theme.colors;

    const [tagWeights, setTagWeights] = useState({});
    const [expandedTag, setExpandedTag] = useState(null);

    // ── 加载 ──
    const loadData = useCallback(async () => {
        const weights = await getAllTagWeights();
        setTagWeights(weights);
    }, []);
    useEffect(() => { loadData(); }, [loadData]);

    // ── 构建标签列表 ──
    const tagEntries = Object.entries(SOUL_COLORS).map(([key, val]) => ({
        key,
        color: tagWeights[key]?.customColor || val.color,
        label: tagWeights[key]?.customLabel || val.label,
        weight: tagWeights[key]?.weight ?? 1.0,
        originalColor: val.color,
        originalLabel: val.label,
    }));

    // ── 保存权重 ──
    const handleWeightChange = useCallback(async (tagKey, newWeight) => {
        const existing = tagWeights[tagKey] || {};
        await setTagWeight(tagKey, newWeight, existing.customColor || null, existing.customLabel || null);
        setTagWeights(prev => ({
            ...prev,
            [tagKey]: { ...prev[tagKey], weight: newWeight },
        }));
    }, [tagWeights]);

    // ── 选颜色 ──
    const handleColorSelect = useCallback(async (tagKey, color) => {
        const existing = tagWeights[tagKey] || {};
        const weight = existing.weight ?? 1.0;
        await setTagWeight(tagKey, weight, color, existing.customLabel || null);
        setTagWeights(prev => ({
            ...prev,
            [tagKey]: { ...prev[tagKey], customColor: color, weight },
        }));
        Haptics.selectionAsync();
        await loadSoulOverrides(); // 刷新全局颜色缓存
    }, [tagWeights]);

    // ── 改名 ──
    const handleLabelChange = useCallback(async (tagKey, newLabel) => {
        const existing = tagWeights[tagKey] || {};
        const weight = existing.weight ?? 1.0;
        await setTagWeight(tagKey, weight, existing.customColor || null, newLabel || null);
        setTagWeights(prev => ({
            ...prev,
            [tagKey]: { ...prev[tagKey], customLabel: newLabel || null },
        }));
        await loadSoulOverrides(); // 刷新全局名称缓存
    }, [tagWeights]);

    // ── 展开/收起 ──
    const toggleExpand = (key) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedTag(expandedTag === key ? null : key);
    };

    return (
        <SafeAreaView style={[styles.safe, { backgroundColor: COLORS.background }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                    <Ionicons name="chevron-back" size={28} color={COLORS.primaryText} />
                </TouchableOpacity>
                <Text style={[styles.headerTitle, { color: COLORS.primaryText }]}>能量权重</Text>
                <View style={{ width: 28 }} />
            </View>

            <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
                {/* 说明 */}
                <View style={styles.tip}>
                    <Ionicons name="flash" size={14} color="#8E8E93" />
                    <Text style={[styles.tipText, { color: COLORS.secondaryText }]}>
                        权重越低，该类行动的专注时间在能量弧线中的贡献越小
                    </Text>
                </View>

                {/* 标签卡 */}
                <View style={[styles.card, { backgroundColor: COLORS.card }]}>
                    {tagEntries.map((tag, idx) => {
                        const isExpanded = expandedTag === tag.key;
                        const isLast = idx === tagEntries.length - 1;
                        return (
                            <View key={tag.key}>
                                {/* ── 紧凑行 ── */}
                                <TouchableOpacity
                                    style={[styles.row, !isLast && !isExpanded && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.line }]}
                                    onPress={() => toggleExpand(tag.key)}
                                    activeOpacity={0.6}
                                >
                                    {/* 色点 */}
                                    <View style={[styles.dot, { backgroundColor: tag.color }]} />
                                    {/* 名称 */}
                                    <Text style={[styles.label, { color: COLORS.primaryText }]} numberOfLines={1}>
                                        {tag.label}
                                    </Text>
                                    {/* 权重条 (迷你) */}
                                    <View style={styles.miniBar}>
                                        <View style={[styles.miniBarFill, { width: `${tag.weight * 100}%`, backgroundColor: tag.color }]} />
                                    </View>
                                    {/* 百分比 */}
                                    <Text style={[styles.percent, { color: tag.color }]}>
                                        {Math.round(tag.weight * 100)}
                                    </Text>
                                    {/* 展开箭头 */}
                                    <Ionicons
                                        name={isExpanded ? "chevron-up" : "chevron-down"}
                                        size={16}
                                        color={COLORS.secondaryText}
                                        style={{ marginLeft: 4 }}
                                    />
                                </TouchableOpacity>

                                {/* ── 展开编辑区 ── */}
                                {isExpanded && (
                                    <View style={[styles.expandArea, { borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth, borderBottomColor: COLORS.line }]}>
                                        {/* 名称编辑 */}
                                        <View style={styles.editRow}>
                                            <Text style={[styles.editLabel, { color: COLORS.secondaryText }]}>名称</Text>
                                            <TextInput
                                                style={[styles.editInput, { color: COLORS.primaryText, borderColor: COLORS.line }]}
                                                value={tag.label}
                                                onChangeText={(text) => {
                                                    setTagWeights(prev => ({
                                                        ...prev,
                                                        [tag.key]: { ...prev[tag.key], customLabel: text },
                                                    }));
                                                }}
                                                onEndEditing={(e) => handleLabelChange(tag.key, e.nativeEvent.text)}
                                                placeholder={tag.originalLabel}
                                                placeholderTextColor={COLORS.secondaryText}
                                                returnKeyType="done"
                                            />
                                        </View>

                                        {/* 权重滑条 */}
                                        <View style={styles.editRow}>
                                            <Text style={[styles.editLabel, { color: COLORS.secondaryText }]}>权重</Text>
                                            <Slider
                                                style={styles.slider}
                                                value={Math.round(tag.weight * 100)}
                                                minimumValue={0}
                                                maximumValue={100}
                                                step={5}
                                                onValueChange={(v) => {
                                                    setTagWeights(prev => ({
                                                        ...prev,
                                                        [tag.key]: { ...prev[tag.key], weight: v / 100 },
                                                    }));
                                                }}
                                                onSlidingComplete={(v) => {
                                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                    handleWeightChange(tag.key, v / 100);
                                                }}
                                                minimumTrackTintColor={tag.color}
                                                maximumTrackTintColor="#E5E5EA"
                                                thumbTintColor={tag.color}
                                            />
                                            <Text style={[styles.sliderVal, { color: tag.color }]}>
                                                {Math.round(tag.weight * 100)}%
                                            </Text>
                                        </View>

                                        {/* 颜色选择器 */}
                                        <View style={styles.editRow}>
                                            <Text style={[styles.editLabel, { color: COLORS.secondaryText }]}>颜色</Text>
                                            <View style={styles.palette}>
                                                {CUSTOM_PALETTE_OPTIONS.map((c) => (
                                                    <TouchableOpacity
                                                        key={c}
                                                        onPress={() => handleColorSelect(tag.key, c)}
                                                        style={[
                                                            styles.colorCircle,
                                                            { backgroundColor: c },
                                                            tag.color === c && styles.colorCircleActive,
                                                        ]}
                                                    >
                                                        {tag.color === c && (
                                                            <Ionicons name="checkmark" size={12} color="#FFF" />
                                                        )}
                                                    </TouchableOpacity>
                                                ))}
                                                {/* 恢复默认色按钮 */}
                                                {tag.color !== tag.originalColor && (
                                                    <TouchableOpacity
                                                        onPress={() => handleColorSelect(tag.key, null)}
                                                        style={[styles.colorCircle, { backgroundColor: tag.originalColor, borderWidth: 1.5, borderColor: '#FF3B30' }]}
                                                    >
                                                        <Ionicons name="refresh" size={10} color="#FFF" />
                                                    </TouchableOpacity>
                                                )}
                                            </View>
                                        </View>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </View>

                {/* 公式 */}
                <View style={[styles.formula, { backgroundColor: COLORS.card }]}>
                    <Text style={[styles.formulaText, { color: COLORS.secondaryText }]}>
                        ⚡ 等效能量 = Σ (专注分钟 × 权重)
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safe: { flex: 1 },
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingVertical: 10,
    },
    headerTitle: { fontSize: 17, fontWeight: '700' },
    list: { paddingHorizontal: 16, paddingBottom: 40 },
    tip: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        marginBottom: 12, paddingHorizontal: 4,
    },
    tipText: { fontSize: 12, lineHeight: 17, flex: 1 },
    card: { borderRadius: 14, overflow: 'hidden' },

    // ── 紧凑行 ──
    row: {
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 14, paddingHorizontal: 16,
    },
    dot: { width: 20, height: 20, borderRadius: 10 },
    label: { fontSize: 15, fontWeight: '600', marginLeft: 12, width: 48 },
    miniBar: {
        flex: 1, height: 4, borderRadius: 2, backgroundColor: '#F0F0F0',
        marginHorizontal: 12, overflow: 'hidden',
    },
    miniBarFill: { height: '100%', borderRadius: 2 },
    percent: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'], width: 30, textAlign: 'right' },

    // ── 展开编辑区 ──
    expandArea: {
        paddingHorizontal: 16, paddingBottom: 14, paddingTop: 4,
        backgroundColor: 'rgba(0,0,0,0.015)',
    },
    editRow: {
        flexDirection: 'row', alignItems: 'center', marginVertical: 6,
    },
    editLabel: { fontSize: 13, width: 36 },
    editInput: {
        flex: 1, fontSize: 14, fontWeight: '500',
        borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6,
    },
    slider: { flex: 1, height: 32 },
    sliderVal: { fontSize: 13, fontWeight: '700', width: 42, textAlign: 'right', fontVariant: ['tabular-nums'] },
    palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, flex: 1 },
    colorCircle: {
        width: 26, height: 26, borderRadius: 13,
        alignItems: 'center', justifyContent: 'center',
    },
    colorCircleActive: {
        borderWidth: 2.5, borderColor: '#FFF',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.25, shadowRadius: 3,
    },
    formula: {
        borderRadius: 14, padding: 14, marginTop: 16, alignItems: 'center',
    },
    formulaText: { fontSize: 12, fontFamily: 'Menlo', fontWeight: '500' },
});

export default TagWeightsScreen;
