import React from "react";
import { View, Text } from "react-native";
import { Image } from 'expo-image';
import { Ionicons } from "@expo/vector-icons";
import Bounceable from '@shared/components/ui/Bounceable';
import { useLanguage } from "@shared/i18n";

/**
 * IterationLinksSection
 * 显示实体的旧物 / 接替关联卡片，点击可跳转到对应实体详情。
 */
export default function IterationLinksSection({ iterationLinks, navigation, route }) {
    const { t } = useLanguage();

    if (!iterationLinks.predecessor && !iterationLinks.successor) return null;

    const oldItemLabel = t("warehouse.detail.oldItem", "旧物");
    const successorLabel = t("warehouse.detail.successor", "接替");

    return (
        <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
            {/* 旧物 */}
            {iterationLinks.predecessor && (
                <Bounceable
                    onPress={() => {
                        navigation.push("AddItem", {
                            item: iterationLinks.predecessor,
                            categoryTitle: oldItemLabel,
                            onSave: route.params?.onSave,
                            onDelete: route.params?.onDelete,
                        });
                    }}
                    style={{
                        backgroundColor: '#F4F5F9', borderRadius: 20,
                        padding: 12, marginBottom: 8,
                    }}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {iterationLinks.predecessor.image ? (
                            <Image
                                source={iterationLinks.predecessor.image}
                                style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }}
                                contentFit="cover"
                            />
                        ) : (
                            <View style={{
                                width: 36, height: 36, borderRadius: 8, marginRight: 10,
                                backgroundColor: '#EFEFEF', justifyContent: 'center', alignItems: 'center',
                            }}>
                                <Ionicons name="arrow-back" size={16} color="#999" />
                            </View>
                        )}
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11, color: '#8E8E93', marginBottom: 2 }}>
                                {oldItemLabel}
                            </Text>
                            <Text style={{ fontSize: 15, fontWeight: '600', color: '#1C1C1E' }} numberOfLines={1}>
                                {iterationLinks.predecessor.title}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                    </View>
                </Bounceable>
            )}

            {/* 接替 */}
            {iterationLinks.successor && (
                <Bounceable
                    onPress={() => {
                        navigation.push("AddItem", {
                            item: iterationLinks.successor,
                            categoryTitle: successorLabel,
                            onSave: route.params?.onSave,
                            onDelete: route.params?.onDelete,
                        });
                    }}
                    style={{
                        backgroundColor: '#F4F5F9', borderRadius: 20,
                        padding: 12,
                    }}
                >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {iterationLinks.successor.image ? (
                            <Image
                                source={iterationLinks.successor.image}
                                style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }}
                                contentFit="cover"
                            />
                        ) : (
                            <View style={{
                                width: 36, height: 36, borderRadius: 8, marginRight: 10,
                                backgroundColor: 'rgba(60,60,67,0.08)', justifyContent: 'center', alignItems: 'center',
                            }}>
                                <Ionicons name="arrow-forward" size={16} color="#4CAF50" />
                            </View>
                        )}
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11, color: '#8E8E93', marginBottom: 2 }}>
                                {successorLabel}
                            </Text>
                            <Text style={{ fontSize: 15, fontWeight: '600', color: '#1C1C1E' }} numberOfLines={1}>
                                {iterationLinks.successor.title}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                    </View>
                </Bounceable>
            )}
        </View>
    );
}
