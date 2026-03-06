import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

/**
 * IterationLinksSection
 * 显示实体的前任 / 继任关联卡片，点击可跳转到对应实体详情。
 */
export default function IterationLinksSection({ iterationLinks, navigation, route }) {
    if (!iterationLinks.predecessor && !iterationLinks.successor) return null;

    return (
        <View style={{ paddingHorizontal: 20, marginBottom: 10 }}>
            {/* 前任 */}
            {iterationLinks.predecessor && (
                <TouchableOpacity
                    onPress={() => {
                        navigation.push("AddItem", {
                            item: iterationLinks.predecessor,
                            categoryTitle: "前任",
                            onSave: route.params?.onSave,
                            onDelete: route.params?.onDelete,
                        });
                    }}
                    style={{
                        flexDirection: 'row', alignItems: 'center',
                        backgroundColor: '#F8F8FA', borderRadius: 14,
                        padding: 12, marginBottom: 8,
                    }}
                >
                    {iterationLinks.predecessor.image ? (
                        <Image
                            source={{ uri: iterationLinks.predecessor.image }}
                            style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }}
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
                        <Text style={{ fontSize: 11, color: '#8E8E93', marginBottom: 2 }}>前任</Text>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#1C1C1E' }} numberOfLines={1}>
                            {iterationLinks.predecessor.title}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                </TouchableOpacity>
            )}

            {/* 继任 */}
            {iterationLinks.successor && (
                <TouchableOpacity
                    onPress={() => {
                        navigation.push("AddItem", {
                            item: iterationLinks.successor,
                            categoryTitle: "继任",
                            onSave: route.params?.onSave,
                            onDelete: route.params?.onDelete,
                        });
                    }}
                    style={{
                        flexDirection: 'row', alignItems: 'center',
                        backgroundColor: '#F8F8FA', borderRadius: 14,
                        padding: 12,
                    }}
                >
                    {iterationLinks.successor.image ? (
                        <Image
                            source={{ uri: iterationLinks.successor.image }}
                            style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }}
                        />
                    ) : (
                        <View style={{
                            width: 36, height: 36, borderRadius: 8, marginRight: 10,
                            backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center',
                        }}>
                            <Ionicons name="arrow-forward" size={16} color="#4CAF50" />
                        </View>
                    )}
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 11, color: '#8E8E93', marginBottom: 2 }}>继任</Text>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#1C1C1E' }} numberOfLines={1}>
                            {iterationLinks.successor.title}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                </TouchableOpacity>
            )}
        </View>
    );
}
