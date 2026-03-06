import React from "react";
import { View, Text, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import styles from "../screens/HomeScreen.styles";

/**
 * ItemCard
 * 单个实体/物品卡片的渲染。
 * 长按触发拖拽排序（通过 startDrag 回调）。
 */
export const renderItemCardFactory = ({
    navigation, handleSaveItem, handleDeleteItem, handleSaveStack,
    cardDimensions, draggingItem, startDrag,
}) => (item, categoryId) => {
    const isFarewell = item.status === "告别";
    const isNeglected = item.status === "冷落期";
    const isDragging = draggingItem?.item?.id === item.id;

    return (
        <TouchableOpacity
            key={item.id}
            style={[
                styles.card,
                {
                    width: cardDimensions.cardWidth, height: "auto",
                    backgroundColor: "transparent", borderRadius: 0,
                    justifyContent: "flex-start", flexDirection: "column",
                    shadowOpacity: 0, elevation: 0, alignItems: "flex-start",
                },
                isFarewell && { opacity: 0.5 },
                isNeglected && { opacity: 0.8 },
                isDragging && { opacity: 0.3 },
            ]}
            delayLongPress={400}
            onLongPress={(evt) => {
                if (startDrag) {
                    startDrag(
                        item, categoryId,
                        evt.nativeEvent.pageX, evt.nativeEvent.pageY,
                        cardDimensions.cardWidth, cardDimensions.cardWidth + 40,
                    );
                }
            }}
            onPress={() => {
                if (item.isStack) {
                    navigation.navigate("StackDetail", {
                        stackItem: item,
                        onSave: (updatedStack, deletedChildIds) =>
                            handleSaveStack(categoryId, updatedStack, deletedChildIds),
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
            {/* Image Block */}
            <View
                style={{
                    width: cardDimensions.cardWidth, height: cardDimensions.cardWidth,
                    backgroundColor: "rgba(255,255,255,0.9)", borderRadius: 16,
                    overflow: "hidden", justifyContent: "center", alignItems: "center",
                    position: "relative",
                    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
                }}
            >
                {item.image ? (
                    <Image
                        source={{ uri: item.image }}
                        style={{ width: "100%", height: "100%" }}
                        resizeMode="cover"
                    />
                ) : (
                    <LinearGradient
                        colors={['#F8F0E8', '#EFE8E0']}
                        style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
                    >
                        <Ionicons name="cube-outline" size={28} color="#C8B8A8" />
                    </LinearGradient>
                )}
                {/* 关联想法徽章 */}
                {item.linkCount > 0 && (
                    <View style={{
                        position: 'absolute', top: 6, right: 6,
                        backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10,
                        paddingHorizontal: 6, paddingVertical: 2,
                        flexDirection: 'row', alignItems: 'center',
                    }}>
                        <Text style={{ fontSize: 9, color: '#FFF' }}>💭 {item.linkCount}</Text>
                    </View>
                )}
            </View>

            {/* Text Block */}
            <View style={{ marginTop: 8, width: "100%", justifyContent: "center", paddingHorizontal: 2 }}>
                <Text
                    numberOfLines={1}
                    style={{ fontSize: 12, color: "#1C1C1E", letterSpacing: 0.2, textAlign: "center", marginBottom: 2 }}
                >
                    {item.title}
                </Text>
                <Text
                    numberOfLines={1}
                    style={{ fontSize: 10, color: "#8E8E93", textAlign: "center" }}
                >
                    {item.subtitle || " "}
                </Text>
            </View>
        </TouchableOpacity>
    );
};

/**
 * AddCard
 * 添加新实体的虚线卡片。
 */
export const renderAddCardFactory = ({
    navigation, handleSaveItem, cardDimensions,
}) => (categoryId) => {
    return (
        <TouchableOpacity
            key="add_btn"
            style={[
                styles.card,
                {
                    width: cardDimensions.cardWidth, height: cardDimensions.cardWidth,
                    backgroundColor: "transparent", borderRadius: 16,
                    borderWidth: 1.5, borderColor: "#D4D4D8", borderStyle: "dashed",
                    justifyContent: "center", alignItems: "center",
                },
            ]}
            onPress={() =>
                navigation.navigate("AddItem", {
                    categoryTitle: "新实体",
                    onSave: (newItem) => handleSaveItem(categoryId, newItem),
                })
            }
        >
            <View style={{ justifyContent: "center", alignItems: "center" }}>
                <Ionicons name="add" size={28} color="#A1A1AA" />
            </View>
        </TouchableOpacity>
    );
};
