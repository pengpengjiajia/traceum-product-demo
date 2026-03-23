import React from "react";
import { View, Text, Modal, FlatList } from "react-native";
import Bounceable from '@shared/components/ui/Bounceable';

/**
 * CategoryPickerModal
 * 归入分类选择器：用于心愿单实体「已购买」后选择目标分类。
 */
export default function CategoryPickerModal({ visible, categories, onSelect, onClose }) {
    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
            presentationStyle="pageSheet"
        >
            <View
                style={{
                    flex: 1,
                    backgroundColor: "#FFF",
                    padding: 20,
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
                    style={{ flex: 1 }}
                    initialNumToRender={10}
                    renderItem={({ item }) => (
                        <Bounceable
                            style={{ padding: 15, borderBottomWidth: 1, borderBottomColor: "#EEE" }}
                            onPress={() => onSelect(item.id)}
                        >
                            <View style={{ flexDirection: "row", alignItems: "center" }}>
                                <Text style={{ fontSize: 24, marginRight: 10 }}>{item.icon}</Text>
                                <Text style={{ fontSize: 16 }}>{item.title}</Text>
                            </View>
                        </Bounceable>
                    )}
                />
            </View>
        </Modal>
    );
}
