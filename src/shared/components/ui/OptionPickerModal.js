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
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    TextInput,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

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
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                activeOpacity={1}
                onPress={onClose}
                style={{
                    flex: 1,
                    backgroundColor: "rgba(0,0,0,0.35)",
                    justifyContent: "flex-end",
                }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
                        <View
                            style={{
                                backgroundColor: "#FFF",
                                borderTopLeftRadius: 24,
                                borderTopRightRadius: 24,
                                paddingTop: 20,
                                paddingBottom: 16,
                                paddingHorizontal: 20,
                            }}
                        >
                            {/* 标题区域 */}
                            <View style={{ alignItems: "center", marginBottom: 16 }}>
                                <Text
                                    style={{
                                        fontSize: 16,
                                        fontWeight: "700",
                                        color: "#1C1C1E",
                                        letterSpacing: 0.3,
                                    }}
                                >
                                    {title}
                                </Text>
                                {subtitle ? (
                                    <Text
                                        style={{
                                            fontSize: 13,
                                            color: "#8E8E93",
                                            marginTop: 4,
                                        }}
                                    >
                                        {subtitle}
                                    </Text>
                                ) : null}
                            </View>

                            {/* 文本输入模式 */}
                            {showInput ? (
                                <View style={{ marginBottom: 12 }}>
                                    <TextInput
                                        style={{
                                            fontSize: 15,
                                            color: "#1C1C1E",
                                            backgroundColor: "#F5F5F7",
                                            borderRadius: 12,
                                            paddingHorizontal: 16,
                                            paddingVertical: 12,
                                        }}
                                        placeholder={inputPlaceholder}
                                        placeholderTextColor="#C7C7CC"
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
                                    <TouchableOpacity
                                        onPress={() => {
                                            if (inputValue?.trim()) {
                                                onInputSubmit?.(inputValue.trim());
                                            }
                                        }}
                                        style={{
                                            backgroundColor: "#1C1C1E",
                                            borderRadius: 12,
                                            paddingVertical: 14,
                                            alignItems: "center",
                                            marginTop: 10,
                                        }}
                                    >
                                        <Text
                                            style={{
                                                color: "#FFF",
                                                fontSize: 15,
                                                fontWeight: "600",
                                            }}
                                        >
                                            {inputSubmitLabel}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                /* 选项列表 */
                                <View style={{ gap: 6 }}>
                                    {options.map((opt, index) => (
                                        <TouchableOpacity
                                            key={index}
                                            onPress={opt.onPress}
                                            style={{
                                                flexDirection: "row",
                                                alignItems: "center",
                                                paddingVertical: 14,
                                                paddingHorizontal: 16,
                                                backgroundColor: "#F5F5F7",
                                                borderRadius: 14,
                                            }}
                                        >
                                            {opt.icon ? (
                                                <Text style={{ fontSize: 16, marginRight: 10 }}>
                                                    {opt.icon}
                                                </Text>
                                            ) : null}
                                            <Text
                                                style={{
                                                    fontSize: 15,
                                                    color: "#1C1C1E",
                                                    fontWeight: "500",
                                                }}
                                            >
                                                {opt.label}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            )}

                            {/* 取消按钮 */}
                            <TouchableOpacity
                                onPress={onClose}
                                style={{
                                    marginTop: 6,
                                    paddingVertical: 12,
                                    alignItems: "center",
                                }}
                            >
                                <Text style={{ fontSize: 14, color: "#C7C7CC" }}>取消</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableOpacity>
                </KeyboardAvoidingView>
            </TouchableOpacity>
        </Modal>
    );
}
