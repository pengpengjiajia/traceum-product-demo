/**
 * OptionPickerModal — 可复用的底部选项选择器
 *
 * 替代原生 Alert.alert 的选项弹窗，支持：
 * - 标题 + 副标题
 * - 选项列表（图标 + 文字）
 * - 可选的文本输入模式（替代 Alert.prompt）
 * - 底部取消按钮
 *
 * Props:
 *   visible        : boolean
 *   title          : string
 *   subtitle       : string (optional)
 *   options        : [{ label, icon?, onPress }]
 *   onClose        : () => void
 *   // 文本输入模式（可选）
 *   showInput      : boolean
 *   inputPlaceholder: string
 *   inputValue     : string
 *   onInputChange  : (text) => void
 *   onInputSubmit  : (text) => void
 *   inputSubmitLabel: string
 */

import React from "react";
import { View, Text, TextInput } from "react-native";
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import BottomSheet from './BottomSheet';
import Bounceable from './Bounceable';

export default function OptionPickerModal({
    visible,
    title,
    subtitle,
    options = [],
    onClose,
    showInput = false,
    inputPlaceholder = "",
    inputValue = "",
    onInputChange,
    onInputSubmit,
    inputSubmitLabel = "确认",
}) {
    const ac = useAdaptiveColors('schedule');

    return (
        <BottomSheet visible={visible} onClose={onClose} height={0.4} showGrabber={true}>
            {/* 标题区域 */}
            <View style={{ alignItems: "center", marginBottom: 16, paddingHorizontal: 20 }}>
                <Text
                    style={{
                        fontSize: 17,
                        fontWeight: "700",
                        color: ac.text1,
                        letterSpacing: 0.3,
                    }}
                >
                    {title}
                </Text>
                {subtitle ? (
                    <Text
                        style={{
                            fontSize: 13,
                            color: ac.text3,
                            marginTop: 4,
                        }}
                    >
                        {subtitle}
                    </Text>
                ) : null}
            </View>

            {/* 文本输入模式 */}
            {showInput ? (
                <View style={{ marginBottom: 12, paddingHorizontal: 20 }}>
                    <TextInput
                        style={{
                            fontSize: 15,
                            color: ac.text1,
                            backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F4F5F9',
                            borderRadius: 20,
                            paddingHorizontal: 16,
                            paddingVertical: 12,
                        }}
                        placeholder={inputPlaceholder}
                        placeholderTextColor={ac.isDark ? '#8E8E93' : '#C7C7CC'}
                        value={inputValue}
                        onChangeText={onInputChange}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={() => {
                            if (inputValue?.trim()) {
                                onInputSubmit?.(inputValue.trim());
                            }
                        }}
                    />
                    <Bounceable
                        onPress={() => {
                            if (inputValue?.trim()) {
                                onInputSubmit?.(inputValue.trim());
                            }
                        }}
                        contentStyle={{
                            backgroundColor: ac.isDark ? '#FFFFFF' : '#1C1C1E',
                            borderRadius: 20,
                            paddingVertical: 14,
                            alignItems: "center",
                            marginTop: 10,
                        }}
                    >
                        <Text
                            style={{
                                color: ac.isDark ? '#000' : '#FFF',
                                fontSize: 15,
                                fontWeight: "600",
                            }}
                        >
                            {inputSubmitLabel}
                        </Text>
                    </Bounceable>
                </View>
            ) : (
                /* 选项列表 */
                <View style={{ gap: 6, paddingHorizontal: 20 }}>
                    {options.map((opt, index) => (
                        <Bounceable
                            key={index}
                            onPress={opt.onPress}
                            contentStyle={{
                                flexDirection: "row",
                                alignItems: "center",
                                paddingVertical: 14,
                                paddingHorizontal: 16,
                                backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F4F5F9',
                                borderRadius: 20,
                            }}
                        >
                            {opt.icon ? (
                                <Text style={{ fontSize: 17, marginRight: 10 }}>
                                    {opt.icon}
                                </Text>
                            ) : null}
                            <Text
                                style={{
                                    fontSize: 15,
                                    color: ac.text1,
                                    fontWeight: "500",
                                }}
                            >
                                {opt.label}
                            </Text>
                        </Bounceable>
                    ))}
                </View>
            )}

            {/* 取消按钮 */}
            <Bounceable
                onPress={onClose}
                contentStyle={{
                    marginTop: 6,
                    paddingVertical: 12,
                    alignItems: "center",
                }}
            >
                <Text style={{ fontSize: 15, color: ac.text3 }}>取消</Text>
            </Bounceable>
        </BottomSheet>
    );
}
