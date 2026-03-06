import React from "react";
import { View, Text, TouchableOpacity, Modal, FlatList } from "react-native";

/**
 * CategoryPickerModal
 * 归入分类选择器：用于心愿单实体「已购买」后选择目标分类。
 */
export default function CategoryPickerModal({ visible, categories, onSelect, onClose }) {
    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View
                style={{
                    flex: 1,
                    backgroundColor: "rgba(0,0,0,0.5)",
                    justifyContent: "flex-end",
                }}
            >
                <View
                    style={{
                        backgroundColor: "#FFF",
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                        padding: 20,
                        maxHeight: "50%",
                    }}
                >
                    <Text
                        style={{
                            fontSize: 18,
                            fontWeight: "bold",
                            marginBottom: 15,
                            textAlign: "center",
                        }}
                    >
                        归入分类
                    </Text>
                    <FlatList
                        data={categories}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={{ padding: 15, borderBottomWidth: 1, borderBottomColor: "#EEE" }}
                                onPress={() => onSelect(item.id)}
                            >
                                <View style={{ flexDirection: "row", alignItems: "center" }}>
                                    <Text style={{ fontSize: 24, marginRight: 10 }}>{item.icon}</Text>
                                    <Text style={{ fontSize: 16 }}>{item.title}</Text>
                                </View>
                            </TouchableOpacity>
                        )}
                    />
                    <TouchableOpacity
                        style={{ padding: 15, marginTop: 10, alignItems: "center" }}
                        onPress={onClose}
                    >
                        <Text style={{ color: "#8E8E93" }}>取消</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}
