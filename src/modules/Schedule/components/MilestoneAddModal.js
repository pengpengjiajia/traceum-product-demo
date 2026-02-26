import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Dimensions, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CustomCalendarModal from '../../src/components/ui/CustomCalendarModal';

const { width } = Dimensions.get('window');

const MilestoneAddModal = ({
    visible,
    onClose,
    onSave, // (title, targetDate, startDate, endDate) => void
    planType = 'goal', // 'goal' or 'project'
    linkedHabits = [], // Available habits to link
    initialData = null, // New prop for editing
}) => {
    const [title, setTitle] = useState('');
    const [targetDate, setTargetDate] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [dateMode, setDateMode] = useState('single'); // 'single' or 'range'

    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    const [calendarTarget, setCalendarTarget] = useState('target'); // 'target', 'start', 'end'

    // Initialize or Reset
    React.useEffect(() => {
        if (visible) {
            if (initialData) {
                setTitle(initialData.title || '');
                setTargetDate(initialData.target_date || '');
                setStartDate(initialData.start_date || '');
                setEndDate(initialData.end_date || '');

                // Determine mode
                if (initialData.start_date && initialData.end_date) {
                    setDateMode('range');
                } else {
                    setDateMode('single');
                }
            } else {
                // Reset for new entry
                setTitle('');
                setTargetDate('');
                setStartDate('');
                setEndDate('');
                setDateMode('single');
            }
        }
    }, [visible, initialData]);

    const handleSave = () => {
        if (!title.trim()) {
            Alert.alert('提示', '请输入节点名称');
            return;
        }

        const finalTargetDate = dateMode === 'single' ? targetDate : null;
        const finalStartDate = dateMode === 'range' ? startDate : null;
        const finalEndDate = dateMode === 'range' ? endDate : targetDate; // Use target as deadline if single

        // Pass ID if editing
        onSave(title, finalTargetDate, finalStartDate, finalEndDate, initialData?.id);
    };

    const openCalendar = (target) => {
        setCalendarTarget(target);
        setIsCalendarVisible(true);
    };

    const handleDateSelect = (dateStr) => {
        if (calendarTarget === 'target') setTargetDate(dateStr);
        else if (calendarTarget === 'start') setStartDate(dateStr);
        else if (calendarTarget === 'end') setEndDate(dateStr);
        setIsCalendarVisible(false);
    };

    const isProject = planType === 'project';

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
                <TouchableOpacity
                    style={styles.container}
                    activeOpacity={1}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>
                            {initialData ? '编辑节点' : (planType === 'project' ? '新建任务节点' : planType === 'beacon' ? '新建信标 (Beacon)' : '新建关键节点')}
                        </Text>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color="#999" />
                        </TouchableOpacity>
                    </View>

                    {/* Title Input */}
                    <TextInput
                        style={styles.input}
                        placeholder={planType === 'project' ? '输入任务名称...' : planType === 'beacon' ? '输入信标名称...' : '输入节点名称...'}
                        value={title}
                        onChangeText={setTitle}
                        autoFocus
                    />

                    {/* Date Mode Toggle */}
                    <View style={styles.modeToggle}>
                        <TouchableOpacity
                            style={[styles.modeBtn, dateMode === 'single' && styles.modeBtnActive]}
                            onPress={() => setDateMode('single')}
                        >
                            <Text style={[styles.modeBtnText, dateMode === 'single' && styles.modeBtnTextActive]}>
                                目标日期
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.modeBtn, dateMode === 'range' && styles.modeBtnActive]}
                            onPress={() => setDateMode('range')}
                        >
                            <Text style={[styles.modeBtnText, dateMode === 'range' && styles.modeBtnTextActive]}>
                                时间段
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Date Pickers */}
                    {dateMode === 'single' ? (
                        <TouchableOpacity style={styles.dateBtn} onPress={() => openCalendar('target')}>
                            <Ionicons name="calendar-outline" size={20} color="#007AFF" />
                            <Text style={styles.dateBtnText}>
                                {targetDate || '选择目标日期'}
                            </Text>
                            <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                        </TouchableOpacity>
                    ) : (
                        <View style={styles.dateRow}>
                            <TouchableOpacity style={[styles.dateBtn, { flex: 1 }]} onPress={() => openCalendar('start')}>
                                <Ionicons name="play-outline" size={18} color="#34C759" />
                                <Text style={styles.dateBtnText}>{startDate || '开始'}</Text>
                            </TouchableOpacity>
                            <Text style={{ color: '#999', marginHorizontal: 8 }}>→</Text>
                            <TouchableOpacity style={[styles.dateBtn, { flex: 1 }]} onPress={() => openCalendar('end')}>
                                <Ionicons name="flag-outline" size={18} color="#FF3B30" />
                                <Text style={styles.dateBtnText}>{endDate || '截止'}</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Save Button */}
                    <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                        <Text style={styles.saveBtnText}>{initialData ? '保存修改' : '创建节点'}</Text>
                    </TouchableOpacity>

                    {/* Calendar */}
                    <CustomCalendarModal
                        visible={isCalendarVisible}
                        onClose={() => setIsCalendarVisible(false)}
                        onDateSelect={handleDateSelect}
                        selectedDate={
                            calendarTarget === 'target' ? targetDate :
                                calendarTarget === 'start' ? startDate : endDate
                        }
                        title={
                            calendarTarget === 'target' ? '选择目标日期' :
                                calendarTarget === 'start' ? '选择开始日期' : '选择截止日期'
                        }
                    />
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    container: {
        width: width - 48,
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 20,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1C1C1E',
    },
    input: {
        fontSize: 16,
        color: '#333',
        backgroundColor: '#F2F2F7',
        borderRadius: 12,
        padding: 14,
        marginBottom: 16,
    },
    modeToggle: {
        flexDirection: 'row',
        backgroundColor: '#F2F2F7',
        borderRadius: 12,
        padding: 4,
        marginBottom: 16,
    },
    modeBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    modeBtnActive: {
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    modeBtnText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666',
    },
    modeBtnTextActive: {
        color: '#1C1C1E',
    },
    dateBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F2F2F7',
        borderRadius: 12,
        padding: 14,
        marginBottom: 16,
    },
    dateBtnText: {
        flex: 1,
        fontSize: 15,
        color: '#333',
        marginLeft: 10,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    saveBtn: {
        backgroundColor: '#007AFF',
        borderRadius: 14,
        padding: 16,
        alignItems: 'center',
    },
    saveBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },
});

export default MilestoneAddModal;
