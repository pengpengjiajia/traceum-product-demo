import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as SQLite from 'expo-sqlite';

const { width, height } = Dimensions.get('window');
const db = SQLite.openDatabaseSync('item_tracker.db');

const ContextPicker = ({
    visible,
    onClose,
    onSelect, // (context) => void. context: { type, id, title, rootId/visionId }
    selectedId = null,
    mode = 'context', // 'context' (Vision/Project) or 'item' (Inventory)
    targetType = 'action' // 'action' (only projects selectable), 'project' (only visions/stages selectable)
}) => {
    const [visions, setVisions] = useState([]);
    const [stages, setStages] = useState([]);
    const [projects, setProjects] = useState([]);
    // Item Mode States
    const [items, setItems] = useState([]);
    const [categories, setCategories] = useState([]);
    // Action linking mode
    const [actions, setActions] = useState([]);
    const [expandedCategories, setExpandedCategories] = useState({});

    useEffect(() => {
        if (visible) {
            fetchContexts();
        }
    }, [visible]);

    const fetchContexts = async () => {
        try {
            if (mode === 'context') {
                const allPlans = await db.getAllAsync('SELECT * FROM plans WHERE status != "archived" ORDER BY created_at DESC');
                const allStages = await db.getAllAsync('SELECT * FROM stages WHERE status != "archived" ORDER BY sort_order ASC');

                const vs = allPlans.filter(p => p.type === 'goal' || p.type === 'vision');
                const ps = allPlans.filter(p => p.type === 'project');
                setVisions(vs);
                setStages(allStages);
                setProjects(ps);

                if (targetType === 'link_action') {
                    // Load habits to pick from
                    const allHabits = await db.getAllAsync('SELECT * FROM habits WHERE status != "archived" ORDER BY created_at DESC');
                    setActions(allHabits);
                }
            } else if (mode === 'item') {
                const allItems = await db.getAllAsync('SELECT * FROM items WHERE status != "待购买" ORDER BY display_order ASC');
                const allCategories = await db.getAllAsync('SELECT * FROM categories ORDER BY id ASC');
                setItems(allItems);
                setCategories(allCategories);
            }
        } catch (e) {
            console.error('Failed to load contexts', e);
        }
    };

    // Helper to get stages for a vision
    const getStagesForVision = (visionId) => {
        return stages.filter(s => s.plan_id === visionId);
    };

    // Helper to get projects for a stage
    const getProjectsForStage = (stageId) => {
        return projects.filter(p => p.stage_id === stageId);
    };

    // Helper to get projects for a vision directly (legacy/fallback)
    const getDirectProjectsForVision = (visionId) => {
        return projects.filter(p => p.parent_id === visionId && !p.stage_id);
    };

    // Get Orphan projects (no parent vision)
    const getOrphanProjects = () => {
        return projects.filter(p => !p.parent_id);
    };

    // Item Mode Helpers
    const toggleCategory = (catId) => {
        setExpandedCategories(prev => ({
            ...prev,
            [catId]: !prev[catId]
        }));
    };

    const inboxItems = items.filter(i => !i.category_id || !categories.find(c => c.id === i.category_id));
    const topLevelCategories = categories.filter(c => !c.parent_id);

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

        if (mode === 'context') {
            if (targetType === 'link_action') {
                if (type !== 'action') return;
                onSelect({
                    type: type,
                    id: item.id,
                    title: item.title,
                });
            } else if (targetType === 'action') {
                // ActionDetailModal only needs to link to a project.
                if (type !== 'project') return;
                let rootId = null;
                if (item.parent_id) rootId = item.parent_id;
                onSelect({
                    type: type,
                    id: item.id,
                    title: item.title,
                    rootId: rootId
                });
            } else if (targetType === 'project') {
                // ProjectDetailModal needs to link to a vision or a stage
                if (type !== 'vision' && type !== 'stage') return;

                let rootId = type === 'vision' ? item.id : item.plan_id;
                onSelect({
                    type: type,
                    id: item.id,
                    title: item.title,
                    rootId: rootId
                });
            }
        }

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
                <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
                <View style={styles.container}>
                    <View style={styles.header}>
                        <Text style={styles.title}>{mode === 'item' ? '关联实体' : '选择关联目标/项目'}</Text>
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
                                {/* Visions -> Stages -> Projects */}
                                {visions.map(vision => {
                                    const visionStages = getStagesForVision(vision.id);
                                    const directProjects = getDirectProjectsForVision(vision.id);
                                    const isVisionSelected = selectedId === vision.id;

                                    return (
                                        <View key={vision.id} style={styles.visionGroup}>
                                            <TouchableOpacity
                                                style={[styles.itemRow, styles.visionRow, { opacity: targetType === 'project' ? 1 : 0.6 }]}
                                                onPress={() => handleSelect(vision, 'vision')}
                                                disabled={targetType === 'action'}
                                            >
                                                <View style={[styles.iconBox, { backgroundColor: '#FFD700' }]}>
                                                    <Ionicons name="star" size={16} color="#FFF" />
                                                </View>
                                                <Text style={styles.visionTitle}>{vision.title}</Text>
                                                {isVisionSelected && <Ionicons name="checkmark" size={20} color="#007AFF" />}
                                            </TouchableOpacity>

                                            {visionStages.map(stage => {
                                                const stageProjects = getProjectsForStage(stage.id);
                                                // 隐藏没有项目的阶段，除非是为项目选择父级
                                                if (stageProjects.length === 0 && targetType === 'action') return null;
                                                const isStageSelected = selectedId === stage.id;

                                                const StageRowContent = (
                                                    <View style={[styles.itemRow, { paddingVertical: 6, opacity: targetType === 'project' ? 1 : 0.7 }]}>
                                                        <View style={styles.connector} />
                                                        <View style={[styles.iconBox, { backgroundColor: '#4CD964', width: 20, height: 20, borderRadius: 6 }]}>
                                                            <Ionicons name="flag" size={12} color="#FFF" />
                                                        </View>
                                                        <Text style={{ fontSize: 13, color: '#666', fontWeight: '600' }}>{stage.title}</Text>
                                                        {isStageSelected && targetType === 'project' && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                                    </View>
                                                );

                                                return (
                                                    <View key={stage.id} style={{ paddingLeft: 10 }}>
                                                        {targetType === 'project' ? (
                                                            <TouchableOpacity onPress={() => handleSelect(stage, 'stage')}>
                                                                {StageRowContent}
                                                            </TouchableOpacity>
                                                        ) : (
                                                            StageRowContent
                                                        )}

                                                        {(targetType === 'action' || targetType === 'link_action') && stageProjects.map(project => {
                                                            const isProjectSelected = selectedId === project.id;

                                                            const ProjectRow = (
                                                                <TouchableOpacity
                                                                    key={project.id}
                                                                    style={[styles.itemRow, styles.projectRow]}
                                                                    onPress={() => targetType === 'action' && handleSelect(project, 'project')}
                                                                    disabled={targetType !== 'action'}
                                                                >
                                                                    <View style={styles.connector} />
                                                                    <View style={[styles.iconBox, { backgroundColor: '#007AFF', width: 24, height: 24 }]}>
                                                                        <Ionicons name="rocket" size={14} color="#FFF" />
                                                                    </View>
                                                                    <Text style={styles.projectTitle}>{project.title}</Text>
                                                                    {isProjectSelected && targetType === 'action' && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                                                </TouchableOpacity>
                                                            );

                                                            const ProjectChildren = targetType === 'link_action' && actions.filter(a => a.project_id === project.id).map(action => {
                                                                const isActionSelected = selectedId === action.id;
                                                                return (
                                                                    <TouchableOpacity
                                                                        key={action.id}
                                                                        style={[styles.itemRow, { paddingLeft: 40, paddingVertical: 10 }]}
                                                                        onPress={() => handleSelect(action, 'action')}
                                                                    >
                                                                        <View style={[styles.connector, { left: 47 }]} />
                                                                        <View style={[styles.iconBox, { backgroundColor: '#F0F0F5', width: 20, height: 20 }]}>
                                                                            <Ionicons name="bicycle" size={12} color="#007AFF" />
                                                                        </View>
                                                                        <Text style={{ fontSize: 14, color: '#333' }}>{action.title}</Text>
                                                                        {isActionSelected && <Ionicons name="checkmark" size={16} color="#007AFF" />}
                                                                    </TouchableOpacity>
                                                                );
                                                            });

                                                            return (
                                                                <View key={project.id}>
                                                                    {ProjectRow}
                                                                    {ProjectChildren}
                                                                </View>
                                                            );
                                                        })}
                                                    </View>
                                                );
                                            })}

                                            {/* Legacy DIRECT Projects under a Vision */}
                                            {(targetType === 'action' || targetType === 'link_action') && directProjects.map(project => {
                                                const isProjectSelected = selectedId === project.id;

                                                const ProjectRow = (
                                                    <TouchableOpacity
                                                        key={project.id}
                                                        style={[styles.itemRow, styles.projectRow]}
                                                        onPress={() => targetType === 'action' && handleSelect(project, 'project')}
                                                        disabled={targetType !== 'action'}
                                                    >
                                                        <View style={styles.connector} />
                                                        <View style={[styles.iconBox, { backgroundColor: '#007AFF', width: 24, height: 24 }]}>
                                                            <Ionicons name="rocket" size={14} color="#FFF" />
                                                        </View>
                                                        <Text style={styles.projectTitle}>{project.title}</Text>
                                                        {isProjectSelected && targetType === 'action' && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                                    </TouchableOpacity>
                                                );

                                                const ProjectChildren = targetType === 'link_action' && actions.filter(a => a.project_id === project.id).map(action => {
                                                    const isActionSelected = selectedId === action.id;
                                                    return (
                                                        <TouchableOpacity
                                                            key={action.id}
                                                            style={[styles.itemRow, { paddingLeft: 40, paddingVertical: 10 }]}
                                                            onPress={() => handleSelect(action, 'action')}
                                                        >
                                                            <View style={[styles.connector, { left: 47 }]} />
                                                            <View style={[styles.iconBox, { backgroundColor: '#F0F0F5', width: 20, height: 20 }]}>
                                                                <Ionicons name="bicycle" size={12} color="#007AFF" />
                                                            </View>
                                                            <Text style={{ fontSize: 14, color: '#333' }}>{action.title}</Text>
                                                            {isActionSelected && <Ionicons name="checkmark" size={16} color="#007AFF" />}
                                                        </TouchableOpacity>
                                                    );
                                                });

                                                return (
                                                    <View key={project.id}>
                                                        {ProjectRow}
                                                        {ProjectChildren}
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    );
                                })}

                                {/* Orphan Projects (Projects without parent_id) */}
                                {(targetType === 'action' || targetType === 'link_action') && getOrphanProjects().length > 0 && (
                                    <View style={styles.visionGroup}>
                                        <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
                                            <View style={[styles.iconBox, { backgroundColor: '#8E8E93' }]}>
                                                <Ionicons name="folder-open" size={16} color="#FFF" />
                                            </View>
                                            <Text style={styles.visionTitle}>独立项目</Text>
                                        </View>
                                        {getOrphanProjects().map(project => {
                                            const isProjectSelected = selectedId === project.id;

                                            const ProjectRow = (
                                                <TouchableOpacity
                                                    key={project.id}
                                                    style={[styles.itemRow, styles.projectRow]}
                                                    onPress={() => targetType === 'action' && handleSelect(project, 'project')}
                                                    disabled={targetType !== 'action'}
                                                >
                                                    <View style={styles.connector} />
                                                    <View style={[styles.iconBox, { backgroundColor: '#007AFF', width: 24, height: 24 }]}>
                                                        <Ionicons name="rocket" size={14} color="#FFF" />
                                                    </View>
                                                    <Text style={styles.projectTitle}>{project.title}</Text>
                                                    {isProjectSelected && targetType === 'action' && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                                </TouchableOpacity>
                                            );

                                            const ProjectChildren = targetType === 'link_action' && actions.filter(a => a.project_id === project.id).map(action => {
                                                const isActionSelected = selectedId === action.id;
                                                return (
                                                    <TouchableOpacity
                                                        key={action.id}
                                                        style={[styles.itemRow, { paddingLeft: 40, paddingVertical: 10 }]}
                                                        onPress={() => handleSelect(action, 'action')}
                                                    >
                                                        <View style={[styles.connector, { left: 47 }]} />
                                                        <View style={[styles.iconBox, { backgroundColor: '#F0F0F5', width: 20, height: 20 }]}>
                                                            <Ionicons name="bicycle" size={12} color="#007AFF" />
                                                        </View>
                                                        <Text style={{ fontSize: 14, color: '#333' }}>{action.title}</Text>
                                                        {isActionSelected && <Ionicons name="checkmark" size={16} color="#007AFF" />}
                                                    </TouchableOpacity>
                                                );
                                            });

                                            return (
                                                <View key={project.id}>
                                                    {ProjectRow}
                                                    {ProjectChildren}
                                                </View>
                                            );
                                        })}
                                    </View>
                                )}

                                {/* Orphan Actions (Actions without project_id) */}
                                {targetType === 'link_action' && actions.filter(a => !a.project_id).length > 0 && (
                                    <View style={styles.visionGroup}>
                                        <View style={[styles.itemRow, styles.visionRow, { opacity: 0.6 }]}>
                                            <View style={[styles.iconBox, { backgroundColor: '#8E8E93' }]}>
                                                <Ionicons name="albums-outline" size={16} color="#FFF" />
                                            </View>
                                            <Text style={styles.visionTitle}>独立行动</Text>
                                        </View>
                                        {actions.filter(a => !a.project_id).map(action => {
                                            const isActionSelected = selectedId === action.id;
                                            return (
                                                <TouchableOpacity
                                                    key={action.id}
                                                    style={[styles.itemRow, styles.projectRow]}
                                                    onPress={() => handleSelect(action, 'action')}
                                                >
                                                    <View style={styles.connector} />
                                                    <View style={[styles.iconBox, { backgroundColor: '#F0F0F5', width: 20, height: 20 }]}>
                                                        <Ionicons name="bicycle" size={12} color="#007AFF" />
                                                    </View>
                                                    <Text style={{ fontSize: 14, color: '#333' }}>{action.title}</Text>
                                                    {isActionSelected && <Ionicons name="checkmark" size={16} color="#007AFF" />}
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </View>
                                )}
                            </>
                        ) : (
                            /* Item List - Category Accordion */
                            <View>
                                {/* Inbox Items */}
                                {inboxItems.length > 0 && (
                                    <View style={styles.visionGroup}>
                                        <View style={[styles.itemRow, styles.visionRow, { opacity: 0.8 }]}>
                                            <View style={[styles.iconBox, { backgroundColor: '#E5E5EA' }]}>
                                                <Ionicons name="inbox" size={16} color="#4A4A4A" />
                                            </View>
                                            <Text style={styles.visionTitle}>收件箱 (未分类)</Text>
                                        </View>
                                        {inboxItems.map(item => (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={[styles.itemRow, styles.projectRow]}
                                                onPress={() => handleSelect(item)}
                                            >
                                                <View style={styles.connector} />
                                                <View style={[styles.iconBox, { backgroundColor: '#F0F0F5', width: 20, height: 20 }]}>
                                                    <Ionicons name="cube-outline" size={12} color="#4A4A4A" />
                                                </View>
                                                <Text style={styles.itemTitle}>{item.title}</Text>
                                                {selectedId === item.id && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}

                                {/* Categories (Recursive) */}
                                {(() => {
                                    const renderCategoryNode = (cat, depth = 0) => {
                                        const subCats = categories.filter(c => c.parent_id === cat.id);
                                        const catItems = items.filter(i => i.category_id === cat.id);
                                        const hasChildren = subCats.length > 0 || catItems.length > 0;

                                        if (!hasChildren && depth > 0) return null; // Hide empty subcategories

                                        const isExpanded = expandedCategories[cat.id];
                                        const paddingLeft = depth * 20;

                                        return (
                                            <View key={cat.id}>
                                                <TouchableOpacity
                                                    style={[styles.itemRow, styles.visionRow, { paddingLeft }]}
                                                    onPress={() => toggleCategory(cat.id)}
                                                >
                                                    {depth > 0 && <View style={[styles.connector, { left: paddingLeft - 14, top: 0, bottom: 0 }]} />}
                                                    <View style={[styles.iconBox, { backgroundColor: depth === 0 ? '#E8E8E8' : '#F5F5F5' }]}>
                                                        <Ionicons name={depth === 0 ? "folder" : "folder-open"} size={depth === 0 ? 16 : 14} color="#555" />
                                                    </View>
                                                    <Text style={[styles.visionTitle, depth > 0 && { fontSize: 15, fontWeight: '500' }]}>{cat.title}</Text>
                                                    {hasChildren && <Ionicons name={isExpanded ? "chevron-up" : "chevron-down"} size={18} color="#999" />}
                                                </TouchableOpacity>

                                                {isExpanded && (
                                                    <View>
                                                        {/* Render Subcategories */}
                                                        {subCats.map(subCat => renderCategoryNode(subCat, depth + 1))}

                                                        {/* Render Items for this category */}
                                                        {catItems.map(item => (
                                                            <TouchableOpacity
                                                                key={item.id}
                                                                style={[styles.itemRow, styles.projectRow, { paddingLeft: paddingLeft + 20 }]}
                                                                onPress={() => handleSelect(item)}
                                                            >
                                                                <View style={[styles.connector, { left: paddingLeft + 6 }]} />
                                                                <View style={[styles.iconBox, { backgroundColor: '#F0F0F5', width: 20, height: 20 }]}>
                                                                    <Ionicons name="cube-outline" size={12} color="#555" />
                                                                </View>
                                                                <Text style={styles.itemTitle}>{item.title}</Text>
                                                                {selectedId === item.id && <Ionicons name="checkmark" size={18} color="#007AFF" />}
                                                            </TouchableOpacity>
                                                        ))}
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    };

                                    return topLevelCategories.map(cat => (
                                        <View key={cat.id} style={styles.visionGroup}>
                                            {renderCategoryNode(cat, 0)}
                                        </View>
                                    ));
                                })()}
                            </View>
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
        backgroundColor: 'rgba(0,0,0,0.15)',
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
