/**
 * ColorLabelPicker — 共享颜色标签选择器
 *
 * 行动 / 项目 / 长期目标共享同一套颜色系统
 * 从 ActionDetailModal 提取，避免重复代码
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, Modal, TextInput, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SOUL_COLORS } from '@shared/theme/constants';
import { getCustomColorLabels, addColorLabel, deleteColorLabel, updatePlanColorType } from '@shared/database';
import ColorSpectrumPicker from '@shared/components/ui/ColorSpectrumPicker';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';

const ColorLabelPicker = ({
    visible,
    onClose,
    currentColorType,     // 当前颜色类型 key
    planId,               // 实体 ID
    isCreateMode = false,
    showClear = false,    // 显示“清除颜色”按钮
    onSelect,             // (newColorType) => void — 选中回调
    onClear,              // () => void — 清除颜色回调
}) => {
    const [userLabels, setUserLabels] = useState([]);
    const [showAddSection, setShowAddSection] = useState(false);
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
        if (!isCreateMode && planId) {
            await updatePlanColorType(planId, key);
        }
        onSelect && onSelect(key);
        onClose();
    };

    const handleSelectCustom = async (ulKey) => {
        if (!isCreateMode && planId) {
            await updatePlanColorType(planId, ulKey);
        }
        onSelect && onSelect(ulKey);
        onClose();
    };

    const handleAddCustom = async () => {
        if (!customLabelInput.trim() || !customColorInput) return;
        const labelName = customLabelInput.trim();
        const key = `ul_${Date.now()}`;
        await addColorLabel(key, customColorInput, labelName);
        await loadUserLabels();
        const val = `custom|${customColorInput}|${labelName}`;
        if (!isCreateMode && planId) {
            await updatePlanColorType(planId, val);
        }
        onSelect && onSelect(val);
        setCustomColorInput(''); setCustomLabelInput('');
        onClose();
    };

    if (!visible) return null;

    const chipBg = ac.isDark ? 'rgba(255,255,255,0.06)' : '#F5F5F5';

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={{ flex: 1, backgroundColor: ac.isDark ? '#1C1C1E' : '#FFF', paddingHorizontal: 20 }}>
                <PageSheetHeader
                    onClose={onClose}
                    closeLabel="取消"
                    title="🎨 选择颜色标签"
                    borderColor="none"
                />

                <ScrollView
                    ref={scrollRef}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: 40 }}
                    scrollEnabled={true}
                >
                    {/* 预设 + 用户自定义标签 */}
                    <Text style={{ fontSize: 13, color: ac.text3, marginBottom: 10 }}>标签（长按删除自定义标签）</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        {/* 系统预设 */}
                        {Object.entries(SOUL_COLORS).map(([key, val]) => (
                            <Bounceable
                                key={key}
                                onPress={() => handleSelectPreset(key)}
                                contentStyle={{
                                    flexDirection: 'row', alignItems: 'center',
                                    paddingHorizontal: 12, paddingVertical: 8,
                                    borderRadius: 16,
                                    backgroundColor: currentColorType === key ? val.color + '20' : chipBg,
                                    borderWidth: currentColorType === key ? 1.5 : 0,
                                    borderColor: val.color,
                                }}
                            >
                                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: val.color, marginRight: 6 }} />
                                <Text style={{ fontSize: 13, color: ac.text1 }}>{val.label}</Text>
                            </Bounceable>
                        ))}
                        {/* 用户自定义标签 */}
                        {userLabels.map(ul => {
                            const ulKey = `custom|${ul.color}|${ul.label}`;
                            return (
                                <Bounceable
                                    key={ul.key}
                                    onPress={() => handleSelectCustom(ulKey)}
                                    onLongPress={() => {
                                        Alert.alert('删除标签', `确定删除「${ul.label}」？`, [
                                            { text: '取消', style: 'cancel' },
                                            {
                                                text: '删除', style: 'destructive', onPress: async () => {
                                                    await deleteColorLabel(ul.key);
                                                    loadUserLabels();
                                                }
                                            },
                                        ]);
                                    }}
                                    contentStyle={{
                                        flexDirection: 'row', alignItems: 'center',
                                        paddingHorizontal: 12, paddingVertical: 8,
                                        borderRadius: 16,
                                        backgroundColor: currentColorType === ulKey ? ul.color + '20' : chipBg,
                                        borderWidth: currentColorType === ulKey ? 1.5 : 0,
                                        borderColor: ul.color,
                                    }}
                                >
                                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: ul.color, marginRight: 6 }} />
                                    <Text style={{ fontSize: 13, color: ac.text1 }}>{ul.label}</Text>
                                </Bounceable>
                            );
                        })}
                        {/* + 添加 */}
                        <Bounceable
                            onPress={() => { setShowAddSection(!showAddSection); setCustomColorInput(''); }}
                            contentStyle={{
                                flexDirection: 'row', alignItems: 'center',
                                paddingHorizontal: 12, paddingVertical: 8,
                                borderRadius: 16,
                                backgroundColor: chipBg,
                                borderWidth: 1, borderColor: ac.isDark ? '#48484A' : '#E0E0E0', borderStyle: 'dashed',
                            }}
                        >
                            <Ionicons name="add" size={16} color={ac.text3} />
                            <Text style={{ fontSize: 13, color: ac.text3, marginLeft: 2 }}>添加</Text>
                        </Bounceable>
                    </View>

                    {/* 新增标签区 — 无极色条 */}
                    {showAddSection && (
                        <View>
                            <ColorSpectrumPicker
                                selectedColor={customColorInput}
                                onColorChange={(hex) => { setCustomColorInput(hex); setCustomLabelInput(''); }}
                                onScrollLock={(locked) => {
                                    scrollRef.current?.setNativeProps?.({ scrollEnabled: !locked });
                                }}
                                style={{ marginBottom: 16 }}
                            />

                            {customColorInput ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: customColorInput, marginRight: 10 }} />
                                    <TextInput
                                        style={{ flex: 1, height: 40, borderRadius: 8, backgroundColor: chipBg, paddingHorizontal: 12, fontSize: 14, color: ac.text1 }}
                                        placeholder="输入标签名称…"
                                        placeholderTextColor={ac.isDark ? '#636366' : '#C7C7CC'}
                                        value={customLabelInput}
                                        onChangeText={setCustomLabelInput}
                                        returnKeyType="done"
                                        onSubmitEditing={handleAddCustom}
                                    />
                                    <Bounceable
                                        onPress={handleAddCustom}
                                        contentStyle={{ marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: customColorInput, borderRadius: 8 }}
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
                            onPress={() => { onClear && onClear(); onClose(); }}
                            contentStyle={{ alignItems: 'center', paddingVertical: 12, marginTop: 8 }}
                        >
                            <Text style={{ fontSize: 14, color: '#FF3B30', fontWeight: '600' }}>清除颜色标签</Text>
                        </Bounceable>
                    )}
                </ScrollView>
            </View>
        </Modal>
    );
};

export default React.memo(ColorLabelPicker);
