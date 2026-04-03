/**
 * ColorLabelPicker — 策展色板选择器
 *
 * 上层：预设模板浮卡（复用 DraggablePillRow 三层聚光灯 + BlurView 样式）
 * 下层（+添加展开）：三色系标签切换 + 10 色一行方块
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, Modal, TextInput, Alert, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { SOUL_COLORS } from '@shared/theme/constants';
import { getCustomColorLabels, addColorLabel, deleteColorLabel, updatePlanColorType } from '@shared/database';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';

// ── 三色系色卡（各 10 色，全色相覆盖）──
const COLOR_SYSTEMS = [
    {
        label: '莫兰迪',
        desc: '灰调蒙尘',
        colors: [
            '#C48B9F','#CC9B7A','#C4A882','#7BAF9E','#6FA3A3',
            '#7E9BB7','#9B8EC4','#B8A9C9','#A3B18A','#8E9AAF',
        ],
    },
    {
        label: '大地',
        desc: '暖棕深沉',
        colors: [
            '#A0524A','#B87333','#C49A4C','#6B7F4A','#4A7A6F',
            '#4A6A82','#6B5278','#8B5E6B','#8B7355','#6B5D50',
        ],
    },
    {
        label: '柔光',
        desc: '轻盈柔焦',
        colors: [
            '#E8B4B8','#E8C4A0','#E8D8A0','#A8D4B8','#A0CCD0',
            '#A8C4E0','#C4B4D8','#D8B0C8','#B8D0A8','#C8CCD0',
        ],
    },
];

const CHIP_H = 36;

// ── 聚光灯浮卡（简化版 DraggablePillRow AnimatedPill）──
const SpotlightChip = ({ label, color, isSelected, isDark, onPress, onLongPress }) => {
    // 所有胶囊默认亮色（颜色背景），选中态加深
    const bgColor = isSelected ? color : (color + '30');
    const textColor = isSelected ? '#FFFFFF' : (isDark ? '#F0F0F0' : '#3A3A3A');
    const shadowOuter = isSelected ? 0.15 : 0.08;
    const shadowMid = isSelected ? 0.2 : 0.1;
    const shadowInner = isSelected ? 0.35 : 0.15;
    const shadowR = isSelected ? 10 : 5;
    const sColor = color;

    return (
        <Bounceable onPress={onPress} onLongPress={onLongPress}>
            {/* Layer 1: diffuse outer shadow */}
            <View style={{
                borderRadius: CHIP_H / 2, borderCurve: 'continuous',
                shadowColor: sColor, shadowOffset: { width: 0, height: 0 },
                shadowOpacity: shadowOuter, shadowRadius: shadowR * 2.5,
            }}>
                {/* Layer 2: medium shadow */}
                <View style={{
                    borderRadius: CHIP_H / 2, borderCurve: 'continuous',
                    shadowColor: sColor, shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: shadowMid, shadowRadius: shadowR * 1.2,
                }}>
                    {/* Layer 3: tight glow */}
                    <View style={{
                        borderRadius: CHIP_H / 2, borderCurve: 'continuous',
                        shadowColor: sColor, shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: shadowInner, shadowRadius: shadowR,
                    }}>
                        {/* Content */}
                        <View style={[styles.chip, {
                            borderColor: color + (isSelected ? '80' : '40'),
                            borderBottomColor: color + (isSelected ? '33' : '20'),
                        }]}>
                            {/* BlurView（未选中时轻微模糊提升质感） */}
                            {!isSelected && (
                                <BlurView
                                    intensity={isDark ? 20 : 12}
                                    tint={isDark ? 'light' : 'default'}
                                    style={StyleSheet.absoluteFill}
                                />
                            )}
                            {/* Color overlay */}
                            <View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]} />
                            {/* Rim light */}
                            <View style={[StyleSheet.absoluteFill, {
                                borderRadius: CHIP_H / 2,
                                borderWidth: StyleSheet.hairlineWidth,
                                borderTopWidth: StyleSheet.hairlineWidth * 2,
                                borderTopColor: isSelected ? 'rgba(255,255,255,0.25)' : (isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)'),
                                borderBottomColor: isSelected ? 'rgba(0,0,0,0.15)' : (isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)'),
                                borderLeftColor: 'transparent', borderRightColor: 'transparent',
                                borderCurve: 'continuous',
                            }]} pointerEvents="none" />
                            {/* Text */}
                            <Text style={[styles.chipText, {
                                color: textColor,
                                fontWeight: isSelected ? '700' : '600',
                            }]}>{label}</Text>
                        </View>
                    </View>
                </View>
            </View>
        </Bounceable>
    );
};

const ColorLabelPicker = ({
    visible,
    onClose,
    currentColorType,
    planId,
    isCreateMode = false,
    showClear = false,
    onSelect,
    onClear,
}) => {
    const [userLabels, setUserLabels] = useState([]);
    const [showAddSection, setShowAddSection] = useState(false);
    const [activePalette, setActivePalette] = useState('莫兰迪');
    const [customColorInput, setCustomColorInput] = useState('');
    const [customLabelInput, setCustomLabelInput] = useState('');
    const scrollRef = useRef(null);
    const ac = useAdaptiveColors('schedule');

    const loadUserLabels = useCallback(async () => {
        const rows = await getCustomColorLabels();
        setUserLabels(rows || []);
    }, []);

    useEffect(() => { loadUserLabels(); }, []);

    const handleSelectPreset = async (key) => {
        if (!isCreateMode && planId) await updatePlanColorType(planId, key);
        onSelect?.(key);
        onClose();
    };

    const handleSelectCustom = async (ulKey) => {
        if (!isCreateMode && planId) await updatePlanColorType(planId, ulKey);
        onSelect?.(ulKey);
        onClose();
    };

    const handleAddCustom = async () => {
        if (!customLabelInput.trim() || !customColorInput) return;
        const labelName = customLabelInput.trim();
        const key = `ul_${Date.now()}`;
        await addColorLabel(key, customColorInput, labelName);
        await loadUserLabels();
        const val = `custom|${customColorInput}|${labelName}`;
        if (!isCreateMode && planId) await updatePlanColorType(planId, val);
        onSelect?.(val);
        setCustomColorInput(''); setCustomLabelInput('');
        setShowAddSection(false);
        onClose();
    };

    if (!visible) return null;

    const activeColors = COLOR_SYSTEMS.find(s => s.label === activePalette)?.colors || [];

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={[styles.container, { backgroundColor: ac.isDark ? '#1C1C1E' : '#FFF' }]}>
                <PageSheetHeader
                    onClose={onClose}
                    closeLabel="取消"
                    title="选择颜色"
                    borderColor="none"
                />

                <ScrollView
                    ref={scrollRef}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 40 }}
                >
                    {/* ═══ 上层：预设模板浮卡（聚光灯样式） ═══ */}
                    <View style={styles.chipWrap}>
                        {/* 系统预设 */}
                        {Object.entries(SOUL_COLORS).map(([key, val]) => (
                            <SpotlightChip
                                key={key}
                                label={val.label}
                                color={val.color}
                                isSelected={currentColorType === key}
                                isDark={ac.isDark}
                                onPress={() => handleSelectPreset(key)}
                            />
                        ))}
                        {/* 用户自定义标签 */}
                        {userLabels.map(ul => {
                            const ulKey = `custom|${ul.color}|${ul.label}`;
                            return (
                                <SpotlightChip
                                    key={ul.key}
                                    label={ul.label}
                                    color={ul.color}
                                    isSelected={currentColorType === ulKey}
                                    isDark={ac.isDark}
                                    onPress={() => handleSelectCustom(ulKey)}
                                    onLongPress={() => {
                                        Alert.alert('删除标签', `确定删除「${ul.label}」？`, [
                                            { text: '取消', style: 'cancel' },
                                            { text: '删除', style: 'destructive', onPress: async () => { await deleteColorLabel(ul.key); loadUserLabels(); } },
                                        ]);
                                    }}
                                />
                            );
                        })}
                        {/* + 添加 */}
                        <Bounceable
                            onPress={() => { setShowAddSection(!showAddSection); setCustomColorInput(''); }}
                        >
                            <View style={[styles.chip, {
                                borderStyle: 'dashed',
                                borderColor: ac.isDark ? 'rgba(255,255,255,0.3)' : 'rgba(150,150,150,0.3)',
                                backgroundColor: ac.isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                            }]}>
                                <Ionicons name="add" size={16} color={ac.text3} />
                                <Text style={{ fontSize: 13, color: ac.text3, marginLeft: 2 }}>添加</Text>
                            </View>
                        </Bounceable>
                    </View>

                    {/* ═══ 下层：色卡（+添加后展开） ═══ */}
                    {showAddSection && (
                        <View style={styles.addSection}>
                            {/* 色系切换标签 */}
                            <View style={styles.paletteTabs}>
                                {COLOR_SYSTEMS.map(sys => (
                                    <Bounceable
                                        key={sys.label}
                                        onPress={() => setActivePalette(sys.label)}
                                        contentStyle={[styles.paletteTab, activePalette === sys.label && {
                                            backgroundColor: ac.isDark ? 'rgba(255,255,255,0.12)' : '#E8E8ED',
                                        }]}
                                    >
                                        <Text style={{
                                            fontSize: 13,
                                            color: activePalette === sys.label ? ac.text1 : ac.text3,
                                            fontWeight: activePalette === sys.label ? '600' : '400',
                                        }}>{sys.label}</Text>
                                    </Bounceable>
                                ))}
                            </View>

                            {/* 10 色一行方块 */}
                            <View style={styles.paletteRow}>
                                {activeColors.map(hex => {
                                    const isSelected = customColorInput === hex;
                                    return (
                                        <Bounceable
                                            key={hex}
                                            onPress={() => { setCustomColorInput(hex); setCustomLabelInput(''); }}
                                            contentStyle={[
                                                styles.paletteBlock,
                                                { backgroundColor: hex },
                                                isSelected && {
                                                    borderWidth: 2.5, borderColor: '#FFF',
                                                    shadowColor: hex, shadowOpacity: 0.5, shadowRadius: 6,
                                                    shadowOffset: { width: 0, height: 0 },
                                                },
                                            ]}
                                        />
                                    );
                                })}
                            </View>

                            {/* 标签名输入 */}
                            {customColorInput ? (
                                <View style={styles.inputRow}>
                                    <View style={[styles.colorPreview, { backgroundColor: customColorInput }]} />
                                    <TextInput
                                        style={[styles.input, {
                                            backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F5F5F5',
                                            color: ac.text1,
                                        }]}
                                        placeholder="输入标签名称…"
                                        placeholderTextColor={ac.isDark ? '#636366' : '#C7C7CC'}
                                        value={customLabelInput}
                                        onChangeText={setCustomLabelInput}
                                        returnKeyType="done"
                                        onSubmitEditing={handleAddCustom}
                                    />
                                    <Bounceable
                                        onPress={handleAddCustom}
                                        contentStyle={[styles.addBtn, { backgroundColor: customColorInput }]}
                                    >
                                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600' }}>添加</Text>
                                    </Bounceable>
                                </View>
                            ) : null}
                        </View>
                    )}

                    {/* 清除颜色标签 */}
                    {showClear && currentColorType && (
                        <Bounceable
                            onPress={() => { onClear?.(); onClose(); }}
                            contentStyle={styles.clearBtn}
                        >
                            <Text style={styles.clearText}>清除颜色标签</Text>
                        </Bounceable>
                    )}
                </ScrollView>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 20 },
    sectionLabel: { fontSize: 13, marginBottom: 10 },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20, overflow: 'visible' },
    chip: {
        height: CHIP_H,
        flexDirection: 'row',
        paddingHorizontal: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: CHIP_H / 2,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: 'transparent',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.12)',
    },
    chipText: { fontSize: 14 },
    addSection: { marginBottom: 16 },
    paletteTabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
    paletteTab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    paletteRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
    paletteBlock: { width: 31, height: 31, borderRadius: 7 },
    inputRow: { flexDirection: 'row', alignItems: 'center' },
    colorPreview: { width: 24, height: 24, borderRadius: 12, marginRight: 10 },
    input: { flex: 1, height: 40, borderRadius: 8, paddingHorizontal: 12, fontSize: 14 },
    addBtn: { marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
    clearBtn: { alignItems: 'center', paddingVertical: 12, marginTop: 8 },
    clearText: { fontSize: 14, color: '#FF3B30', fontWeight: '600' },
});

export default React.memo(ColorLabelPicker);
