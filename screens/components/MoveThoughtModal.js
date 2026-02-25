import React, { useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity, ScrollView, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { insertThought, getAllPiles } from '../../database'; // Assuming database.js is in ../../database

const MoveThoughtModal = ({
    visible,
    onClose,
    onMove,
    currentPileId,
    excludeIds = [] // IDs of items being moved (to avoid moving a pile into itself)
}) => {
    const [piles, setPiles] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (visible) {
            loadPiles();
        }
    }, [visible]);

    const loadPiles = async () => {
        setLoading(true);
        try {
            // Fetch all piles via the database layer instead of invoking db directly
            const result = await getAllPiles();

            // Format into an indented hierarchy
            let validPiles = [];
            const buildHierarchy = (parentId = null, level = 0) => {
                const children = result.filter(p => (p.parent_id || null) === parentId);
                for (const child of children) {
                    // Filter logic: 
                    // a) Prevent showing the current pile we are in (pointless)
                    // b) Prevent showing piles that are inside the current moving batch
                    if (child.id !== currentPileId && !excludeIds.includes(child.id)) {
                        validPiles.push({ ...child, level });
                        // Recursively get descendants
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
    };

    const handleCreateNewPile = () => {
        Alert.prompt(
            "新建想法堆",
            "请输入想法堆名称",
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
                                new Date().toISOString().split('T')[0],
                                [],
                                'seed',
                                'pile',
                                currentPileId // Create inside current? Or root? Usually create new destination implies we move THERE.
                                // If we move TO it, it should probably be same level or root.
                                // Actually, if we are moving items TO a new pile, that new pile usually sits in the current location or root.
                                // Let's assume the new pile is created at the CURRENT level (parentId = currentPileId)
                                // BUT wait, if we move items INTO it, the items go inside.
                                // So the New Pile becomes the destination. 
                                // Where does the New Pile live? 
                                // Let's put it in the current location for now.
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

    if (!visible) return null;

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <TouchableOpacity
                    activeOpacity={1}
                    style={styles.container}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.title}>移动到...</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <Ionicons name="close" size={24} color="#999" />
                        </TouchableOpacity>
                    </View>

                    {/* Content */}
                    <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 40 }}>
                        {loading ? (
                            <ActivityIndicator size="small" color="#999" style={{ marginTop: 20 }} />
                        ) : (
                            <>
                                {/* Option: Move to Root (Warehouse) */}
                                {currentPileId && (
                                    <TouchableOpacity
                                        style={styles.itemRow}
                                        onPress={() => onMove(null)}
                                    >
                                        <View style={[styles.iconBox, { backgroundColor: '#F0F0F0' }]}>
                                            <Ionicons name="home" size={20} color="#666" />
                                        </View>
                                        <Text style={styles.itemTitle}>移出到仓库 (根目录)</Text>
                                    </TouchableOpacity>
                                )}

                                {/* Option: New Pile */}
                                <TouchableOpacity
                                    style={styles.itemRow}
                                    onPress={handleCreateNewPile}
                                >
                                    <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                                        <Ionicons name="add" size={22} color="#4CAF50" />
                                    </View>
                                    <Text style={[styles.itemTitle, { color: '#4CAF50' }]}>新建想法堆...</Text>
                                </TouchableOpacity>

                                {/* Divider */}
                                <View style={styles.divider} />
                                <Text style={styles.sectionHeader}>现有想法堆</Text>

                                {/* Piles List */}
                                {piles.length === 0 ? (
                                    <Text style={styles.emptyText}>没有其他可用的想法堆</Text>
                                ) : (
                                    piles.map(pile => (
                                        <TouchableOpacity
                                            key={pile.id}
                                            style={[styles.itemRow, { paddingLeft: 20 + (pile.level * 24) }]}
                                            onPress={() => onMove(pile.id)}
                                        >
                                            <View style={[styles.iconBox, { backgroundColor: '#FFF3E0', width: 32, height: 32 }]}>
                                                <Ionicons name="layers" size={16} color="#FF9800" />
                                            </View>
                                            <Text style={styles.itemTitle} numberOfLines={1}>
                                                {pile.title}
                                            </Text>
                                        </TouchableOpacity>
                                    ))
                                )}
                            </>
                        )}
                    </ScrollView>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        height: '60%', // Takes up 60% of screen
        paddingTop: 16,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
    },
    closeBtn: {
        padding: 4,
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
        borderBottomColor: '#F9F9F9',
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemTitle: {
        fontSize: 16,
        color: '#333',
        flex: 1,
    },
    subText: {
        fontSize: 12,
        color: '#999',
        marginLeft: 8,
    },
    divider: {
        height: 8,
        backgroundColor: '#F9F9F9',
        marginHorizontal: -20,
        marginVertical: 10,
    },
    sectionHeader: {
        fontSize: 13,
        color: '#999',
        marginVertical: 10,
        fontWeight: '600',
    },
    emptyText: {
        textAlign: 'center',
        color: '#CCC',
        marginTop: 20,
        fontSize: 14,
    }
});

export default MoveThoughtModal;
