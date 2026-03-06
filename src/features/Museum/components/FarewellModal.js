import React from "react";
import {
    View, Text, Image, TextInput, TouchableOpacity, Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

/**
 * FarewellModal
 * 告别反思弹窗：支持写入文字反思、选图，以及「告别并迭代」/「仅告别」两种操作。
 */
export default function FarewellModal({
    visible,
    item,
    farewellReflection,
    setFarewellReflection,
    farewellImages,
    setFarewellImages,
    onConfirmFarewell,
    onFarewellAndIterate,
    onCancel,
    handleAddImage,
}) {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onCancel}
        >
            <TouchableOpacity
                style={{
                    flex: 1,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingHorizontal: 28,
                }}
                activeOpacity={1}
                onPress={onCancel}
            >
                <TouchableOpacity activeOpacity={1} onPress={() => { }}>
                    <View
                        style={{
                            backgroundColor: '#FFF',
                            borderRadius: 24,
                            paddingHorizontal: 24,
                            paddingTop: 28,
                            paddingBottom: 28,
                            width: '100%',
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 8 },
                            shadowOpacity: 0.15,
                            shadowRadius: 24,
                            elevation: 10,
                        }}
                    >
                        {/* 标题区域 */}
                        <View style={{ alignItems: 'center', marginBottom: 20 }}>
                            <Text style={{ fontSize: 36, marginBottom: 10 }}>🍂</Text>
                            <Text style={{ fontSize: 18, fontWeight: '700', color: '#1C1C1E', marginBottom: 6 }}>
                                和它道个别
                            </Text>
                            <Text style={{ fontSize: 13, color: '#8E8E93', textAlign: 'center', lineHeight: 20 }}>
                                留下最后一笔记录吧
                            </Text>
                        </View>

                        {/* 反思输入框 */}
                        <TextInput
                            style={{
                                backgroundColor: '#F8F8FA',
                                borderRadius: 16,
                                padding: 16,
                                fontSize: 15,
                                color: '#1C1C1E',
                                minHeight: 90,
                                textAlignVertical: 'top',
                                marginBottom: 12,
                            }}
                            placeholder="可以留空，也可以写下你的感悟..."
                            placeholderTextColor="#C7C7CC"
                            multiline
                            value={farewellReflection}
                            onChangeText={setFarewellReflection}
                        />

                        {/* 照片区域 */}
                        <View style={{ flexDirection: 'row', marginBottom: 20, gap: 8, flexWrap: 'wrap' }}>
                            {farewellImages.map((uri, idx) => (
                                <View key={idx} style={{ position: 'relative' }}>
                                    <Image source={{ uri }} style={{ width: 60, height: 60, borderRadius: 10 }} />
                                    <TouchableOpacity
                                        onPress={() => setFarewellImages(prev => prev.filter((_, i) => i !== idx))}
                                        style={{
                                            position: 'absolute', top: -6, right: -6,
                                            width: 20, height: 20, borderRadius: 10,
                                            backgroundColor: '#FF3B30',
                                            justifyContent: 'center', alignItems: 'center',
                                        }}
                                    >
                                        <Ionicons name="close" size={12} color="#FFF" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                            <TouchableOpacity
                                onPress={() => handleAddImage((uri) => setFarewellImages(prev => [...prev, uri]))}
                                style={{
                                    width: 60, height: 60, borderRadius: 10,
                                    backgroundColor: '#F5F5F7',
                                    justifyContent: 'center', alignItems: 'center',
                                    borderWidth: 1.5, borderColor: '#E5E5EA', borderStyle: 'dashed',
                                }}
                            >
                                <Ionicons name="camera-outline" size={22} color="#8E8E93" />
                            </TouchableOpacity>
                        </View>

                        {/* 按钮区域 */}
                        <View style={{ gap: 10 }}>
                            {item?.id && (
                                <TouchableOpacity
                                    onPress={onFarewellAndIterate}
                                    style={{
                                        backgroundColor: '#1C1C1E',
                                        borderRadius: 14,
                                        paddingVertical: 14,
                                        alignItems: 'center',
                                        flexDirection: 'row',
                                        justifyContent: 'center',
                                        gap: 8,
                                    }}
                                >
                                    <Ionicons name="repeat" size={17} color="#FFF" />
                                    <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '600' }}>
                                        告别并迭代
                                    </Text>
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                onPress={onConfirmFarewell}
                                style={{
                                    backgroundColor: '#F5F5F7',
                                    borderRadius: 14,
                                    paddingVertical: 14,
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: '#8E8E93', fontSize: 15, fontWeight: '500' }}>仅告别</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={onCancel}
                                style={{ paddingVertical: 8, alignItems: 'center' }}
                            >
                                <Text style={{ color: '#C7C7CC', fontSize: 13 }}>取消</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
}
