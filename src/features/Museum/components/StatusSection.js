import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles, { COLORS, STATUS_OPTIONS_WISHLIST, STATUS_OPTIONS_STANDARD } from "../screens/AddItemScreen.styles";
import Bounceable from '@shared/components/ui/Bounceable';

/**
 * StatusSection - 实体状态选择区域
 * 从 AddItemScreen 中提取的独立组件
 */
export default function StatusSection({
    status,
    initialStatus,
    isBasicInfoEditing,
    handleDelete,
    handleStatusChange,
    basicProperties,
    setBasicProperties,
    setCategoryPickerVisible,
    setStatus,
}) {
    return (
        <View style={[{ marginBottom: 16, paddingHorizontal: 12 }]}>
            <View
                style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                }}
            >
                <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
                    实体状态
                </Text>
                {isBasicInfoEditing && (
                    <Bounceable
                        onPress={() => setStatus(null)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons name="close-circle-outline" size={20} color="#8E8E93" />
                    </Bounceable>
                )}
            </View>
            <View style={styles.statusButtonsRow}>
                {initialStatus === "待购买" || status === "待购买"
                    ? // Wishlist Mode
                    STATUS_OPTIONS_WISHLIST.map((option) => (
                        <Bounceable
                            key={option.key}
                            style={[
                                styles.statusButtonBase,
                                {
                                    backgroundColor:
                                        status === option.key
                                            ? option.activeColor
                                            : option.color,
                                    borderColor:
                                        status === option.key
                                            ? option.borderColor
                                            : "transparent",
                                },
                            ]}
                            onPress={() => {
                                if (option.key === "已购买") {
                                    const hasDateProp = basicProperties.some(
                                        (p) => p.type === "date",
                                    );
                                    if (!hasDateProp) {
                                        setBasicProperties((prev) => [
                                            {
                                                id: "prop_date_auto",
                                                label: "开始使用",
                                                value: new Date().toISOString().split("T")[0],
                                                type: "date",
                                            },
                                            ...prev,
                                        ]);
                                    }
                                    setCategoryPickerVisible(true);
                                } else {
                                    setStatus("待购买");
                                }
                            }}
                        >
                            <Text style={{ fontSize: 16, marginBottom: 2 }}>
                                {option.icon}
                            </Text>
                            <Text
                                style={[
                                    {
                                        fontSize: 11,
                                        fontWeight: status === option.key ? "600" : "500",
                                        color:
                                            status === option.key
                                                ? "#D69F3A"
                                                : COLORS.secondaryText,
                                    },
                                ]}
                            >
                                {option.label}
                            </Text>
                        </Bounceable>
                    ))
                    : // Standard Mode
                    STATUS_OPTIONS_STANDARD.map((option) => (
                        <Bounceable
                            key={option.key}
                            style={[
                                styles.statusButtonBase,
                                {
                                    backgroundColor:
                                        status === option.key
                                            ? option.activeColor
                                            : option.color,
                                    borderColor:
                                        status === option.key
                                            ? option.borderColor
                                            : "transparent",
                                },
                            ]}
                            onPress={() => handleStatusChange(option.key)}
                        >
                            <Text style={{ fontSize: 16, marginBottom: 4 }}>
                                {option.icon}
                            </Text>
                            <Text
                                style={[
                                    {
                                        fontSize: 11,
                                        fontWeight: status === option.key ? "600" : "500",
                                        color:
                                            status === option.key
                                                ? option.activeTextColor
                                                : "#A0A0A0",
                                    },
                                ]}
                            >
                                {option.label}
                            </Text>
                        </Bounceable>
                    ))}
            </View>
            {['正在使用', '冷落期', '告别', '已购买'].includes(status) && (
                <Text style={styles.statusHintText}>
                    {status === "正在使用" && "实体崭新光亮，发挥价值中"}
                    {status === "冷落期" && "稍显陈旧，暂时被遗忘"}
                    {status === "告别" && "变成一张泛黄的旧照片，封存回忆"}
                    {status === "已购买" && "点击归入分类，正式启用"}
                </Text>
            )}
        </View>
    );
}
