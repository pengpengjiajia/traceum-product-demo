import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from 'expo-image';
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Bounceable from "@shared/components/ui/Bounceable";
import PushPin from "@shared/components/ui/PushPin";

/**
 * ItemCard
 * 极简高端的实体/物品卡片
 * - 物理弹簧按压感
 * - 深邃悬浮阴影
 * - 极细内边框
 * - 编辑模式：选中/取消选中（✓ 勾选标记）
 *
 * 性能注意：selectedIdsRef 使用 ref 传递而非 value，
 * 避免每次选中/取消时重建整个 FlatList 的 renderItem 闭包。
 */
export const renderItemCardFactory = ({
    navigation, handleSaveItem, handleDeleteItem, handleSaveStack,
    cardDimensions, isEditing, selectedIdsRef, onToggleSelectRef, isDarkBg,
    onCardLongPress,
}) => (item, categoryId) => {
    const isFarewell = item.status === "告别";
    const isNeglected = item.status === "冷落期";
    const isSelected = isEditing && selectedIdsRef?.current?.has(item.id);

    return (
        <Bounceable
            key={item.id}
            scaleTo={0.93}
            haptic={true}
            style={{
                width: cardDimensions.cardWidth, height: "auto",
                backgroundColor: "transparent",
                justifyContent: "flex-start", flexDirection: "column",
                alignItems: "center", marginBottom: 2,
                opacity: isFarewell ? 0.5 : isNeglected ? 0.8 : 1,
            }}
            onLongPress={onCardLongPress ? (e) => {
                const { pageX, pageY } = e.nativeEvent;
                onCardLongPress(item, pageX, pageY);
            } : undefined}
            delayLongPress={300}
            onPress={() => {
                if (isEditing) {
                    onToggleSelectRef?.current?.(item.id);
                    return;
                }
                if (item.isStack) {
                    navigation.navigate("AddItem", {
                        item,
                        categoryTitle: "实体组合",
                        onSave: (updatedStack) =>
                            handleSaveStack(categoryId, updatedStack, updatedStack._deletedChildIds || []),
                        onDelete: () => handleDeleteItem(categoryId, item.id),
                    });
                } else {
                    navigation.navigate("AddItem", {
                        item, categoryTitle: "实体详情",
                        onSave: (newItem) => handleSaveItem(categoryId, newItem),
                        onDelete: () => handleDeleteItem(categoryId, item.id),
                    });
                }
            }}
        >
            {/* Image Block: 三层弥散阴影 + 边缘高光 */}
            {/* 第3层：氛围光（最远·大模糊·极淡） */}
            <View style={{
                width: cardDimensions.cardWidth, height: cardDimensions.cardWidth,
                borderRadius: cardDimensions.imageRadius || 18,
                borderCurve: 'continuous',
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.06 * 0.3,
                shadowRadius: 3 * 2.5,
                elevation: 1,
            }}>
            {/* 第2层：弥散光（中层·中等模糊） */}
            <View style={{
                width: '100%', height: '100%',
                borderRadius: cardDimensions.imageRadius || 18,
                borderCurve: 'continuous',
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.06 * 0.4,
                shadowRadius: 3 * 1.2,
            }}>
            {/* 第1层：本影（最近·锐利）+ 内容容器 */}
            <View style={{
                width: '100%', height: '100%',
                borderRadius: cardDimensions.imageRadius || 18,
                borderCurve: 'continuous',
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.06,
                shadowRadius: 3,
                elevation: 3,
            }}>
                <View
                    style={{
                        ...StyleSheet.absoluteFillObject,
                        backgroundColor: isDarkBg ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                        borderRadius: cardDimensions.imageRadius || 18,
                        borderCurve: "continuous",
                        overflow: "hidden", justifyContent: "center", alignItems: "center",
                        // 边缘高光：顶部白、底部暗 — 模拟环境光
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: isDarkBg ? 'rgba(255,255,255,0.12)' : 'rgba(150,150,150,0.12)',
                        borderBottomColor: isDarkBg ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                    }}
                >
                    {/* Stack collage or single image */}
                    {item.isStack && item.children && item.children.length > 0 ? (
                        <View style={{ width: '100%', height: '100%', flexDirection: 'row', flexWrap: 'wrap' }}>
                            {[0, 1, 2, 3].map((idx) => {
                                const child = item.children[idx];
                                const isLeft = idx % 2 === 0;
                                const isTop = idx < 2;
                                return (
                                    <View key={child?.id || `empty_${idx}`} style={{
                                        width: '50%', height: '50%',
                                        borderRightWidth: isLeft ? StyleSheet.hairlineWidth : 0,
                                        borderBottomWidth: isTop ? StyleSheet.hairlineWidth : 0,
                                        borderColor: 'rgba(255,255,255,0.5)',
                                    }}>
                                        {child?.image ? (
                                            <Image source={child.image} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                                        ) : (
                                            <LinearGradient
                                                colors={isDarkBg ? ['#2C2C2E', '#3A3A3C'] : ['#FDFBFB', '#EBEDEE']}
                                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                                                style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
                                            >
                                                {child ? (
                                                    <Ionicons name="cube-outline" size={16} color={isDarkBg ? '#6E6E73' : '#C4C8CC'} />
                                                ) : null}
                                            </LinearGradient>
                                        )}
                                    </View>
                                );
                            })}
                            {item.children.length > 4 && (
                                <View style={{
                                    position: 'absolute', bottom: 4, right: 4,
                                    backgroundColor: 'rgba(28,28,30,0.5)', borderRadius: 6,
                                    paddingHorizontal: 5, paddingVertical: 2,
                                }}>
                                    <Text style={{ fontSize: 9, color: '#FFF', fontWeight: '600' }}>+{item.children.length - 4}</Text>
                                </View>
                            )}
                        </View>
                    ) : item.image ? (
                        <Image
                            source={item.image}
                            style={{ width: "100%", height: "100%", backgroundColor: isDarkBg ? '#2C2C2E' : '#F0F0F0' }}
                            contentFit="cover"
                        />
                    ) : (
                        <LinearGradient
                            colors={isDarkBg ? ['#2C2C2E', '#3A3A3C'] : ['#FDFBFB', '#EBEDEE']}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
                        >
                            <Ionicons name="cube-outline" size={32} color={isDarkBg ? '#6E6E73' : '#C4C8CC'} />
                        </LinearGradient>
                    )}
                </View>



                {/* 关联想法徽章（编辑模式隐藏） - 放在外层以避免被裁切 */}
                {!isEditing && item.linkCount > 0 && (
                    <View style={{
                        position: 'absolute', top: 8, right: 8,
                        backgroundColor: 'rgba(28,28,30,0.45)', borderRadius: 8,
                        paddingHorizontal: 7, paddingVertical: 3,
                        flexDirection: 'row', alignItems: 'center',
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: 'rgba(255,255,255,0.2)'
                    }}>
                        <Text style={{ fontSize: 11, color: '#FFF', fontWeight: '600', letterSpacing: 0.3 }}>{item.linkCount}</Text>
                    </View>
                )}
                {/* 编辑模式选中勾选 - 放在外层以避免被裁切 */}
                {isEditing && (
                    <View style={{
                        position: 'absolute', top: 6, right: 6,
                        width: 24, height: 24, borderRadius: 12,
                        backgroundColor: isSelected ? '#1C1C1E' : 'rgba(0,0,0,0.15)',
                        borderWidth: 2,
                        borderColor: isSelected ? '#1C1C1E' : 'rgba(255,255,255,0.8)',
                        justifyContent: 'center', alignItems: 'center',
                    }}>
                        {isSelected && (
                            <Ionicons name="checkmark" size={16} color="#FFF" />
                        )}
                    </View>
                )}
            </View>
            </View>
            </View>

            {/* Text Block - 命名即觉知 */}
            <View style={{ marginTop: 10, width: cardDimensions.cardWidth, justifyContent: "center", alignItems: "center", paddingHorizontal: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' }}>
                <Text
                    numberOfLines={1}
                    style={{ 
                        fontSize: 13, 
                        color: isDarkBg ? '#F5F5F7' : '#1C1C1E', 
                        fontFamily: 'NotoSerifSC_700Bold',
                        letterSpacing: 0.3,
                        textAlign: "center",
                        marginBottom: 2,
                        textShadowColor: isDarkBg ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.1)',
                        textShadowOffset: { width: 0, height: 1 },
                        textShadowRadius: 2,
                        flexShrink: 1,
                    }}
                >
                    {item.title}
                </Text>
                {item.isPinned && (
                    <Ionicons 
                        name="pin" 
                        size={14} 
                        color="#6366F1" 
                        style={{ 
                            padding: 8,
                            marginLeft: -4,
                            marginTop: -5,
                            textShadowColor: 'rgba(99,102,241,0.95)',
                            textShadowOffset: { width: 0, height: 0 },
                            textShadowRadius: 8,
                        }} 
                    />
                )}
                </View>
                {!!item.subtitle && (
                    <Text
                        numberOfLines={1}
                        style={{
                            fontSize: 10,
                            color: isDarkBg ? '#AEAEB2' : '#8E8E93',
                            textAlign: "center",
                            letterSpacing: 0.2,
                            textShadowColor: isDarkBg ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.06)',
                            textShadowOffset: { width: 0, height: 1 },
                            textShadowRadius: 1,
                        }}
                    >
                        {item.subtitle}
                    </Text>
                )}
            </View>
        </Bounceable>
    );
};
