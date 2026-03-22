import React from "react";
import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const COLORS = {
    primaryText: '#1C1C1E',
    secondaryText: '#8E8E93',
    primary: '#007AFF',
};

/**
 * PropertyGrid
 * 渲染 basicProperties 属性网格（日期 / 价格 / 数字 / 文字四种类型），
 * 以及「添加数据项」按钮（仅在编辑模式下显示）。
 */
export default function PropertyGrid({
    basicProperties,
    setBasicProperties,
    isBasicInfoEditing,
    setIsCalendarVisible,
    setEditingDatePropIndex,
    setPickerConfig,
    setPickerInputValue,
    setPickerVisible,
}) {
    const genId = () =>
        'prop_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

    const handleAddProperty = () => {
        setPickerInputValue('');
        setPickerConfig({
            title: '添加数据项',
            subtitle: '请选择数据项的类型',
            showInput: false,
            options: [
                {
                    icon: '📅', label: '日期',
                    onPress: () => {
                        setPickerConfig(prev => ({
                            ...prev,
                            title: '添加日期项',
                            subtitle: '如：购买日期、保修截止',
                            showInput: true,
                            options: [],
                            inputPlaceholder: '请输入名称',
                            inputSubmitLabel: '添加',
                            onInputSubmit: (label) => {
                                setBasicProperties(p => [...p, { id: genId(), label, value: '', type: 'date' }]);
                                setPickerVisible(false);
                            },
                        }));
                        setPickerInputValue('');
                    },
                },
                {
                    icon: '🔢', label: '数字',
                    onPress: () => {
                        setPickerConfig(prev => ({
                            ...prev,
                            title: '添加数字项',
                            subtitle: '如：原价、重量、数量',
                            showInput: true,
                            options: [],
                            inputPlaceholder: '请输入名称',
                            inputSubmitLabel: '添加',
                            onInputSubmit: (label) => {
                                setBasicProperties(p => [...p, { id: genId(), label, value: '', type: 'number' }]);
                                setPickerVisible(false);
                            },
                        }));
                        setPickerInputValue('');
                    },
                },
                {
                    icon: '✏️', label: '文本',
                    onPress: () => {
                        setPickerConfig(prev => ({
                            ...prev,
                            title: '添加文本项',
                            subtitle: '如：品牌、材质、尺码',
                            showInput: true,
                            options: [],
                            inputPlaceholder: '请输入名称',
                            inputSubmitLabel: '添加',
                            onInputSubmit: (label) => {
                                setBasicProperties(p => [...p, { id: genId(), label, value: '', type: 'text' }]);
                                setPickerVisible(false);
                            },
                        }));
                        setPickerInputValue('');
                    },
                },
            ],
        });
        setPickerVisible(true);
    };

    return (
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingLeft: 8 }}>
            {basicProperties.map((prop, index) => (
                <View key={prop.id} style={styles.propertyGridItem}>
                    {/* 标签行：名称 + 删除按钮 */}
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                        <TouchableOpacity
                            disabled={!isBasicInfoEditing}
                            onPress={() => {
                                Alert.prompt(
                                    "重命名信息",
                                    "请输入新的信息名称（如品牌、尺码等）",
                                    [
                                        { text: "取消", style: "cancel" },
                                        {
                                            text: "确认",
                                            onPress: (newLabel) => {
                                                if (newLabel && newLabel.trim()) {
                                                    const updatedProps = [...basicProperties];
                                                    updatedProps[index].label = newLabel.trim();
                                                    setBasicProperties(updatedProps);
                                                }
                                            },
                                        },
                                    ],
                                    "plain-text",
                                    prop.label,
                                );
                            }}
                        >
                            <Text style={{ fontSize: 12, color: "#666" }}>{prop.label}</Text>
                        </TouchableOpacity>

                        {isBasicInfoEditing && (
                            <TouchableOpacity
                                style={{ marginLeft: 6 }}
                                onPress={() => {
                                    setBasicProperties(basicProperties.filter((_, i) => i !== index));
                                }}
                            >
                                <Ionicons name="close-circle" size={14} color="#FF6B6B" />
                            </TouchableOpacity>
                        )}
                    </View>

                    {/* 值渲染：根据 type 显示不同的交互组件 */}
                    {prop.type === "date" ? (
                        <TouchableOpacity
                            onPress={() => {
                                setEditingDatePropIndex(index);
                                setIsCalendarVisible(true);
                            }}
                            style={{ minHeight: 28, justifyContent: "center" }}
                        >
                            <Text
                                style={{
                                    fontSize: prop.value ? 20 : 16,
                                    fontFamily: prop.value ? "NotoSerifSC_700Bold" : undefined,
                                    fontWeight: prop.value ? undefined : "400",
                                    color: prop.value ? COLORS.primaryText : COLORS.secondaryText,
                                }}
                            >
                                {prop.value ? prop.value.replace(/-/g, ".") : "选择日期"}
                            </Text>
                        </TouchableOpacity>
                    ) : prop.type === "number" || prop.type === "price" ? (
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                            {prop.type === "price" && (
                                <Text style={{
                                    fontSize: 20,
                                    fontFamily: "NotoSerifSC_700Bold",
                                    color: COLORS.primaryText,
                                    marginRight: 4,
                                }}>¥</Text>
                            )}
                            <TextInput
                                style={{
                                    fontSize: 20,
                                    fontFamily: "NotoSerifSC_700Bold",
                                    color: COLORS.primaryText,
                                    padding: 0,
                                    minHeight: 0,
                                    flex: 1,
                                }}
                                placeholder={prop.type === "price" ? "0.00" : "0"}
                                placeholderTextColor={COLORS.secondaryText}
                                keyboardType="numeric"
                                value={prop.value ? String(prop.value) : ""}
                                onChangeText={(text) => {
                                    const updatedProps = [...basicProperties];
                                    updatedProps[index].value = text;
                                    setBasicProperties(updatedProps);
                                }}
                            />
                        </View>
                    ) : (
                        <TextInput
                            style={{
                                fontSize: 20,
                                fontFamily: "NotoSerifSC_700Bold",
                                color: COLORS.primaryText,
                                padding: 0,
                                minHeight: 0,
                            }}
                            placeholder="——"
                            placeholderTextColor={COLORS.secondaryText}
                            value={prop.value}
                            onChangeText={(text) => {
                                const updatedProps = [...basicProperties];
                                updatedProps[index].value = text;
                                setBasicProperties(updatedProps);
                            }}
                        />
                    )}
                </View>
            ))}

            {/* 添加数据项按钮（仅编辑模式） */}
            {isBasicInfoEditing && (
                <TouchableOpacity
                    style={{ width: "48%", marginBottom: 20, justifyContent: "center" }}
                    onPress={handleAddProperty}
                >
                    <View style={{ flexDirection: "row", alignItems: "center", opacity: 0.6 }}>
                        <Ionicons
                            name="add-circle-outline"
                            size={16}
                            color={COLORS.primary}
                            style={{ marginRight: 4 }}
                        />
                        <Text style={{ fontSize: 13, color: COLORS.primary }}>添加数据项</Text>
                    </View>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = {
    propertyGridItem: {
        width: "48%",
        marginBottom: 20,
    },
};
