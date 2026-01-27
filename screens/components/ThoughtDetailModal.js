import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getThoughtLogs, addThoughtLog, updateThoughtStatus } from '../../database';

export default function ThoughtDetailModal({ visible, onClose, thought, initialContent = '' }) {
    const [logs, setLogs] = useState([]);
    const [newLogContent, setNewLogContent] = useState(initialContent);
    const [status, setStatus] = useState(thought?.status || 'seed');

    useEffect(() => {
        if (visible && thought) {
            loadLogs();
            setNewLogContent(initialContent); // Pre-fill if redirected
            setStatus(thought.status || 'seed');
        }
    }, [visible, thought, initialContent]);

    if (!thought) return null;

    const loadLogs = async () => {
        const data = await getThoughtLogs(thought.id);
        setLogs(data);
    };

    const handleSend = async () => {
        if (!newLogContent.trim()) return;

        await addThoughtLog(thought.id, newLogContent, new Date().toISOString().split('T')[0], []);
        setNewLogContent('');
        loadLogs(); // Refresh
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
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: '#F7F9FA' }}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.title}>{thought.title}</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="close" size={24} color="#333" />
                    </TouchableOpacity>
                </View>



                {/* Logs History */}
                <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 20 }}>
                    {logs.length === 0 ? (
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
        </Modal>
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
    }
});
