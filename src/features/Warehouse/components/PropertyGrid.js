import React from "react";
import { Alert, View, Text, TextInput } from "react-native";
import Bounceable from '@shared/components/ui/Bounceable';
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import { prompt } from "@shared/services/platformDialogs";
import { FONT } from "@shared/theme";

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
    onOpenCalendar,
    openPicker,
}) {
    const genId = () =>
        'prop_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);

    const handleAddProperty = () => {
        openPicker({
            title: '添加数据项',
            subtitle: '请选择数据项的类型',
            showInput: false,
            options: [
                {
                    icon: '📅', label: '日期',
                    onPress: () => openPicker({
                        title: '添加日期项',
                        subtitle: '如：购买日期、保修截止',
                        showInput: true,
                        options: [],
                        inputPlaceholder: '请输入名称',
                        inputSubmitLabel: '添加',
                        onInputSubmit: (label) => {
                            setBasicProperties(p => [...p, { id: genId(), label, value: '', type: 'date' }]);
                        },
                    }),
                },
                {
                    icon: '💴', label: '价格',
                    onPress: () => {
                        const hasPriceProp = basicProperties.some((prop) => prop.type === "price");
                        if (hasPriceProp) {
                            Alert.alert(
                                "已存在价格项",
                                "实体详情里只保留一个价格数据箱，后续会结合日期生成价格相关回望数据。",
                            );
                            return;
                        }

                        openPicker({
                            title: '添加价格项',
                            subtitle: '如：入手价、买入价',
                            showInput: true,
                            options: [],
                            inputPlaceholder: '请输入名称',
                            inputSubmitLabel: '添加',
                            onInputSubmit: (label) => {
                                setBasicProperties((prev) => {
                                    const next = [...prev];
                                    const dateIdx = next.findIndex((prop) => prop.type === "date");
                                    const insertIdx = dateIdx >= 0 ? dateIdx + 1 : 0;
                                    next.splice(insertIdx, 0, {
                                        id: genId(),
                                        label,
                                        value: '',
                                        type: 'price',
                                    });
                                    return next;
                                });
                            },
                        });
                    },
                },
                {
                    icon: '🔢', label: '数字',
                    onPress: () => openPicker({
                        title: '添加数字项',
                        subtitle: '如：重量、数量、容量',
                        showInput: true,
                        options: [],
                        inputPlaceholder: '请输入名称',
                        inputSubmitLabel: '添加',
                        onInputSubmit: (label) => {
                            setBasicProperties(p => [...p, { id: genId(), label, value: '', type: 'number' }]);
                        },
                    }),
                },
                {
                    icon: '✏️', label: '文本',
                    onPress: () => openPicker({
                        title: '添加文本项',
                        subtitle: '如：品牌、材质、尺码',
                        showInput: true,
                        options: [],
                        inputPlaceholder: '请输入名称',
                        inputSubmitLabel: '添加',
                        onInputSubmit: (label) => {
                            setBasicProperties(p => [...p, { id: genId(), label, value: '', type: 'text' }]);
                        },
                    }),
                },
            ],
        });
    };

    return (
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingLeft: 8 }}>
            {basicProperties.map((prop, index) => (
                <View key={prop.id} style={styles.propertyGridItem}>
                    {/* 标签行：名称 + 删除按钮 */}
                    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                        <Bounceable
                            disabled={!isBasicInfoEditing}
                            onPress={() => {
                                prompt(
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
                            <Text style={{ fontSize: 13, color: "#666" }}>{prop.label}</Text>
                        </Bounceable>

                        {isBasicInfoEditing && (
                            <InlineIconButton
                                style={{ marginLeft: 4 }}
                                onPress={() => {
                                    setBasicProperties(basicProperties.filter((_, i) => i !== index));
                                }}
                                icon="close-circle"
                                size={20}
                                iconSize={14}
                                color="#FF6B6B"
                            />
                        )}
                    </View>

                    {/* 值渲染：根据 type 显示不同的交互组件 */}
                    {prop.type === "date" ? (
                        <Bounceable
                            onPress={() => onOpenCalendar(index)}
                            style={{ minHeight: 28, justifyContent: "center" }}
                        >
                            <Text
                                style={{
                                    fontSize: prop.value ? FONT.h3 : FONT.body,
                                    fontWeight: prop.value ? undefined : "400",
                                    color: prop.value ? COLORS.primaryText : COLORS.secondaryText,
                                }}
                            >
                                {prop.value ? prop.value.replace(/-/g, ".") : "选择日期"}
                            </Text>
                        </Bounceable>
                    ) : prop.type === "number" || prop.type === "price" ? (
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                            {prop.type === "price" && (
                                <Text style={{
                                    fontSize: 20,
                                                                        color: COLORS.primaryText,
                                    marginRight: 4,
                                }}>¥</Text>
                            )}
                            <TextInput
                                style={{
                                    fontSize: 20,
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
                <InlineCreateAction
                    onPress={handleAddProperty}
                    label="添加数据项"
                    icon="add-circle-outline"
                    color={COLORS.primary}
                    style={{
                        width: "50%",
                        minWidth: 120,
                        marginBottom: 20,
                        justifyContent: "center",
                        flexWrap: "nowrap",
                    }}
                    textStyle={{ fontSize: FONT.caption, flexShrink: 0 }}
                    iconSize={15}
                    numberOfLines={1}
                />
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
