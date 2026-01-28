import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const StageTimelineItem = memo(({
    stage,
    status,
    theme = { color: '#007AFF', bg: '#E3F2FD' },
    projects = [],
    projectStats = {},
    onEdit,
    onDelete,
    onProjectPress,
    onAddProject
}) => {

    const statusConfig = {
        past: { color: '#34C759', icon: 'checkmark-circle', bgColor: '#E8F5E9' },
        current: { color: theme?.color || '#007AFF', icon: 'radio-button-on', bgColor: theme?.bg || '#E3F2FD' },
        future: { color: '#C7C7CC', icon: 'radio-button-off', bgColor: '#F5F5F7' }
    }[status] || { color: '#C7C7CC', icon: 'radio-button-off', bgColor: '#F5F5F7' };

    return (
        <View style={{ marginBottom: 16 }}>
            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => onEdit && onEdit(stage)}
                style={[styles.stageTimelineCard, { borderLeftWidth: 4, borderLeftColor: statusConfig.color }]}
            >
                <View style={styles.stageTimelineHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <Text style={[styles.stageTimelineTitle, { color: '#333', fontSize: 16 }]}>
                            {stage.title}
                        </Text>
                        {status === 'past' && <Ionicons name="checkmark-circle" size={16} color="#34C759" style={{ marginLeft: 6 }} />}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <TouchableOpacity onPress={(e) => { e.stopPropagation(); onDelete && onDelete(stage); }} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="trash-outline" size={16} color="#CCC" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Date */}
                {(stage.start_date || stage.end_date) && (
                    <View style={styles.stageDateRow}>
                        <Ionicons name="calendar-outline" size={12} color="#999" />
                        <Text style={styles.stageDateText}>
                            {stage.start_date || '?'} ~ {stage.end_date || '?'}
                        </Text>
                    </View>
                )}

                {/* Expanded Content (Always Visible) */}
                <View style={styles.stageExpandedContent}>
                    <View style={stage.description ? { marginBottom: 16 } : { marginBottom: 8 }}>
                        <Text style={stage.description ? styles.stageDescText : styles.stagePlaceholder}>
                            {stage.description || '暂无描述...'}
                        </Text>
                    </View>

                    {/* Project List */}
                    {projects.length > 0 && (
                        <View style={styles.stageProjectsCompact}>
                            {projects.map(proj => {
                                const stats = projectStats[proj.id] || { total: 0, completed: 0 };
                                return (
                                    <TouchableOpacity
                                        key={proj.id}
                                        style={styles.projectChip}
                                        onPress={() => onProjectPress && onProjectPress(proj)}
                                    >
                                        <Ionicons name="folder-outline" size={14} color={theme.color} />
                                        <Text style={styles.projectChipText}>{proj.title}</Text>
                                        <Text style={styles.projectChipStats}>{stats.completed}/{stats.total}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}

                    {/* Add Project Button */}
                    <TouchableOpacity
                        style={styles.addProjectInStage}
                        onPress={() => onAddProject && onAddProject(stage)}
                    >
                        <Ionicons name="add-circle-outline" size={16} color={theme.color} />
                        <Text style={[styles.addProjectText, { color: theme.color }]}>添加项目</Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </View>
    );
});

const styles = StyleSheet.create({
    stageTimelineCard: {
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    stageTimelineHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    stageTimelineTitle: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    stageDateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    stageDateText: {
        fontSize: 12,
        color: '#999',
        marginLeft: 4,
    },
    stageExpandedContent: {
        marginTop: 0,
    },
    stageDescText: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
    },
    stagePlaceholder: {
        fontSize: 14,
        color: '#CCC',
        fontStyle: 'italic',
    },
    stageProjectsCompact: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 16,
    },
    projectChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 16,
    },
    projectChipText: {
        fontSize: 13,
        color: '#333',
        marginLeft: 6,
        marginRight: 6,
    },
    projectChipStats: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500'
    },
    addProjectInStage: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: '#E5E5EA',
        borderRadius: 8,
        borderStyle: 'dashed',
    },
    addProjectText: {
        fontSize: 13,
        fontWeight: '500',
        marginLeft: 6,
    }
});

export default StageTimelineItem;
