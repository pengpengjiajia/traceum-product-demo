/**
 * ColorLabelPicker — 共享颜色标签选择器
 *
 * 行动 / 项目 / 长期目标共享同一套颜色系统
 * 从 ActionDetailModal 提取，避免重复代码
 */
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Modal, TouchableOpacity, TextInput, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SOUL_COLORS, CUSTOM_PALETTE_OPTIONS } from '@shared/theme/constants';
import { getCustomColorLabels, addColorLabel, deleteColorLabel, updatePlanColorType } from '@shared/database';

const ColorLabelPicker = ({
    visible,
    onClose,
    currentColorType,     // 当前颜色类型 key
    planId,               // 实体 ID
    isCreateMode = false,
    onSelect,             // (newColorType) => void — 选中回调
}) => {
    const [userLabels, setUserLabels] = useState([]);
    const [showAddSection, setShowAddSection] = useState(false);
    const [customColorInput, setCustomColorInput] = useState('');
    const [customLabelInput, setCustomLabelInput] = useState('');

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

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={{ flex: 1, backgroundColor: '#FFF', paddingTop: 20, paddingHorizontal: 20 }}>
                <Text style={{ fontSize: 17, fontWeight: '700', color: '#1C1C1E', marginBottom: 16, textAlign: 'center' }}>🎨 选择颜色标签</Text>

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                    {/* 预设 + 用户自定义标签 */}
                    <Text style={{ fontSize: 13, color: '#999', marginBottom: 10 }}>标签（长按删除自定义标签）</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        {/* 系统预设 */}
                        {Object.entries(SOUL_COLORS).map(([key, val]) => (
                            <TouchableOpacity
                                key={key}
                                onPress={() => handleSelectPreset(key)}
                                style={{
                                    flexDirection: 'row', alignItems: 'center',
                                    paddingHorizontal: 12, paddingVertical: 8,
                                    borderRadius: 20,
                                    backgroundColor: currentColorType === key ? val.color + '20' : '#F5F5F5',
                                    borderWidth: currentColorType === key ? 1.5 : 0,
                                    borderColor: val.color,
                                }}
                            >
                                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: val.color, marginRight: 6 }} />
                                <Text style={{ fontSize: 13, color: '#4A4A4A' }}>{val.label}</Text>
                            </TouchableOpacity>
                        ))}
                        {/* 用户自定义标签 */}
                        {userLabels.map(ul => {
                            const ulKey = `custom|${ul.color}|${ul.label}`;
                            return (
                                <TouchableOpacity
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
                                    style={{
                                        flexDirection: 'row', alignItems: 'center',
                                        paddingHorizontal: 12, paddingVertical: 8,
                                        borderRadius: 20,
                                        backgroundColor: currentColorType === ulKey ? ul.color + '20' : '#F5F5F5',
                                        borderWidth: currentColorType === ulKey ? 1.5 : 0,
                                        borderColor: ul.color,
                                    }}
                                >
                                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: ul.color, marginRight: 6 }} />
                                    <Text style={{ fontSize: 13, color: '#4A4A4A' }}>{ul.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                        {/* + 添加 */}
                        <TouchableOpacity
                            onPress={() => { setShowAddSection(!showAddSection); setCustomColorInput(''); }}
                            style={{
                                flexDirection: 'row', alignItems: 'center',
                                paddingHorizontal: 12, paddingVertical: 8,
                                borderRadius: 20,
                                backgroundColor: '#F5F5F5',
                                borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed',
                            }}
                        >
                            <Ionicons name="add" size={16} color="#999" />
                            <Text style={{ fontSize: 13, color: '#999', marginLeft: 2 }}>添加</Text>
                        </TouchableOpacity>
                    </View>

                    {/* 新增标签区 */}
                    {showAddSection && (
                        <View>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                                {CUSTOM_PALETTE_OPTIONS.map((c) => (
                                    <TouchableOpacity
                                        key={c}
                                        onPress={() => { setCustomColorInput(c); setCustomLabelInput(''); }}
                                        style={{
                                            width: 32, height: 32, borderRadius: 16, backgroundColor: c,
                                            borderWidth: customColorInput === c ? 3 : 0, borderColor: '#1C1C1E',
                                        }}
                                    />
                                ))}
                            </View>

                            {customColorInput ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: customColorInput, marginRight: 10 }} />
                                    <TextInput
                                        style={{ flex: 1, height: 40, borderRadius: 10, backgroundColor: '#F5F5F5', paddingHorizontal: 12, fontSize: 14, color: '#1C1C1E' }}
                                        placeholder="输入标签名称…"
                                        placeholderTextColor="#C7C7CC"
                                        value={customLabelInput}
                                        onChangeText={setCustomLabelInput}
                                        returnKeyType="done"
                                        onSubmitEditing={handleAddCustom}
                                    />
                                    <TouchableOpacity
                                        onPress={handleAddCustom}
                                        style={{ marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: customColorInput, borderRadius: 8 }}
                                    >
                                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600' }}>添加</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : null}
                        </View>
                    )}
                </ScrollView>
            </View>
        </Modal>
    );
};

export default React.memo(ColorLabelPicker);
