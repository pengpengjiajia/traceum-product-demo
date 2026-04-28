import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { insertThought, getAllPiles } from '@shared/database';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import BottomSheet from '@shared/components/ui/BottomSheet';
import Bounceable from '@shared/components/ui/Bounceable';
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";

const MoveThoughtModal = ({
    visible,
    onClose,
    onMove,
    currentPileId,
    excludeIds = []
}) => {
    const [piles, setPiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const ac = useAdaptiveColors('schedule');

    const loadPiles = useCallback(async () => {
        setLoading(true);
        try {
            const result = await getAllPiles();
            let validPiles = [];
            const buildHierarchy = (parentId = null, level = 0) => {
                const children = result.filter(p => (p.parent_id || null) === parentId);
                for (const child of children) {
                    if (child.id !== currentPileId && !excludeIds.includes(child.id)) {
                        validPiles.push({ ...child, level });
                        buildHierarchy(child.id, level + 1);
                    }
                }
            };
            buildHierarchy(null, 0);
            setPiles(validPiles);
        } catch (e) {
            console.error("Error loading piles:", e);
            Alert.alert("Error", "Failed to load piles.");
        } finally {
            setLoading(false);
        }
    }, [currentPileId, excludeIds]);

    useEffect(() => {
        if (visible) {
            loadPiles();
        }
    }, [visible, loadPiles]);

    const handleCreateNewPile = () => {
        prompt(
            "新建想法文件夹",
            "请输入想法文件夹名称",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "创建",
                    onPress: async (name) => {
                        if (!name.trim()) return;
                        try {
                            const newPileId = await insertThought(
                                name.trim(),
                                "",
                                getTodayDate(),
                                [],
                                'seed',
                                'pile',
                                currentPileId
                            );
                            onMove(newPileId);
                        } catch (e) {
                            console.error("Error creating pile:", e);
                            Alert.alert("Error", "Could not create pile.");
                        }
                    }
                }
            ],
            "plain-text"
        );
    };

    return (
        <BottomSheet visible={visible} onClose={onClose} height={0.6}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.title, { color: ac.text1 }]}>移动到...</Text>
                <ToolbarIconButton onPress={onClose} icon="close" color={ac.text3} />
            </View>

            {/* Content */}
            <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 40 }}>
                {loading ? (
                    <ActivityIndicator size="small" color={ac.text3} style={{ marginTop: 20 }} />
                ) : (
                    <>
                        {/* Move to Root */}
                        {currentPileId && (
                            <Bounceable
                                onPress={() => onMove(null)}
                                contentStyle={[styles.itemRow, { borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.04)' : '#F4F5F9' }]}
                            >
                                <View style={[styles.iconBox, { backgroundColor: ac.isDark ? 'rgba(255,255,255,0.06)' : '#F4F5F9' }]}>
                                    <Ionicons name="home" size={20} color={ac.text2} />
                                </View>
                                <Text style={[styles.itemTitle, { color: ac.text1 }]}>移出到想法首页</Text>
                            </Bounceable>
                        )}

                        {/* New Pile */}
                        <Bounceable
                            onPress={handleCreateNewPile}
                            contentStyle={[styles.itemRow, { borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.04)' : '#F4F5F9' }]}
                        >
                            <View style={[styles.iconBox, { backgroundColor: ac.isDark ? 'rgba(99,211,136,0.12)' : 'rgba(60,60,67,0.08)' }]}>
                                <Ionicons name="add" size={22} color="#4CAF50" />
                            </View>
                            <Text style={[styles.itemTitle, { color: '#3C3C43' }]}>新建想法文件夹...</Text>
                        </Bounceable>

                        {/* Divider */}
                        <View style={[styles.divider, { backgroundColor: ac.isDark ? 'rgba(255,255,255,0.04)' : '#F4F5F9' }]} />
                        <Text style={[styles.sectionHeader, { color: ac.text3 }]}>现有想法文件夹</Text>

                        {/* Piles List */}
                        {piles.length === 0 ? (
                            <Text style={styles.emptyText}>没有其他可用的想法文件夹</Text>
                        ) : (
                            piles.map(pile => (
                                <Bounceable
                                    key={pile.id}
                                    onPress={() => onMove(pile.id)}
                                    contentStyle={[styles.itemRow, { paddingLeft: 20 + (pile.level * 24), borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.04)' : '#F4F5F9' }]}
                                >
                                    <View style={[styles.iconBox, { backgroundColor: ac.isDark ? 'rgba(255,152,0,0.12)' : '#FFF3E0', width: 32, height: 32 }]}>
                                        <Ionicons name="folder-open-outline" size={16} color="#FF9800" />
                                    </View>
                                    <Text style={[styles.itemTitle, { color: ac.text1 }]} numberOfLines={1}>
                                        {pile.title}
                                    </Text>
                                </Bounceable>
                            ))
                        )}
                    </>
                )}
            </ScrollView>
        </BottomSheet>
    );
};

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    list: {
        flex: 1,
        paddingHorizontal: 20,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemTitle: {
        fontSize: 17,
        flex: 1,
    },
    divider: {
        height: 8,
        marginHorizontal: -20,
        marginVertical: 10,
    },
    sectionHeader: {
        fontSize: 13,
        marginVertical: 10,
        fontWeight: '600',
    },
    emptyText: {
        textAlign: 'center',
        color: '#CCC',
        marginTop: 20,
        fontSize: 15,
    }
});

export default MoveThoughtModal;
