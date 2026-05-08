import React from "react";
import { StyleSheet, View, Text, ScrollView } from "react-native";
import { Image } from "expo-image";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { HOME_TEXT, READING } from "@shared/theme";

const COLORS = {
    primaryText: '#1C1C1E',
    secondaryText: '#8E8E93',
    accent: '#007AFF',
};

const getNoteKey = (noteItem, index) => {
    if (noteItem.id !== undefined && noteItem.id !== null && noteItem.id !== "") {
        return `${noteItem.source || "note"}:${noteItem.id}`;
    }

    return [
        noteItem.source || "legacy",
        noteItem.date || "no-date",
        noteItem.title || "untitled",
        noteItem.content || "",
        index,
    ].join(":");
};

/**
 * NotesList
 * 渲染实体小记列表（combinedNotes），包含空状态提示。
 */
export default function NotesList({ combinedNotes, onEditNote }) {
    const { t } = useLanguage();

    if (combinedNotes.length === 0) {
        return (
            <View style={styles.empty}>
                <Text style={styles.emptyText}>
                    {t("warehouse.detail.blankNote", "留白，也是一种记录")}
                </Text>
            </View>
        );
    }

    return (
        <>
            {combinedNotes.map((noteItem, index) => (
                <Bounceable
                    key={getNoteKey(noteItem, index)}
                    style={styles.card}
                    onPress={() => onEditNote(noteItem)}
                >
                    <View style={styles.cardRow}>
                        {/* Content Column */}
                        <View style={styles.contentColumn}>
                            {/* Header Row: Title / Date */}
                            <View style={styles.headerRow}>
                                <View style={styles.titleRow}>
                                    <Text
                                        style={styles.titleText}
                                        numberOfLines={1}
                                    >
                                        {noteItem.title || t("warehouse.detail.entityNotes", "实体小记")}
                                    </Text>
                                    {noteItem.source === "auto" && (
                                        <View style={styles.autoBadge}>
                                            <Text style={styles.autoBadgeText}>
                                                {t("warehouse.detail.auto", "自动")}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                <Text style={styles.dateText}>{noteItem.date}</Text>
                            </View>

                            {/* Content */}
                            <Text style={styles.bodyText} numberOfLines={3}>
                                {noteItem.content}
                            </Text>

                            {/* Images */}
                            {noteItem.images && Array.isArray(noteItem.images) && noteItem.images.length > 0 && (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesRow}>
                                    {noteItem.images.map((img, idx) => (
                                        <Image
                                            key={idx}
                                            source={img}
                                            style={styles.thumbnail}
                                            contentFit="cover"
                                        />
                                    ))}
                                </ScrollView>
                            )}
                        </View>
                    </View>
                </Bounceable>
            ))}
        </>
    );
}

const styles = StyleSheet.create({
    empty: {
        alignItems: "center",
        paddingTop: 24,
        paddingBottom: 4,
    },
    emptyText: {
        ...HOME_TEXT.caption,
        color: COLORS.secondaryText,
    },
    card: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        backgroundColor: "#FFF",
        borderRadius: 20,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: "#EEE",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    cardRow: {
        flexDirection: "row",
    },
    contentColumn: {
        flex: 1,
    },
    headerRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 5,
    },
    titleRow: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        marginRight: 10,
    },
    titleText: {
        fontSize: 13,
        lineHeight: 18,
        fontWeight: "600",
        color: COLORS.primaryText,
        letterSpacing: 0,
        marginRight: 6,
        flexShrink: 1,
    },
    dateText: {
        ...HOME_TEXT.caption,
        color: COLORS.secondaryText,
        fontVariant: ["tabular-nums"],
    },
    bodyText: {
        fontSize: 13,
        lineHeight: 21,
        fontWeight: "500",
        color: READING.body.color,
        letterSpacing: 0,
    },
    autoBadge: {
        backgroundColor: "#F0F0F0",
        paddingHorizontal: 4,
        borderRadius: 3,
    },
    autoBadgeText: {
        fontSize: 10,
        lineHeight: 14,
        fontWeight: "500",
        color: COLORS.secondaryText,
        letterSpacing: 0.2,
    },
    imagesRow: {
        marginTop: 8,
    },
    thumbnail: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 8,
        backgroundColor: "#FAFAFA",
    },
});
