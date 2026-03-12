import React, { memo } from 'react';
import { View, Text, StyleSheet, ActionSheetIOS, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';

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
        <View style={{ marginBottom: 20 }}>
            {/* Connection Line (Visual Only) */}
            <View style={{ position: 'absolute', top: 24, bottom: -20, left: 14, width: 2, backgroundColor: '#E5E5EA', zIndex: -1 }} />

            <View style={[styles.stageTimelineCard]}>
                {/* Header Section */}
                <View style={styles.stageTimelineHeader}>
                    {/* Status Indicator bubble */}
                    <View style={[styles.statusBubble, { backgroundColor: statusConfig.bgColor }]}>
                        <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
                    </View>

                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.stageTimelineTitle, { color: status === 'current' ? '#000' : '#333' }]}>
                            {stage.title}
                        </Text>
                        {(stage.start_date || stage.end_date) && (
                            <Text style={styles.stageDateText}>
                                {stage.start_date ? stage.start_date.replace(/-/g, '.') : '...'} - {stage.end_date ? stage.end_date.replace(/-/g, '.') : '...'}
                            </Text>
                        )}
                    </View>

                    <Bounceable
                        style={styles.moreBtn}
                        onPress={(e) => {
                            e.stopPropagation();
                            if (Platform.OS === 'ios') {
                                ActionSheetIOS.showActionSheetWithOptions(
                                    { options: ['取消', '编辑策略', '删除阶段'], destructiveButtonIndex: 2, cancelButtonIndex: 0 },
                                    (idx) => {
                                        if (idx === 1) onEdit && onEdit(stage);
                                        else if (idx === 2) onDelete && onDelete(stage);
                                    }
                                );
                            }
                        }}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                        <Ionicons name="ellipsis-horizontal" size={18} color="#C7C7CC" />
                    </Bounceable>
                </View>

                {/* Content Section */}
                <View style={styles.stageExpandedContent}>

                    {/* Thinking & Planning Section - Tactical Style */}
                    <Bounceable
                        onPress={() => onEdit && onEdit(stage)}
                        scaleTo={0.97}
                        contentStyle={styles.thoughtsContainer}
                    >
                        <View style={styles.thoughtsHeader}>
                            <Ionicons name="map-outline" size={14} color="#718096" style={{ marginRight: 6 }} />
                            <Text style={styles.thoughtsTitle}>阶段策略</Text>
                            <Ionicons name="chevron-forward" size={12} color="#CBD5E0" style={{ marginLeft: 'auto' }} />
                        </View>
                        <Text style={stage.description ? styles.thoughtsContent : styles.thoughtsPlaceholder} numberOfLines={3}>
                            {stage.description || '点击规划本阶段的关键策略...'}
                        </Text>
                    </Bounceable>

                    {/* Associated Projects List */}
                    <View style={styles.projectListContainer}>
                        {projects.length > 0 && projects.map(proj => {
                            const stats = projectStats[proj.id] || { total: 0, completed: 0 };
                            const progress = stats.total > 0 ? (stats.completed / stats.total) : 0;

                            return (
                                <Bounceable
                                    key={proj.id}
                                    onPress={() => onProjectPress && onProjectPress(proj)}
                                    scaleTo={0.97}
                                    contentStyle={styles.projectRow}
                                >
                                    <View style={[styles.iconBox, { backgroundColor: theme.bg }]}>
                                        <Ionicons name="folder-open" size={16} color={theme.color} />
                                    </View>

                                    <View style={{ flex: 1, marginHorizontal: 12 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <Text style={styles.projectRowTitle}>{proj.title}</Text>
                                            <Text style={styles.projectRowStats}>{stats.completed}/{stats.total}</Text>
                                        </View>
                                        {/* Mini Progress Bar */}
                                        <View style={styles.miniProgressBarBg}>
                                            <View style={[styles.miniProgressBarFill, { width: `${progress * 100}%`, backgroundColor: theme.color }]} />
                                        </View>
                                    </View>

                                    <Ionicons name="chevron-forward" size={14} color="#C7C7CC" />
                                </Bounceable>
                            );
                        })}

                        {/* Add Project Button (Footer Style) */}
                        <Bounceable
                            onPress={() => onAddProject && onAddProject(stage)}
                            scaleTo={0.95}
                            contentStyle={styles.addProjectRow}
                        >
                            <Ionicons name="add" size={16} color={theme.color} />
                            <Text style={[styles.addProjectText, { color: theme.color }]}>关联新项目</Text>
                        </Bounceable>
                    </View>
                </View>
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    stageTimelineCard: {
        backgroundColor: '#FFF',
        borderRadius: 24, // Softer corners
        padding: 20,
        // Refined Shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F5F5F7',
    },
    stageTimelineHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    statusBubble: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stageTimelineTitle: {
        fontWeight: '700',
        fontSize: 17,
        marginBottom: 2,
    },
    stageDateText: {
        fontSize: 12,
        color: '#999',
        fontWeight: '500',
    },
    moreBtn: {
        padding: 4,
    },
    stageExpandedContent: {
        paddingLeft: 44, // Align with text start (32 icon + 12 gap)
    },
    stageDescText: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
        marginBottom: 16,
    },
    stagePlaceholder: {
        fontSize: 14,
        color: '#CCC',
        fontStyle: 'italic',
        marginBottom: 16,
    },

    // Project List Styles
    projectListContainer: {
        marginTop: 0,
    },
    projectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F9F9F9',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    iconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    projectRowTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    projectRowStats: {
        fontSize: 12,
        color: '#999',
        fontWeight: '500',
    },
    miniProgressBarBg: {
        height: 4,
        backgroundColor: '#E5E5EA',
        borderRadius: 2,
        width: '100%',
        overflow: 'hidden',
    },
    miniProgressBarFill: {
        height: '100%',
        borderRadius: 2,
    },

    addProjectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center', // Center align
        paddingVertical: 12,
        marginTop: 4,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        borderStyle: 'dashed',
    },
    addProjectText: {
        fontSize: 13,
        fontWeight: '600',
        marginLeft: 6,
    },

    // Thoughts Section Styles - Tactical (Cool/Blue)
    thoughtsContainer: {
        marginBottom: 16,
        backgroundColor: '#F5F7FA', // Cool gray/blue background
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#E1E4E8'
    },
    thoughtsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    thoughtsTitle: {
        fontSize: 13,
        color: '#4A5568', // Cool dark gray
        fontWeight: '700',
        letterSpacing: 0.3,
    },
    thoughtsContent: {
        fontSize: 14,
        color: '#2D3748', // Darker cool gray
        lineHeight: 22,
    },
    thoughtsPlaceholder: {
        fontSize: 13,
        color: '#A0AEC0',
        fontStyle: 'italic',
    },
});

export default StageTimelineItem;
