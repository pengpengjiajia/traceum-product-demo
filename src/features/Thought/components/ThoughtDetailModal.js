import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThoughtLogs, addThoughtLog, updateThoughtStatus, getBacklinks } from '@shared/database';

export default function ThoughtDetailModal({ visible, onClose, thought, initialContent = '', onJump }) {
    const [logs, setLogs] = useState([]);
    const [backlinks, setBacklinks] = useState([]); // Referenced Diaries
    const [newLogContent, setNewLogContent] = useState(initialContent);
    const [status, setStatus] = useState(thought?.status || 'seed');

    useEffect(() => {
        if (visible && thought) {

            loadData();
            setNewLogContent(initialContent);
            setStatus(thought.status || 'seed');
        }
    }, [visible, thought, initialContent]);

    // Safety: If visible is true but thought is missing, we must NOT render a blocking transparent modal.
    // However, if we return null here, it's fine.
    // The problem is likely that thought IS present, but UI is somehow invisible (height 0?).
    if (!visible || !thought) return null; // Ensure we don't block if not visible or thought invalid

    const loadData = async () => {
        const [logsData, linksData] = await Promise.all([
            getThoughtLogs(thought.id),
            getBacklinks(thought.id)
        ]);
        setLogs(logsData);
        setBacklinks(linksData);
    };

    const handleSend = async () => {
        if (!newLogContent.trim()) return;

        await addThoughtLog(thought.id, newLogContent, new Date().toISOString().split('T')[0], []);
        setNewLogContent('');
        loadData(); // Refresh
    };

    const handleStatusChange = async () => {
        const nextStatus = status === 'seed' ? 'sprouting' : status === 'sprouting' ? 'mature' : status === 'mature' ? 'completed' : 'seed';
        await updateThoughtStatus(thought.id, nextStatus);
        setStatus(nextStatus);
    };

    const STATUS_CONFIG = {
        seed: { icon: 'leaf-outline', color: '#81C784', label: '萌芽' },
        sprouting: { icon: 'telescope-outline', color: '#4DB6AC', label: '探索' },
        mature: { icon: 'flower-outline', color: '#FFD54F', label: '成熟' },
        completed: { icon: 'checkmark-circle-outline', color: '#B0BEC5', label: '归档' },
    };

    const currentConfig = STATUS_CONFIG[status] || STATUS_CONFIG.seed;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
                activeOpacity={1}
                onPress={onClose}
            >
                <TouchableOpacity
                    activeOpacity={1}
                    onPress={e => e.stopPropagation()}
                    style={{ height: '90%', width: '100%' }}
                >
                    <KeyboardAvoidingView
                        behavior={Platform.OS === "ios" ? "padding" : "height"}
                        style={{ flex: 1, backgroundColor: '#F7F9FA', borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: 'hidden' }}
                    >
                        {/* Header */}
                        <View style={styles.header}>
                            <Text style={styles.title}>{thought.title}</Text>
                            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.statusBar}>
                            <TouchableOpacity onPress={handleStatusChange} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name={currentConfig.icon} size={16} color={currentConfig.color} />
                                <Text style={[styles.statusText, { color: currentConfig.color }]}>{currentConfig.label}</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 20 }}>
                            {/* Backlinks Section */}
                            {backlinks.length > 0 && (
                                <View style={styles.sectionContainer}>
                                    <Text style={styles.sectionHeader}>被以下内容引用 ({backlinks.length})</Text>
                                    {backlinks.map((link) => {
                                        // 根据 source_type 显示不同图标
                                        const iconMap = {
                                            thought: { name: 'bulb-outline', color: '#81C784' },
                                            habit: { name: 'flash-outline', color: '#FF9800' },
                                            project: { name: 'briefcase-outline', color: '#2196F3' },
                                            goal: { name: 'flag-outline', color: '#9C27B0' },
                                        };
                                        const iconConfig = iconMap[link.source_type] || { name: 'link-outline', color: '#666' };
                                        return (
                                            <TouchableOpacity
                                                key={link.id}
                                                style={styles.backlinkItem}
                                                onPress={() => {
                                                    if (onJump) {
                                                        onJump(link);
                                                    } else {
                                                        onClose();
                                                    }
                                                }}
                                            >
                                                <Ionicons name={iconConfig.name} size={16} color={iconConfig.color} style={{ marginRight: 8 }} />
                                                <View style={{ flex: 1 }}>
                                                    <Text style={styles.backlinkTitle} numberOfLines={1}>{link.title || '无题'}</Text>
                                                    <Text style={styles.backlinkDate}>{link.date || new Date(link.created_at).toLocaleDateString()}</Text>
                                                    {link.content ? (
                                                        <Text style={styles.backlinkContent} numberOfLines={2}>{link.content}</Text>
                                                    ) : null}
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            )}

                            {/* Logs History */}
                            {logs.length === 0 && backlinks.length === 0 ? (
                                <Text style={styles.emptyText}>还没有记录，写下第一笔想法吧...</Text>
                            ) : (
                                logs.map((log) => (
                                    <View key={log.id} style={styles.logItem}>
                                        <View style={styles.logLeft}>
                                            <View style={styles.dot} />
                                            <View style={styles.line} />
                                        </View>
                                        <View style={styles.logContent}>
                                            <Text style={styles.logDate}>{log.date}</Text>
                                            <View style={styles.bubble}>
                                                <Text style={styles.logText}>{log.content}</Text>
                                            </View>
                                        </View>
                                    </View>
                                ))
                            )}
                        </ScrollView>

                        {/* Input Area */}
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                placeholder={initialContent ? "合并新的想法..." : "追加新的思考..."}
                                value={newLogContent}
                                onChangeText={setNewLogContent}
                                multiline
                            />
                            <TouchableOpacity onPress={handleSend} style={styles.sendBtn}>
                                <Ionicons name="arrow-up" size={20} color="#FFF" />
                            </TouchableOpacity>
                        </View>
                    </KeyboardAvoidingView>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal >
    );
}

const styles = StyleSheet.create({
    header: {
        padding: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#EEE'
    },
    title: { fontSize: 22, fontWeight: '700', color: '#333' },
    closeBtn: { padding: 4 },
    statusBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE'
    },
    statusText: { fontSize: 13, fontWeight: '600', marginLeft: 6 },
    content: { flex: 1, padding: 20 },
    emptyText: { textAlign: 'center', color: '#999', marginTop: 50 },
    logItem: { flexDirection: 'row', marginBottom: 20 },
    logLeft: { alignItems: 'center', width: 20, marginRight: 10 },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E0E0E0', marginTop: 6 },
    line: { width: 1, flex: 1, backgroundColor: '#E0E0E0', marginVertical: 4 },
    logContent: { flex: 1 },
    logDate: { fontSize: 12, color: '#999', marginBottom: 4 },
    bubble: { backgroundColor: '#FFF', padding: 12, borderRadius: 12, borderTopLeftRadius: 2 },
    logText: { fontSize: 15, color: '#333', lineHeight: 22 },
    inputContainer: {
        flexDirection: 'row',
        padding: 15,
        backgroundColor: '#FFF',
        borderTopWidth: 1,
        borderTopColor: '#EEE',
        alignItems: 'flex-end'
    },
    input: {
        flex: 1,
        backgroundColor: '#F5F5F5',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 16,
        maxHeight: 100,
        marginRight: 10
    },
    sendBtn: {
        backgroundColor: '#007AFF',
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center'
    },
    // Backlinks Styles
    sectionContainer: {
        marginBottom: 24,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE'
    },
    sectionHeader: {
        fontSize: 14,
        fontWeight: '600',
        color: '#999',
        marginBottom: 12,
        marginLeft: 4
    },
    backlinkItem: {
        flexDirection: 'row',
        padding: 12,
        backgroundColor: '#FFF',
        borderRadius: 10,
        marginBottom: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1
    },
    backlinkTitle: {
        fontSize: 15,
        color: '#333',
        fontWeight: '500',
        marginBottom: 2
    },
    backlinkDate: {
        fontSize: 12,
        color: '#999'
    }
});
