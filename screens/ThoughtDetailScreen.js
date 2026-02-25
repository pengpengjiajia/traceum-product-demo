import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Image, ScrollView, SafeAreaView, Alert, Dimensions, KeyboardAvoidingView, Platform, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getThoughtLogs, addThoughtLog, updateThoughtStatus, deleteThought, getThought, insertPlan } from '../database';

const { width } = Dimensions.get('window');

const COLORS = {
    background: '#F5F7FA', // Cool light grey/blue tint
    card: '#FFFFFF',
    primaryText: '#1A1A1A',
    secondaryText: '#8E8E93',
    accent: '#007AFF',
    seed: '#81C784',      // Soft Green
    sprouting: '#4DB6AC', // Teal
    mature: '#FFD54F',    // Amber
    completed: '#90A4AE', // Blue Grey
    inputBg: '#F2F2F7',
};

const STATUS_CONFIG = {
    seed: { label: '萌芽', icon: 'leaf-outline', color: COLORS.seed },
    sprouting: { label: '探索', icon: 'telescope-outline', color: COLORS.sprouting },
    mature: { label: '成熟', icon: 'flower-outline', color: COLORS.mature },
    completed: { label: '归档', icon: 'checkmark-circle-outline', color: COLORS.completed },
};

export default function ThoughtDetailScreen({ route, navigation }) {
    const { thoughtId, initialTitle } = route.params || {};

    const [thought, setThought] = useState(null);
    const [logs, setLogs] = useState([]);
    const [inputText, setInputText] = useState('');
    const [selectedImages, setSelectedImages] = useState([]);
    const [loading, setLoading] = useState(true);

    // Action Mode State
    const { mode, initialTime, initialDate, onSave } = route.params || {};
    const [actionDuration, setActionDuration] = useState(30); // minutes
    const [actionStartTime, setActionStartTime] = useState(initialTime || '09:00');

    useEffect(() => {
        if (initialTime) setActionStartTime(initialTime);
    }, [initialTime]);

    const loadData = useCallback(async () => {
        if (thoughtId) {
            const t = await getThought(thoughtId);
            const l = await getThoughtLogs(thoughtId);
            setThought(t);
            setLogs(l);
        }
        setLoading(false);
    }, [thoughtId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleSend = async () => {
        if (!inputText.trim() && selectedImages.length === 0) return;

        if (mode === 'action') {
            // Create One-Time Action (Plan)
            try {
                const startDateStr = initialDate || new Date().toISOString().split('T')[0];
                const startDateTimeStr = `${startDateStr}T${actionStartTime}:00`;
                const startObj = new Date(startDateTimeStr);

                // Calculate End Time
                const endObj = new Date(startObj.getTime() + actionDuration * 60000);
                const endDateStr = endObj.toISOString().split('T')[0];
                const endTimeStr = endObj.toTimeString().slice(0, 5); // HH:mm

                await insertPlan(
                    'habit', // type
                    inputText, // title
                    '', // content (optional, maybe use for notes?)
                    startDateStr, // startDate
                    endDateStr, // endDate
                    null, // parentId
                    0, // targetValue
                    'pure', // colorType
                    null, // unitTemplate
                    'one_time', // freqType
                    null, // freqValue
                    actionStartTime, // startTime
                    endTimeStr // endTime
                );

                if (onSave) onSave();
                navigation.goBack();
            } catch (error) {
                console.error("Failed to create action:", error);
                Alert.alert("Error", "Could not create action.");
            }
            return;
        }

        // Default: Add Thought Log
        await addThoughtLog(thoughtId, inputText, new Date().toISOString().split('T')[0], selectedImages);
        setInputText('');
        setSelectedImages([]);
        loadData(); // Reload to show new log and update last content
    };

    const handleStatusChange = () => {
        const statuses = Object.keys(STATUS_CONFIG);
        const currentIdx = statuses.indexOf(thought?.status || 'seed');

        Alert.alert(
            '切换阶段',
            '当前想法处于哪个阶段？',
            statuses.map(key => ({
                text: STATUS_CONFIG[key].label,
                onPress: async () => {
                    await updateThoughtStatus(thoughtId, key);
                    loadData();
                },
                style: 'default'
            })).concat([{ text: '取消', style: 'cancel' }])
        );
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled) {
            setSelectedImages(prev => [...prev, result.assets[0].uri]);
        }
    };

    const removeImage = (index) => {
        setSelectedImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleDeleteThought = () => {
        Alert.alert('删除想法', '确定要删除这个想法及其所有记录吗？无法恢复。', [
            { text: '取消', style: 'cancel' },
            {
                text: '删除',
                style: 'destructive',
                onPress: async () => {
                    await deleteThought(thoughtId);
                    navigation.goBack();
                }
            }
        ]);
    };

    if (loading) return <View style={styles.container} />;

    const currentStatus = STATUS_CONFIG[thought?.status || 'seed'];

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
                </TouchableOpacity>
                <View style={styles.headerTitleContainer}>
                    <Text style={styles.headerTitle}>{thought?.title || initialTitle}</Text>
                    <TouchableOpacity style={[styles.statusBadge, { backgroundColor: currentStatus.color + '20' }]} onPress={handleStatusChange}>
                        <Ionicons name={currentStatus.icon} size={12} color={currentStatus.color} style={{ marginRight: 4 }} />
                        <Text style={[styles.statusText, { color: currentStatus.color }]}>{currentStatus.label}</Text>
                    </TouchableOpacity>
                </View>
                <TouchableOpacity onPress={handleDeleteThought}>
                    <Ionicons name="trash-outline" size={20} color={COLORS.secondaryText} />
                </TouchableOpacity>
            </View>

            {/* Timeline */}
            <FlatList
                data={logs}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                inverted={true} // Newest at bottom visually? No, usually timeline is newest top. 
                // Wait, chat interface is "newest at bottom".
                // But this is more like a history log. "Newest at top" is standard for feeds.
                // Let's stick to Newest at TOP (standard list).
                // So NOT inverted.
                renderItem={({ item, index }) => (
                    <View style={styles.logItem}>
                        {/* Line Connector */}
                        <View style={styles.timelineLeft}>
                            <View style={[styles.dot, { backgroundColor: index === 0 ? COLORS.accent : '#D1D1D6' }]} />
                            {index !== logs.length - 1 && <View style={styles.line} />}
                        </View>

                        <View style={styles.logContent}>
                            <Text style={styles.logDate}>{item.date}</Text>
                            {item.content ? <Text style={styles.logText}>{item.content}</Text> : null}

                            {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                                <View style={styles.logImages}>
                                    {item.images.map((uri, idx) => (
                                        <Image key={idx} source={{ uri }} style={styles.logImage} />
                                    ))}
                                </View>
                            )}
                        </View>
                    </View>
                )}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>种子已种下，开始记录它的生长吧...</Text>
                    </View>
                }
            />

            {/* Input Area */}
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
                style={styles.inputWrapper}
            >
                {/* Action Mode Settings */}
                {mode === 'action' && (
                    <View style={styles.actionSettingsContainer}>
                        <View style={styles.actionSettingItem}>
                            <Ionicons name="time-outline" size={16} color={COLORS.secondaryText} />
                            <Text style={styles.actionSettingLabel}>开始: {actionStartTime}</Text>
                            {/* Ideally add a TimePicker trigger here */}
                        </View>
                        <View style={styles.actionSettingItem}>
                            <Ionicons name="hourglass-outline" size={16} color={COLORS.secondaryText} />
                            <Text style={styles.actionSettingLabel}>时长: {actionDuration}分钟</Text>
                            <View style={{ flexDirection: 'row', marginLeft: 8 }}>
                                <TouchableOpacity onPress={() => setActionDuration(Math.max(5, actionDuration - 5))} style={styles.durationBtn}>
                                    <Text style={styles.durationBtnText}>-</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setActionDuration(actionDuration + 5)} style={styles.durationBtn}>
                                    <Text style={styles.durationBtnText}>+</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}
                {selectedImages.length > 0 && (
                    <ScrollView horizontal style={styles.imagePreviewContainer}>
                        {selectedImages.map((img, index) => (
                            <View key={index} style={styles.previewImageWrapper}>
                                <Image source={{ uri: img }} style={styles.previewImage} />
                                <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(index)}>
                                    <Ionicons name="close" size={12} color="#FFF" />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </ScrollView>
                )}

                <View style={styles.inputContainer}>
                    <TouchableOpacity style={styles.attachBtn} onPress={pickImage}>
                        <Ionicons name="image-outline" size={24} color={COLORS.secondaryText} />
                    </TouchableOpacity>
                    <TextInput
                        style={styles.input}
                        placeholder={mode === 'action' ? "输入行动名称..." : "记录新的想法..."}
                        placeholderTextColor="#A0A0A0"
                        value={inputText}
                        onChangeText={setInputText}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.sendBtn, (!inputText.trim() && selectedImages.length === 0) && styles.sendBtnDisabled]}
                        onPress={handleSend}
                    >
                        <Ionicons name="arrow-up" size={20} color="#FFF" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#FFF',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5EA',
    },
    backBtn: {
        padding: 4,
        marginRight: 8,
    },
    headerTitleContainer: {
        flex: 1,
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.primaryText,
        marginBottom: 2,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    listContent: {
        padding: 20,
        paddingBottom: 100,
    },
    logItem: {
        flexDirection: 'row',
        marginBottom: 20,
    },
    timelineLeft: {
        alignItems: 'center',
        width: 20,
        marginRight: 10,
    },
    dot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#D1D1D6',
        zIndex: 1,
    },
    line: {
        width: 2,
        flex: 1,
        backgroundColor: '#E5E5EA',
        marginTop: -2,
        marginBottom: -20, // Connect to next
    },
    logContent: {
        flex: 1,
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    logDate: {
        fontSize: 12,
        color: COLORS.secondaryText,
        marginBottom: 6,
    },
    logText: {
        fontSize: 15,
        color: COLORS.primaryText,
        lineHeight: 22,
    },
    logImages: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 10,
    },
    logImage: {
        width: 80,
        height: 80,
        borderRadius: 8,
        backgroundColor: '#F0F0F0',
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        color: COLORS.secondaryText,
        fontSize: 14,
        fontStyle: 'italic',
    },
    inputWrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(255,255,255,0.95)',
        borderTopWidth: 1,
        borderTopColor: '#E5E5EA',
    },
    inputContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 10,
        alignItems: 'flex-end',
    },
    input: {
        flex: 1,
        backgroundColor: COLORS.inputBg,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 8,
        fontSize: 16,
        maxHeight: 100,
        marginHorizontal: 10,
    },
    attachBtn: {
        padding: 6,
        marginBottom: 2,
    },
    sendBtn: {
        backgroundColor: COLORS.accent,
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 1,
    },
    sendBtnDisabled: {
        backgroundColor: '#D1D1D6',
    },
    imagePreviewContainer: {
        paddingHorizontal: 16,
        paddingTop: 10,
    },
    previewImageWrapper: {
        marginRight: 10,
        marginBottom: 5,
    },
    previewImage: {
        width: 50,
        height: 50,
        borderRadius: 8,
    },
    removeImageBtn: {
        position: 'absolute',
        top: -5,
        right: -5,
        backgroundColor: '#FF3B30',
        width: 16,
        height: 16,
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionSettingsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 4,
        gap: 16
    },
    actionSettingItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8
    },
    actionSettingLabel: {
        fontSize: 13,
        color: COLORS.primaryText,
        marginLeft: 6
    },
    durationBtn: {
        backgroundColor: '#FFF',
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 4,
        borderWidth: 1,
        borderColor: '#DDD'
    },
    durationBtnText: {
        fontSize: 12,
        color: '#666',
        lineHeight: 14
    }
});
