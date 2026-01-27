import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SQLite from 'expo-sqlite';

const { width, height } = Dimensions.get('window');
const db = SQLite.openDatabaseSync('item_tracker.db');

const ContextPicker = ({
    visible,
    onClose,
    onSelect, // (context) => void. context: { type, id, title, color }
    selectedId = null,
    mode = 'context', // 'context' (Vision/Project) or 'item' (Inventory)
    onlyVisions = false // If true, only show Visions (for linking Projects to Goals)
}) => {
    const [visions, setVisions] = useState([]);
    const [projects, setProjects] = useState([]);
    const [items, setItems] = useState([]);

    useEffect(() => {
        if (visible) {
            fetchContexts();
        }
    }, [visible]);

    const fetchContexts = async () => {
        try {
            if (mode === 'context') {
                const allPlans = await db.getAllAsync('SELECT * FROM plans WHERE status != "archived" ORDER BY created_at DESC');
                const vs = allPlans.filter(p => p.type === 'goal' || p.type === 'vision');
                const ps = allPlans.filter(p => p.type === 'project');
                setVisions(vs);
                setProjects(ps);
            } else if (mode === 'item') {
                const allItems = await db.getAllAsync('SELECT * FROM items WHERE status != "待购买" ORDER BY display_order ASC');
                setItems(allItems);
            }
        } catch (e) {
            console.error('Failed to load contexts', e);
        }
    };

    // Helper to get projects for a vision
    const getProjectsForVision = (visionId) => {
        return projects.filter(p => p.parent_id === visionId);
    };

    // Get Orphan projects (no parent vision)
    const getOrphanProjects = () => {
        return projects.filter(p => !p.parent_id);
    };

    const handleSelect = (item, type) => {
        if (mode === 'item') {
            onSelect({
                type: 'item',
                id: item.id,
                title: item.title,
                image: item.image
            });
            onClose();
            return;
        }

        let rootId = null;
        if (type === 'vision') {
            rootId = item.id;
        } else if (type === 'project') {
            rootId = item.parent_id; // Project's parent is the vision
        }

        onSelect({
            type: type,
            id: item.id,
            title: item.title,
            rootId: rootId
        });
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
            >
                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>{mode === 'item' ? '关联物品' : '选择关联目标/项目'}</Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                        {/* 1. Global / None Option */}
                        <TouchableOpacity
                            style={styles.itemRow}
                            onPress={() => onSelect(null) || onClose()}
                        >
                            <View style={[styles.iconBox, { backgroundColor: '#EEE' }]}>
                                <Ionicons name="apps-outline" size={18} color="#666" />
                            </View>
                            <Text style={styles.itemTitle}>无关联 (Inbox)</Text>
                            {selectedId === null && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        {/* 2. Content based on Mode */}
                        {mode === 'context' ? (
                            <>
                                {/* Visions and Projects (Existing Layout) */}
                                {visions.map(vision => {
                                    const visionProjects = getProjectsForVision(vision.id);
                                    const isVisionSelected = selectedId === vision.id;

                                    return (
                                        <View key={vision.id} style={styles.visionGroup}>
                                            <TouchableOpacity
                                                style={[styles.itemRow, styles.visionRow]}
                                                onPress={() => handleSelect(vision, 'vision')}
                                            >
                                                <View style={[styles.iconBox, { backgroundColor: '#FFD700' }]}>
                                                    <Ionicons name="star" size={16} color="#FFF" />
                                                </View>
                                                <Text style={styles.visionTitle}>{vision.title}</Text>
                                                {isVisionSelected && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                                            </TouchableOpacity>

                                            {
                                                !onlyVisions && visionProjects.map(project => {
                                                    const isProjectSelected = selectedId === project.id;
                                                    return (
                                                        <TouchableOpacity
                                                            key={project.id}
                                                            style={[styles.itemRow, styles.projectRow]}
                                                            onPress={() => handleSelect(project, 'project')}
                                                        >
                                                            <View style={styles.connector} />
                                                            <View style={[styles.iconBox, { backgroundColor: '#4CD964', width: 24, height: 24 }]}>
                                                                <Ionicons name="rocket" size={14} color="#FFF" />
                                                            </View>
                                                            <Text style={styles.projectTitle}>{project.title}</Text>
                                                            {isProjectSelected && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                                        </TouchableOpacity>
                                                    );
                                                })
                                            }
                                        </View>
                                    );
                                })}


                            </>
                        ) : (
                            /* Item List */
                            items.map(item => (
                                <TouchableOpacity
                                    key={item.id}
                                    style={styles.itemRow}
                                    onPress={() => handleSelect(item)}
                                >
                                    <View style={[styles.iconBox, { backgroundColor: '#F0F0F0' }]}>
                                        <Ionicons name="cube-outline" size={18} color="#333" />
                                    </View>
                                    <Text style={styles.itemTitle}>{item.title}</Text>
                                    {selectedId === item.id && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                                </TouchableOpacity>
                            ))
                        )}

                        <View style={{ height: 40 }} />
                    </ScrollView>
                </View>
            </TouchableOpacity>
        </Modal >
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
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: height * 0.7,
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    title: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1C1C1E',
    },
    list: {
        flex: 1,
    },
    itemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    visionGroup: {
        marginBottom: 8,
        backgroundColor: '#F9F9F9',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingBottom: 5,
    },
    visionRow: {
        paddingVertical: 14,
    },
    projectRow: {
        paddingLeft: 20,
        paddingVertical: 10,
    },
    iconBox: {
        width: 32,
        height: 32,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemTitle: {
        fontSize: 16,
        color: '#333',
        flex: 1,
    },
    visionTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#000',
        flex: 1,
    },
    projectTitle: {
        fontSize: 15,
        color: '#444',
        flex: 1,
    },
    connector: {
        position: 'absolute',
        left: 6,
        top: -10,
        bottom: 22,
        width: 2,
        backgroundColor: '#E5E5EA',
        zIndex: 0,
    },
    divider: {
        height: 1,
        backgroundColor: '#F2F2F7',
        marginVertical: 10,
    },
    sectionHeader: {
        fontSize: 13,
        color: '#8E8E93',
        marginBottom: 8,
        marginTop: 5,
        fontWeight: '600',
    }
});

export default ContextPicker;
