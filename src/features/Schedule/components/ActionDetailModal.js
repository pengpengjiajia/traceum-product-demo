import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Alert, Image, TextInput, Platform, ActionSheetIOS, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';
import CustomCalendarModal from '@shared/components/ui/CustomCalendarModal';
import WheelPicker, { HOURS, MINUTES } from '@shared/components/ui/WheelPicker';

import { getSoulAttribute, SOUL_COLORS, CUSTOM_PALETTE_OPTIONS } from '@shared/theme/constants';
import ContextPicker from '@shared/components/shared/ContextPicker';
import { updatePlanFrequency, updatePlanUnit, updatePlanThinking, syncMentionLinks, updateHabitItemUnit, getHabitLinkedItems, updatePlanSchedule, updatePlanParent, updatePlanColorType, updatePlanLocation, addColorLabel, deleteColorLabel } from '@shared/database';
import styles from './ActionDetailModal.styles';
import useActionDetail from '../hooks/useActionDetail';

const ActionDetailModal = ({
    visible,
    onClose,
    habit,
    parentPlan,
    habitLogs,
    linkedItems = [],
    onCheckIn,
    onUpdate,
    onDelete,
    onUpdateParent,
    onUpdateItems,
    isCreateMode = false,
    onCreate,
    initialTime,
}) => {
    const navigation = useNavigation();

    const {
        // State
        currentMonth, setCurrentMonth,
        fullLogs, setFullLogs,
        isEditingTitle, setIsEditingTitle,
        titleInput, setTitleInput,
        isEditingFreq, setIsEditingFreq,
        tempFreqType, setTempFreqType,
        tempFreqValue, setTempFreqValue,
        tempUnit, setTempUnit,
        showTimePicker, setShowTimePicker,
        timeTarget, setTimeTarget,
        tempStartHour, setTempStartHour,
        tempStartMinute, setTempStartMinute,
        tempEndHour, setTempEndHour,
        tempEndMinute, setTempEndMinute,
        createParent, setCreateParent,
        createLinkedItems, setCreateLinkedItems,
        createColorType, setCreateColorType,
        createStartDate, setCreateStartDate,
        createEndDate, setCreateEndDate,
        createNote, setCreateNote,
        showStartDatePicker, setShowStartDatePicker,
        showEndDatePicker, setShowEndDatePicker,
        showContextPicker, setShowContextPicker,
        pickerMode, setPickerMode,
        showDateSection, setShowDateSection,
        showUnitPicker, setShowUnitPicker,
        locationText, setLocationText,
        content, setContent,
        images, setImages,
        showFarewellModal, setShowFarewellModal,
        showColorPicker, setShowColorPicker,
        customColorInput, setCustomColorInput,
        customLabelInput, setCustomLabelInput,
        userLabels, setUserLabels,
        showAddSection, setShowAddSection,
        farewellText, setFarewellText,
        localHabit, setLocalHabit,
        localParent, setLocalParent,
        // Computed
        logs, displayParent, soul, themeColor, streak, isCheckedToday,
        dailyDuration, totalCount, completionRate, totalHours,
        // Handlers
        handleSaveTime, openTimePicker, handleSaveTitle,
        handleCreateHabit, handleLocalCheckIn, executeCheckIn,
        handleMoreOptions, handleConfirmFarewell,
        getDetailedFreqText, calculateTotalTimes, calculateDuration,
        loadUserLabels,
    } = useActionDetail({
        visible, onClose, habit, parentPlan, habitLogs, linkedItems,
        onCheckIn, onUpdate, onDelete, onUpdateParent, onUpdateItems,
        isCreateMode, onCreate, initialTime,
    });

    if (!visible) return null;
    if (!isCreateMode && !habit) return null;

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={styles.container}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                        <Ionicons name="chevron-down" size={28} color="#C7C7CC" />
                    </TouchableOpacity>
                    {/* Badge in Header */}
                    {(() => {
                        const currentColor = localHabit?.color_type || habit?.color_type || 'pure';
                        const attr = getSoulAttribute(currentColor);
                        return (
                            <TouchableOpacity
                                onPress={() => setShowColorPicker(true)}
                                style={[styles.badgeBtn, { backgroundColor: attr.color + '15', borderColor: attr.color + '30' }]}
                            >
                                <Ionicons name="flash" size={10} color={attr.color} style={styles.badgeIcon} />
                                <Text style={[styles.badgeText, { color: attr.color }]}>
                                    {attr.label} · 行动
                                </Text>
                                <Ionicons name="chevron-down" size={12} color={attr.color} style={styles.badgeChevron} />
                            </TouchableOpacity>
                        );
                    })()}
                    {!isCreateMode && (
                        <TouchableOpacity onPress={handleMoreOptions} style={styles.moreBtn}>
                            <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
                        </TouchableOpacity>
                    )}
                    {isCreateMode && <View style={styles.headerPlaceholder} />}
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.scrollContent}
                >

                    {/* Title */}
                    {isEditingTitle || isCreateMode ? (
                        <TextInput
                            style={styles.titleInput}
                            value={titleInput}
                            onChangeText={setTitleInput}
                            autoFocus={isEditingTitle}
                            onBlur={handleSaveTitle}
                            onSubmitEditing={handleSaveTitle}
                            returnKeyType="done"
                            placeholder="输入行动名称..."
                            placeholderTextColor="#C7C7CC"
                        />
                    ) : (
                        <TouchableOpacity onPress={() => setIsEditingTitle(true)}>
                            <Text style={styles.titleText}>
                                {localHabit?.title || titleInput}
                            </Text>
                        </TouchableOpacity>
                    )}

                    {/* Breadcrumb (关联项目) */}
                    <TouchableOpacity
                        onPress={() => { setPickerMode('context'); setShowContextPicker(true); }}
                        style={styles.breadcrumbRow}
                    >
                        <Ionicons name="flag-outline" size={13} color={displayParent ? "#999" : "#007AFF"} />
                        <Text style={[styles.breadcrumbLabel, { color: displayParent ? '#999' : '#007AFF' }]} numberOfLines={1}>
                            {displayParent ? displayParent.title : '关联个人项目'}
                        </Text>
                        <Ionicons name="chevron-forward" size={12} color="#CCC" style={styles.breadcrumbChevron} />
                    </TouchableOpacity>

                    {/* ── Single Continuous Detail Card ── */}
                    <View style={[styles.card, { marginTop: 10 }]}>

                        {/* Calendar & Stats - 仅当有关联项目(displayParent存在)时才显示 */}
                        {!isCreateMode && !!displayParent && (
                            <View>
                                {/* Header & Month Nav */}
                                <View style={styles.statsRowHeader}>
                                    <Text style={styles.cardHeaderTitle}>打卡记录</Text>
                                    <View style={styles.monthNav}>
                                        <TouchableOpacity onPress={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))} style={styles.navBtn}>
                                            <Ionicons name="chevron-back" size={18} color="#666" />
                                        </TouchableOpacity>
                                        <Text style={styles.monthLabel}>
                                            {currentMonth.getFullYear()}.{currentMonth.getMonth() + 1}
                                        </Text>
                                        <TouchableOpacity onPress={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))} style={styles.navBtn}>
                                            <Ionicons name="chevron-forward" size={18} color="#666" />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* Stats Info (Merged here) */}
                                <View style={styles.statsRow}>
                                    <View style={[styles.statBox, styles.statBoxFlex]}>
                                        <Text style={styles.statBigValue}>{completionRate}<Text style={styles.statUnit}>%</Text></Text>
                                        <Text style={styles.statLabel}>完成率</Text>
                                    </View>
                                    <View style={styles.statDivider} />
                                    <View style={[styles.statBox, styles.statBoxFlex]}>
                                        <Text style={styles.statBigValue}>{totalHours}<Text style={styles.statUnit}>h</Text></Text>
                                        <Text style={styles.statLabel}>累计投入</Text>
                                    </View>
                                    <View style={styles.statDivider} />
                                    <View style={[styles.statBox, styles.statBoxFlex]}>
                                        <Text style={styles.statBigValue}>{streak}</Text>
                                        <Text style={styles.statLabel}>连续天数</Text>
                                    </View>
                                </View>

                                {/* Compact Dot Calendar */}
                                {(() => {
                                    const year = currentMonth.getFullYear();
                                    const month = currentMonth.getMonth();
                                    const daysInMonth = new Date(year, month + 1, 0).getDate();
                                    const soulAttr = getSoulAttribute(localHabit?.color_type || habit?.color_type || 'pure');
                                    const dotColor = soulAttr.color || '#34C759';
                                    const days = [];
                                    for (let d = 1; d <= daysInMonth; d++) {
                                        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                                        const isChecked = logs.has(dateStr);
                                        const isToday = dateStr === new Date().toISOString().split('T')[0];
                                        days.push(
                                            <View key={d} style={styles.calDotContainer}>
                                                <View style={[styles.calDotBase, {
                                                    backgroundColor: isChecked ? dotColor : '#ECECEC',
                                                    borderWidth: isToday ? 1.5 : 0,
                                                    borderColor: isToday ? dotColor : 'transparent',
                                                }]} />
                                            </View>
                                        );
                                    }
                                    return (
                                        <View style={styles.calDotsRow}>
                                            {days}
                                        </View>
                                    );
                                })()}
                            </View>
                        )}



                        {/* Plan Info Section */}
                        {!isCreateMode && !!displayParent && <View style={styles.sectionDivider} />}
                        <Text style={[styles.cardHeaderTitle, { marginTop: 8 }]}>详情信息</Text>

                        {/* ── 时间安排（融合：日期 + 时间 + 频率） ── */}
                        <View style={styles.detailBlock}>
                            {/* 日期 */}
                            <TouchableOpacity
                                style={styles.detailRow}
                                onPress={() => setShowDateSection(!showDateSection)}
                            >
                                <Ionicons name="calendar-outline" size={18} color="#007AFF" style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>日期</Text>
                                <Text style={styles.detailValue}>
                                    {(() => {
                                        const startD = isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date || '未设置');
                                        const endD = isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date);
                                        if (!endD) return `${startD} - 长期`;
                                        if (startD === endD) return `${startD} (当天)`;
                                        return `${startD} - ${endD}`;
                                    })()}
                                </Text>
                                <Ionicons name={showDateSection ? "chevron-up" : "chevron-forward"} size={14} color={showDateSection ? '#007AFF' : '#C7C7CC'} style={styles.detailChevron} />
                            </TouchableOpacity>

                            {/* 展开的日期设置 */}
                            {showDateSection && (
                                <View style={styles.dateSubSection}>
                                    <TouchableOpacity
                                        style={styles.dateSubRow}
                                        onPress={() => setShowStartDatePicker(true)}
                                    >
                                        <Text style={styles.dateSubLabel}>开始日期</Text>
                                        <Text style={styles.dateSubValue}>
                                            {isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date || '未设置')}
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.dateSubRow}
                                        onPress={() => setShowEndDatePicker(true)}
                                    >
                                        <Text style={styles.dateSubLabel}>截止日期</Text>
                                        <Text style={styles.dateSubValue}>
                                            {(isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date)) || '长期'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* 每日时间 */}
                            <TouchableOpacity
                                style={styles.detailRow}
                                onPress={() => openTimePicker('start')}
                            >
                                <Ionicons name="time-outline" size={18} color="#FF9500" style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>时间</Text>
                                <Text style={styles.detailValue}>
                                    {(isCreateMode ? tempStartHour : habit?.start_time) ? `${isCreateMode ? (tempStartHour + ':' + tempStartMinute) : habit?.start_time} - ${isCreateMode ? (tempEndHour + ':' + tempEndMinute) : habit?.end_time}` : '全天'}
                                </Text>
                                <Ionicons name="chevron-forward" size={14} color="#C7C7CC" style={styles.detailChevron} />
                            </TouchableOpacity>

                            {/* 打卡频率 */}
                            <TouchableOpacity
                                style={styles.detailRowNoBorder}
                                onPress={() => setIsEditingFreq(!isEditingFreq)}
                            >
                                <Ionicons name="repeat-outline" size={18} color="#AF52DE" style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>频率</Text>
                                <Text style={styles.detailValue}>{getDetailedFreqText()}</Text>
                                {isEditingFreq ? <Ionicons name="chevron-up" size={14} color="#007AFF" style={styles.detailChevron} /> : <Ionicons name="chevron-down" size={14} color="#C7C7CC" style={styles.detailChevron} />}
                            </TouchableOpacity>
                        </View>

                        {/* Freq Edit UI (Conditional) */}
                        {isEditingFreq && (
                            <View style={styles.freqEditContainer}>
                                {/* 频率类型选择器 */}
                                <View style={styles.freqTypeSegment}>
                                    {[
                                        { label: '无', value: 'none' },
                                        { label: '每日', value: 'daily' },
                                        { label: '每周', value: 'weekly' },
                                        { label: '间隔', value: 'interval' }
                                    ].map((opt) => (
                                        <TouchableOpacity
                                            key={opt.value}
                                            style={[styles.freqTypeBtn, tempFreqType === opt.value && styles.freqTypeBtnActive]}
                                            onPress={() => {
                                                setTempFreqType(opt.value);
                                                setTempFreqValue('');
                                                // 修复：切换类型时不立即清空数据库，等用户设置完 value 后再持久化
                                                // daily/none 无需额外 value，直接持久化
                                                if (!isCreateMode && (opt.value === 'daily' || opt.value === 'none')) {
                                                    updatePlanFrequency(habit.id, opt.value, '');
                                                }
                                            }}
                                        >
                                            <Text style={[styles.freqTypeText, tempFreqType === opt.value && styles.freqTypeTextActive]}>{opt.label}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                {/* 每周：星期选择器 */}
                                {tempFreqType === 'weekly' && (
                                    <View style={styles.weekContainer}>
                                        <Text style={styles.subLabel}>选择打卡的星期</Text>
                                        <View style={styles.weekRow}>
                                            {[
                                                { label: '日', value: '0' },
                                                { label: '一', value: '1' },
                                                { label: '二', value: '2' },
                                                { label: '三', value: '3' },
                                                { label: '四', value: '4' },
                                                { label: '五', value: '5' },
                                                { label: '六', value: '6' },
                                            ].map((day) => {
                                                const selected = tempFreqValue.split(',').filter(Boolean).includes(day.value);
                                                return (
                                                    <TouchableOpacity
                                                        key={day.value}
                                                        style={[styles.weekBtn, selected && styles.weekBtnActive]}
                                                        onPress={() => {
                                                            // 切换选中态
                                                            const current = tempFreqValue.split(',').filter(Boolean);
                                                            let updated;
                                                            if (selected) {
                                                                updated = current.filter(d => d !== day.value);
                                                            } else {
                                                                updated = [...current, day.value].sort();
                                                            }
                                                            const newVal = updated.join(',');
                                                            setTempFreqValue(newVal);
                                                            // 编辑模式实时持久化
                                                            if (!isCreateMode) {
                                                                updatePlanFrequency(habit.id, 'weekly', newVal);
                                                            }
                                                        }}
                                                    >
                                                        <Text style={[styles.weekBtnText, selected && styles.weekBtnTextActive]}>{day.label}</Text>
                                                    </TouchableOpacity>
                                                );
                                            })}
                                        </View>
                                    </View>
                                )}

                                {/* 间隔：天数输入 */}
                                {tempFreqType === 'interval' && (
                                    <View style={styles.intervalRow}>
                                        <Text style={styles.intervalText}>每</Text>
                                        <TextInput
                                            style={styles.intervalInput}
                                            value={tempFreqValue}
                                            onChangeText={(text) => {
                                                // 只允许数字
                                                const num = text.replace(/[^0-9]/g, '');
                                                setTempFreqValue(num);
                                            }}
                                            onBlur={() => {
                                                // 失焦时持久化
                                                if (!isCreateMode && tempFreqValue) {
                                                    updatePlanFrequency(habit.id, 'interval', tempFreqValue);
                                                }
                                            }}
                                            keyboardType="number-pad"
                                            placeholder="2"
                                            placeholderTextColor="#CCC"
                                            maxLength={3}
                                        />
                                        <Text style={styles.intervalText}>天一次</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* 打卡单位 */}
                        {/* ── 行动属性（融合：单位 + 次数 + 地点） ── */}
                        <View style={styles.detailBlock}>
                            {/* 打卡单位 */}
                            <TouchableOpacity
                                style={styles.detailRow}
                                onPress={() => {
                                    if (Platform.OS === 'ios') {
                                        ActionSheetIOS.showActionSheetWithOptions(
                                            {
                                                options: ['取消', '次', 'km', 'h', 'min', '页', '自定义...'],
                                                cancelButtonIndex: 0,
                                            },
                                            async (idx) => {
                                                const units = ['', '次', 'km', 'h', 'min', '页'];
                                                if (idx >= 1 && idx <= 5) {
                                                    const u = units[idx];
                                                    setTempUnit(u);
                                                    if (!isCreateMode) {
                                                        await updatePlanUnit(habit.id, u);
                                                        onUpdate && onUpdate();
                                                    }
                                                } else if (idx === 6) {
                                                    Alert.prompt('自定义单位', '请输入打卡单位名称', [
                                                        { text: '取消', style: 'cancel' },
                                                        {
                                                            text: '确定',
                                                            onPress: async (text) => {
                                                                if (text && text.trim()) {
                                                                    setTempUnit(text.trim());
                                                                    if (!isCreateMode) {
                                                                        await updatePlanUnit(habit.id, text.trim());
                                                                        onUpdate && onUpdate();
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    ], 'plain-text', '');
                                                }
                                            }
                                        );
                                    }
                                }}
                            >
                                <Ionicons name="speedometer-outline" size={18} color="#34C759" style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>单位</Text>
                                <Text style={styles.detailValue}>{tempUnit || '无 (仅打卡)'}</Text>
                                <Ionicons name="chevron-forward" size={14} color="#C7C7CC" style={styles.detailChevron} />
                            </TouchableOpacity>

                            {/* 预计完成次数 */}
                            <View style={styles.detailRow}>
                                <Ionicons name="flag" size={16} color="#8E8E93" style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>次数</Text>
                                <Text style={styles.detailValueGreen}>{calculateTotalTimes()} 次</Text>
                            </View>

                            {/* 地点 */}
                            <TouchableOpacity
                                style={styles.detailRowNoBorder}
                                onPress={() => {
                                    if (Platform.OS === 'ios') {
                                        Alert.prompt('设置地点', '请输入行动地点', [
                                            {
                                                text: '清除', style: 'destructive', onPress: async () => {
                                                    setLocationText('');
                                                    if (!isCreateMode && habit?.id) {
                                                        await updatePlanLocation(habit.id, null);
                                                        onUpdate && onUpdate();
                                                    }
                                                }
                                            },
                                            { text: '取消', style: 'cancel' },
                                            {
                                                text: '确定', onPress: async (text) => {
                                                    if (text && text.trim()) {
                                                        setLocationText(text.trim());
                                                        if (!isCreateMode && habit?.id) {
                                                            await updatePlanLocation(habit.id, text.trim());
                                                            onUpdate && onUpdate();
                                                        }
                                                    }
                                                }
                                            }
                                        ], 'plain-text', locationText);
                                    }
                                }}
                            >
                                <Ionicons name="location-outline" size={18} color="#FF6B6B" style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>地点</Text>
                                <Text style={styles.detailValue}>{locationText || '未设置'}</Text>
                                <Ionicons name="chevron-forward" size={14} color="#C7C7CC" style={styles.detailChevron} />
                            </TouchableOpacity>
                        </View>

                        {/* 分割线 */}
                        <View style={styles.sectionDivider} />

                        {/* Apple 同步状态行 */}
                        {!isCreateMode && (
                            <TouchableOpacity
                                onPress={() => {
                                    try {
                                        Promise.all([
                                            AsyncStorage.getItem('apple_sync_calendar'),
                                            AsyncStorage.getItem('apple_sync_reminders'),
                                        ]).then(async ([calPref, remPref]) => {
                                            if (calPref !== 'true' && remPref !== 'true') {
                                                Alert.alert('未开启同步', '请在设置页开启 Apple 日历或提醒事项同步');
                                                return;
                                            }
                                            const todayStr = new Date().toISOString().split('T')[0];
                                            const action = localHabit || habit;
                                            let synced = false;
                                            if (calPref === 'true' && action.start_time && action.end_time) {
                                                await syncActionToCalendar(action, todayStr);
                                                synced = true;
                                            }
                                            if (remPref === 'true') {
                                                await syncActionToReminder(action, todayStr);
                                                synced = true;
                                            }
                                            if (synced) {
                                                Alert.alert('✅ 已同步', '行动已同步到 Apple 日历/提醒事项');
                                            }
                                        });
                                    } catch (e) {
                                        Alert.alert('同步失败', e.message);
                                    }
                                }}
                                style={styles.syncRow}
                            >
                                <Ionicons name="sync-outline" size={18} color="#007AFF" style={styles.detailIcon} />
                                <Text style={styles.syncLabel}>同步到 Apple 日历</Text>
                                <View style={styles.linkedItemBody} />
                                {(localHabit?.apple_event_id || localHabit?.apple_reminder_id) && (
                                    <View style={styles.syncStatusRow}>
                                        <View style={styles.syncDot} />
                                        <Text style={styles.syncStatusText}>已同步</Text>
                                    </View>
                                )}
                                <Ionicons name="chevron-forward" size={14} color="#C7C7CC" style={styles.detailChevron} />
                            </TouchableOpacity>
                        )}

                        {/* 分割线 */}
                        <View style={styles.sectionDivider} />

                        {/* Linked Items Section */}
                        <View style={styles.linkedSectionContainer}>
                            <View style={styles.linkedSectionHeader}>
                                <View style={styles.linkedSectionTitleRow}>
                                    <Ionicons name="cube" size={18} color="#34C759" style={styles.badgeIcon} />
                                    <Text style={styles.cardHeaderTitle}>关联实体</Text>
                                </View>
                                <TouchableOpacity onPress={() => {
                                    setPickerMode('item');
                                    setShowContextPicker(true);
                                }}>
                                    <Ionicons name="add-circle" size={24} color="#E0E0E0" />
                                </TouchableOpacity>
                            </View>

                            <View>
                                {(isCreateMode ? createLinkedItems : linkedItems).length === 0 ? (
                                    <Text style={styles.emptyLogText}>暂无关联实体</Text>
                                ) : (
                                    (isCreateMode ? createLinkedItems : linkedItems).map((item, index) => (
                                        <View key={item.id + index}>
                                            <View style={styles.linkedItemRow}>
                                                <View style={styles.linkedItemIcon}>
                                                    {item.image ? (
                                                        <Image source={{ uri: item.image }} style={{ width: '100%', height: '100%' }} />
                                                    ) : (
                                                        <Ionicons name="image-outline" size={20} color="#CCC" />
                                                    )}
                                                </View>
                                                <View style={styles.linkedItemBody}>
                                                    <Text style={styles.linkedItemTitle}>{item.title}</Text>
                                                    {/* 显示当前单位 */}
                                                    <TouchableOpacity
                                                        onPress={() => {
                                                            if (isCreateMode) return;
                                                            setShowUnitPicker(showUnitPicker === item.id ? null : item.id);
                                                        }}
                                                    >
                                                        <Text style={styles.linkedItemSubtitle}>
                                                            📏 单位: {item.link_unit || '次'}
                                                        </Text>
                                                    </TouchableOpacity>
                                                </View>
                                                <TouchableOpacity onPress={() => {
                                                    // Remove logic
                                                }}>
                                                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                                                </TouchableOpacity>
                                            </View>

                                            {/* 单位选择器 */}
                                            {showUnitPicker === item.id && !isCreateMode && (
                                                <View style={styles.unitPickerRow}>
                                                    {['次', 'km', 'h', 'min', '页', '千米'].map(u => (
                                                        <TouchableOpacity
                                                            key={u}
                                                            style={[
                                                                styles.unitBtn,
                                                                item.link_unit === u && styles.unitBtnActive
                                                            ]}
                                                            onPress={() => {
                                                                updateHabitItemUnit(habit.id, item.id, u).then(() => {
                                                                    if (onUpdate) onUpdate();
                                                                    setShowUnitPicker(null);
                                                                });
                                                            }}
                                                        >
                                                            <Text style={[
                                                                styles.unitBtnText,
                                                                item.link_unit === u && styles.unitBtnTextActive
                                                            ]}>{u}</Text>
                                                        </TouchableOpacity>
                                                    ))}
                                                    {/* 自定义单位 */}
                                                    <TouchableOpacity
                                                        style={styles.unitBtnCustom}
                                                        onPress={() => {
                                                            Alert.prompt('自定义单位', '请输入单位名称', [
                                                                { text: '取消', style: 'cancel' },
                                                                {
                                                                    text: '确定', onPress: async (text) => {
                                                                        if (text && text.trim()) {
                                                                            await updateHabitItemUnit(habit.id, item.id, text.trim());
                                                                            if (onUpdate) onUpdate();
                                                                            setShowUnitPicker(null);
                                                                        }
                                                                    }
                                                                }
                                                            ], 'plain-text', '');
                                                        }}
                                                    >
                                                        <Text style={styles.unitBtnCustomText}>+ 自定义</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                        </View>
                                    ))
                                )}
                            </View>
                        </View>
                    </View>



                    {/* 告别状态标记 */}
                    {!isCreateMode && (habit?.status === 'farewell') && (
                        <View style={[styles.card, styles.farewellCard]}>
                            <View style={styles.farewellHeader}>
                                <Ionicons name="leaf" size={18} color="#9E9E9E" style={styles.badgeIcon} />
                                <Text style={styles.farewellTitle}>🍂 已告别</Text>
                            </View>
                            {habit.farewell_reflection ? (
                                <Text style={styles.farewellReflection}>
                                    「{habit.farewell_reflection}」
                                </Text>
                            ) : (
                                <Text style={styles.farewellEmpty}>无告别感悟</Text>
                            )}
                        </View>
                    )}

                    {/* Create Button (only create mode) */}
                    {isCreateMode && (
                        <TouchableOpacity style={[styles.actionBtn, styles.createBtn]} onPress={handleCreateHabit}>
                            <Text style={styles.actionBtnText}>创建行动</Text>
                        </TouchableOpacity>
                    )}
                </ScrollView>

                {/* Suggestions List (MOVED TO EDIT MODAL) */}
                {/* 开始日期选择器 */}
                <CustomCalendarModal
                    visible={showStartDatePicker}
                    onClose={() => setShowStartDatePicker(false)}
                    onDateSelect={async (date) => {
                        if (isCreateMode) {
                            if (createEndDate && date > createEndDate) {
                                setCreateEndDate(null);
                            }
                            setCreateStartDate(date);
                        } else {
                            await updatePlanSchedule(habit.id, { start_date: date });
                            // 立即更新本地状态，无需重新打开页面
                            setLocalHabit(prev => ({ ...prev, start_date: date }));
                            onUpdate && onUpdate();
                        }
                        setShowStartDatePicker(false);
                    }}
                    selectedDate={isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date)}
                    title="选择开始日期"
                />

                {/* 结束日期选择器 */}
                <CustomCalendarModal
                    visible={showEndDatePicker}
                    onClose={() => setShowEndDatePicker(false)}
                    onDateSelect={async (date) => {
                        if (isCreateMode) {
                            if (date < createStartDate) {
                                Alert.alert('日期无效', '截止日期不能早于开始日期');
                                return;
                            }
                            setCreateEndDate(date);
                        } else {
                            await updatePlanSchedule(habit.id, { end_date: date });
                            // 立即更新本地状态
                            setLocalHabit(prev => ({ ...prev, end_date: date }));
                            onUpdate && onUpdate();
                        }
                        setShowEndDatePicker(false);
                    }}
                    selectedDate={isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date)}
                    title="选择截止日期"
                />

                {/* Time Picker Modal */}
                < Modal visible={showTimePicker} transparent animationType="fade" >
                    <View style={styles.pickerOverlay}>
                        <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowTimePicker(false)} />
                        <View style={styles.pickerContainer}>
                            <View style={styles.pickerHeader}>
                                <Text style={styles.pickerTitle}>
                                    {timeTarget === 'start' ? '开始时间' : '结束时间'}
                                </Text>
                                <TouchableOpacity onPress={handleSaveTime}>
                                    <Text style={styles.pickerDone}>完成</Text>
                                </TouchableOpacity>
                            </View>
                            <View style={styles.wheelRow}>
                                <WheelPicker
                                    data={HOURS}
                                    selectedValue={timeTarget === 'start' ? tempStartHour : tempEndHour}
                                    onValueChange={timeTarget === 'start' ? setTempStartHour : setTempEndHour}
                                    visible={showTimePicker}
                                />
                                <Text style={styles.colon}>:</Text>
                                <WheelPicker
                                    data={MINUTES}
                                    selectedValue={timeTarget === 'start' ? tempStartMinute : tempEndMinute}
                                    onValueChange={timeTarget === 'start' ? setTempStartMinute : setTempEndMinute}
                                    visible={showTimePicker}
                                />
                            </View>
                            <View style={styles.timePickerTabs}>
                                <TouchableOpacity onPress={() => setTimeTarget('start')} style={[styles.timePickerTab, { opacity: timeTarget === 'start' ? 1 : 0.5 }]}>
                                    <Text style={styles.timePickerTabText}>设置开始</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setTimeTarget('end')} style={[styles.timePickerTab, { opacity: timeTarget === 'end' ? 1 : 0.5 }]}>
                                    <Text style={styles.timePickerTabText}>设置结束</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal >

                {/* 内嵌编辑 Modal 已移除 — 现在直接导航到 BioDetailScreen */}

                {/* Picker (Context or Item) */}
                < ContextPicker
                    visible={showContextPicker}
                    onClose={() => setShowContextPicker(false)}
                    onSelect={async (ctx) => {
                        if (pickerMode === 'context') {
                            // Project Mode
                            if (isCreateMode) {
                                setCreateParent(ctx);
                            } else {
                                // Edit Mode: Update Parent Logic
                                if (ctx) {
                                    await updatePlanParent(habit.id, ctx.id);
                                    // 立即更新本地状态
                                    setLocalParent(ctx);
                                    if (onUpdateParent) {
                                        // Fallback to prop if provided
                                        onUpdateParent(ctx);
                                    } else {
                                        // 强制覆盖 localHabit 或重新加载
                                        setLocalHabit(prev => ({ ...prev, parent_id: ctx.id }));
                                        if (onUpdate) onUpdate();
                                    }
                                } else {
                                    // 选择了 "无关联"
                                    await updatePlanParent(habit.id, null);
                                    setLocalHabit(prev => ({ ...prev, parent_id: null }));
                                    setLocalParent(null);
                                    if (onUpdate) onUpdate();
                                }
                            }
                        } else {
                            // Item Mode
                            if (!ctx) return;
                            if (isCreateMode) {
                                if (!createLinkedItems.some(i => i.id === ctx.id)) {
                                    setCreateLinkedItems([...createLinkedItems, ctx]);
                                }
                            } else {
                                // Edit Mode
                                if (!linkedItems.some(i => i.id === ctx.id)) {
                                    if (onUpdateItems) onUpdateItems([...linkedItems, ctx]);
                                }
                            }
                        }
                    }}
                    mode={pickerMode}
                    selectedId={pickerMode === 'context' ? (isCreateMode ? createParent?.id : (localHabit?.parent_id || habit?.parent_id)) : null}
                />

                <ColorLabelPicker
                    visible={showColorPicker}
                    onClose={() => setShowColorPicker(false)}
                    currentColorType={localHabit?.color_type || habit?.color_type || 'pure'}
                    planId={habit?.id}
                    isCreateMode={isCreateMode}
                    onSelect={(newType) => {
                        setLocalHabit(prev => ({ ...prev, color_type: newType }));
                        onUpdate && onUpdate();
                    }}
                />

                {/* 告别反思 Modal */}
                <Modal visible={showFarewellModal} transparent animationType="fade">
                    <View style={styles.farewellOverlay}>
                        <View style={styles.farewellSheet}>
                            <Text style={styles.farewellModalTitle}>🍂 告别这个行动</Text>
                            <Text style={styles.farewellModalSub}>
                                这段经历教会了你什么？
                            </Text>
                            <TextInput
                                style={styles.farewellModalInput}
                                value={farewellText}
                                onChangeText={setFarewellText}
                                placeholder="写下你的感悟...（可留空）"
                                placeholderTextColor="#FFCC80"
                                multiline
                                autoFocus
                            />
                            <View style={styles.farewellBtnRow}>
                                <TouchableOpacity
                                    style={styles.farewellCancelBtn}
                                    onPress={() => { setShowFarewellModal(false); setFarewellText(''); }}
                                >
                                    <Text style={styles.farewellCancelText}>取消</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.farewellConfirmBtn}
                                    onPress={handleConfirmFarewell}
                                >
                                    <Text style={styles.farewellConfirmText}>确认告别</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>

            </View>
        </Modal>
    );
};


export default React.memo(ActionDetailModal);
