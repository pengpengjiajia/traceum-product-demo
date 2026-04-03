import React from "react";
import { View, Text, TextInput } from "react-native";
import { Image } from 'expo-image';
import { Ionicons } from "@expo/vector-icons";
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import DialogModal from '@shared/components/ui/DialogModal';
import Bounceable from '@shared/components/ui/Bounceable';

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
    const ac = useAdaptiveColors('schedule');
    return (
        <DialogModal visible={visible} onClose={onCancel}>
            {/* 标题区域 */}
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Text style={{ fontSize: 22, marginRight: 8 }}>👋</Text>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: ac.text1 }}>
                        和它道个别
                    </Text>
                </View>
                <Text style={{ fontSize: 13, color: ac.text3, textAlign: 'center', lineHeight: 20 }}>
                    留下最后一笔记录吧
                </Text>
            </View>

            {/* 反思输入框 */}
            <TextInput
                style={{
                    backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F8F8FA',
                    borderRadius: 16,
                    padding: 16,
                    fontSize: 15,
                    color: ac.text1,
                    minHeight: 90,
                    textAlignVertical: 'top',
                    marginBottom: 12,
                }}
                placeholder="可以留空，也可以写下你的感悟..."
                placeholderTextColor={ac.isDark ? '#636366' : '#C7C7CC'}
                multiline
                value={farewellReflection}
                onChangeText={setFarewellReflection}
            />

            {/* 照片区域 */}
            <View style={{ flexDirection: 'row', marginBottom: 20, gap: 8, flexWrap: 'wrap' }}>
                {farewellImages.map((uri, idx) => (
                    <View key={idx} style={{ position: 'relative' }}>
                        <Image source={uri} style={{ width: 60, height: 60, borderRadius: 8 }} contentFit="cover" />
                        <Bounceable
                            onPress={() => setFarewellImages(prev => prev.filter((_, i) => i !== idx))}
                            style={{
                                position: 'absolute', top: -6, right: -6,
                                width: 20, height: 20, borderRadius: 10,
                                backgroundColor: '#FF3B30',
                                justifyContent: 'center', alignItems: 'center',
                            }}
                        >
                            <Ionicons name="close" size={12} color="#FFF" />
                        </Bounceable>
                    </View>
                ))}
                <Bounceable
                    onPress={() => handleAddImage((uri) => setFarewellImages(prev => [...prev, uri]))}
                    contentStyle={{
                        width: 60, height: 60, borderRadius: 8,
                        backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F5F5F7',
                        justifyContent: 'center', alignItems: 'center',
                        borderWidth: 1.5, borderColor: ac.isDark ? '#48484A' : '#E5E5EA', borderStyle: 'dashed',
                    }}
                >
                    <Ionicons name="camera-outline" size={22} color="#8E8E93" />
                </Bounceable>
            </View>

            {/* 按钮区域 */}
            <View style={{ gap: 10 }}>
                {item?.id && (
                    <Bounceable
                        onPress={onFarewellAndIterate}
                        contentStyle={{
                            backgroundColor: '#1C1C1E',
                            borderRadius: 16,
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
                    </Bounceable>
                )}

                <Bounceable
                    onPress={onConfirmFarewell}
                    contentStyle={{
                        backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F5F5F7',
                        borderRadius: 16,
                        paddingVertical: 14,
                        alignItems: 'center',
                    }}
                >
                    <Text style={{ color: ac.text2, fontSize: 15, fontWeight: '500' }}>仅告别</Text>
                </Bounceable>

                <Bounceable
                    onPress={onCancel}
                    contentStyle={{ paddingVertical: 8, alignItems: 'center' }}
                >
                    <Text style={{ color: '#C7C7CC', fontSize: 13 }}>取消</Text>
                </Bounceable>
            </View>
        </DialogModal>
    );
}
