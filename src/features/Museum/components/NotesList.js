import React from "react";
import { View, Text, ScrollView } from "react-native";
import { Image } from 'expo-image';
import { Ionicons } from "@expo/vector-icons";
import Bounceable from '@shared/components/ui/Bounceable';

const COLORS = {
    primaryText: '#1C1C1E',
    secondaryText: '#8E8E93',
    accent: '#007AFF',
};

/**
 * NotesList
 * 渲染实体小记列表（combinedNotes），包含空状态提示。
 */
export default function NotesList({ combinedNotes, onEditNote }) {
    if (combinedNotes.length === 0) {
        return (
            <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                <Text style={{ fontSize: 14, color: COLORS.secondaryText }}>
                    留白，也是一种记录
                </Text>
            </View>
        );
    }

    return (
        <>
            {combinedNotes.map((noteItem) => (
                <Bounceable
                    key={noteItem.id}
                    style={{
                        flexDirection: "row",
                        padding: 12,
                        backgroundColor: "#FFF",
                        borderRadius: 12,
                        marginBottom: 10,
                        borderWidth: 1,
                        borderColor: "#EEE",
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.05,
                        shadowRadius: 2,
                        elevation: 1,
                    }}
                    onPress={() => onEditNote(noteItem)}
                >
                    {/* Icon Column */}
                    <View style={{ marginRight: 10, marginTop: 2 }}>
                        <Ionicons
                            name={noteItem.source === "auto" ? "time-outline" : "document-text-outline"}
                            size={18}
                            color={noteItem.source === "auto" ? COLORS.secondaryText : COLORS.accent}
                        />
                    </View>

                    {/* Content Column */}
                    <View style={{ flex: 1 }}>
                        {/* Header Row: Title / Date */}
                        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                                <Text
                                    style={{ fontSize: 15, fontWeight: "600", color: COLORS.primaryText, marginRight: 6 }}
                                    numberOfLines={1}
                                >
                                    {noteItem.title || "实体小记"}
                                </Text>
                                {noteItem.source === "auto" && (
                                    <View style={{ backgroundColor: "#F0F0F0", paddingHorizontal: 4, borderRadius: 3 }}>
                                        <Text style={{ fontSize: 10, color: "#999" }}>自动</Text>
                                    </View>
                                )}
                            </View>
                            <Text style={{ fontSize: 12, color: COLORS.secondaryText }}>{noteItem.date}</Text>
                        </View>

                        {/* Content */}
                        <Text style={{ fontSize: 14, color: "#666", lineHeight: 20 }} numberOfLines={3}>
                            {noteItem.content}
                        </Text>

                        {/* Images */}
                        {noteItem.images && Array.isArray(noteItem.images) && noteItem.images.length > 0 && (
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                                {noteItem.images.map((img, idx) => (
                                    <Image
                                        key={idx}
                                        source={img}
                                        style={{ width: 60, height: 60, borderRadius: 8, marginRight: 8, backgroundColor: "#FAFAFA" }}
                                        contentFit="cover"
                                    />
                                ))}
                            </ScrollView>
                        )}
                    </View>
                </Bounceable>
            ))}
        </>
    );
}
