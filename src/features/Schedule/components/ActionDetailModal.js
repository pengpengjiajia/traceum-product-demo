import React, { useMemo } from 'react';
import { View, Text, Modal,  ScrollView, Alert, TextInput, Platform, ActionSheetIOS, Switch, LayoutAnimation, UIManager } from 'react-native';
import Bounceable from '@shared/components/ui/Bounceable';
import PageSheetHeader from '@shared/components/ui/PageSheetHeader';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ColorLabelPicker from '@shared/components/shared/ColorLabelPicker';
import CustomCalendarModal from '@shared/components/ui/CustomCalendarModal';
import WheelPicker, { HOURS, MINUTES } from '@shared/components/ui/WheelPicker';

import { getSoulAttribute } from '@shared/theme/constants';
import ContextPicker from '@shared/components/shared/ContextPicker';
import { updatePlanFrequency, updatePlanUnit, updateHabitItemUnit, updatePlanSchedule, updatePlanParent, updatePlanLocation } from '@shared/database';
import { getStyles } from './ActionDetailModal.styles';
import useActionDetail from '../hooks/useActionDetail';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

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
        showColorPicker, setShowColorPicker,
        customColorInput, setCustomColorInput,
        customLabelInput, setCustomLabelInput,
        userLabels, setUserLabels,
        showAddSection, setShowAddSection,
        farewellText, setFarewellText,
        localHabit, setLocalHabit,
        localParent, setLocalParent,
        timeEnabled, setTimeEnabled,
        freqEnabled, setFreqEnabled,
        // Computed
        logs, displayParent, soul, themeColor, streak, isCheckedToday,
        dailyDuration, totalCount, completionRate, totalHours,
        // Handlers
        handleSaveTime, openTimePicker, handleSaveTitle,
        handleCreateHabit, handleLocalCheckIn, executeCheckIn,
        handleMoreOptions, handleAppleSync,
        getDetailedFreqText, calculateTotalTimes, calculateDuration,
        loadUserLabels,
    } = useActionDetail({
        visible, onClose, habit, parentPlan, habitLogs, linkedItems,
        onCheckIn, onUpdate, onDelete, onUpdateParent, onUpdateItems,
        isCreateMode, onCreate, initialTime,
    });

    const ac = useAdaptiveColors('schedule');
    const styles = useMemo(() => getStyles(ac), [ac]);

    if (!visible) return null;
    if (!isCreateMode && !habit) return null;

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
            <View style={[styles.container, { backgroundColor: ac.modalBg }]}>
                <PageSheetHeader
                    onClose={onClose}
                    backgroundColor={ac.modalBg}
                    center={
                        (() => {
                            const currentColor = localHabit?.color_type || habit?.color_type || 'pure';
                            const attr = getSoulAttribute(currentColor);
                            return (
                                <Bounceable
                                    onPress={() => setShowColorPicker(true)}
                                    contentStyle={[styles.badgeBtn, { backgroundColor: attr.color + '15', borderColor: attr.color + '30' }]}
                                >
                                    <Ionicons name="flash" size={10} color={attr.color} style={styles.badgeIcon} />
                                    <Text style={[styles.badgeText, { color: attr.color }]}>
                                        {attr.label} · 行动
                                    </Text>
                                    <Ionicons name="chevron-down" size={12} color={attr.color} style={styles.badgeChevron} />
                                </Bounceable>
                            );
                        })()
                    }
                    right={
                        !isCreateMode ? (
                            <Bounceable onPress={handleMoreOptions} contentStyle={styles.moreBtn}>
                                <Ionicons name="ellipsis-horizontal" size={24} color={ac.text2} />
                            </Bounceable>
                        ) : (
                            <Bounceable onPress={handleCreateHabit} contentStyle={styles.createHeaderBtn}>
                                <Text style={styles.createHeaderBtnText}>保存</Text>
                            </Bounceable>
                        )
                    }
                />

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.scrollContent}
                >

                    {/* ── 一卡到底 ── */}
                    <View style={[styles.card, { marginTop: 10, backgroundColor: ac.modalBg, borderColor: ac.isDark ? ac.cardBorder : 'rgba(0,0,0,0.04)' }]}>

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
                            <Bounceable onPress={() => setIsEditingTitle(true)}>
                                <Text style={styles.titleText}>
                                    {localHabit?.title || titleInput}
                                </Text>
                            </Bounceable>
                        )}

                        {/* Breadcrumb (关联项目) */}
                        <Bounceable
                            onPress={() => { setPickerMode('context'); setShowContextPicker(true); }}
                            contentStyle={styles.breadcrumbRow}
                        >
                            <Ionicons name="flag-outline" size={13} color={displayParent ? ac.text3 : ac.tint} />
                            <Text style={[styles.breadcrumbLabel, { color: displayParent ? ac.text3 : ac.tint }]} numberOfLines={1}>
                                {displayParent ? displayParent.title : '关联个人项目'}
                            </Text>
                            <Ionicons name="chevron-forward" size={12} color={ac.text3} style={styles.breadcrumbChevron} />
                        </Bounceable>

                        {/* 根源路径：🎯 愿景 → 📂 项目 → 行动 */}
                        {!isCreateMode && habit?._visionTitle && (
                            <View style={styles.rootsPathRow}>
                                <Text style={styles.rootsPathText} numberOfLines={1}>
                                    🎯 {habit._visionTitle}
                                    {displayParent ? ` → 📂 ${displayParent.title}` : ''}
                                    {` → ${localHabit?.title || habit?.title}`}
                                </Text>
                            </View>
                        )}


                        {/* ── 时间安排（融合：日期 + 时间 + 频率 + 地点） ── */}
                        <View style={styles.detailBlock}>
                            {/* 日期 */}
                            <Bounceable
                                contentStyle={styles.detailRow}
                                onPress={() => setShowDateSection(!showDateSection)}
                            >
                                <Ionicons name="calendar-outline" size={18} color={ac.text3} style={styles.detailIcon} />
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
                                <Ionicons name={showDateSection ? "chevron-up" : "chevron-forward"} size={14} color={showDateSection ? ac.tint : ac.text3} style={styles.detailChevron} />
                            </Bounceable>

                            {/* 展开的日期设置 */}
                            {showDateSection && (
                                <View style={styles.dateSubSection}>
                                    <Bounceable
                                        style={styles.dateSubRow}
                                        onPress={() => setShowStartDatePicker(true)}
                                    >
                                        <Text style={styles.dateSubLabel}>开始日期</Text>
                                        <Text style={styles.dateSubValue}>
                                            {isCreateMode ? createStartDate : (localHabit?.start_date || habit?.start_date || '未设置')}
                                        </Text>
                                    </Bounceable>
                                    <Bounceable
                                        style={styles.dateSubRow}
                                        onPress={() => setShowEndDatePicker(true)}
                                    >
                                        <Text style={styles.dateSubLabel}>截止日期</Text>
                                        <Text style={styles.dateSubValue}>
                                            {(isCreateMode ? createEndDate : (localHabit?.end_date || habit?.end_date)) || '长期'}
                                        </Text>
                                    </Bounceable>
                                </View>
                            )}

                        {/* 每日时间——带开关 */}
                            <View style={styles.detailRow}>
                                <Ionicons name="time-outline" size={18} color={ac.text2} style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>时间</Text>
                                <View style={{ flex: 1 }} />
                                {timeEnabled && (
                                    <Bounceable onPress={() => openTimePicker('start')} style={{ marginRight: 8 }}>
                                        <Text style={[styles.detailValue, { color: ac.tint }]}>
                                            {(isCreateMode ? tempStartHour : habit?.start_time) ? `${isCreateMode ? (tempStartHour + ':' + tempStartMinute) : habit?.start_time} - ${isCreateMode ? (tempEndHour + ':' + tempEndMinute) : habit?.end_time}` : '设定时间'}
                                        </Text>
                                    </Bounceable>
                                )}
                                {!timeEnabled && (
                                    <Text style={[styles.detailValue, { color: ac.text3, marginRight: 8 }]}>未设定</Text>
                                )}
                                <Switch
                                    value={timeEnabled}
                                    onValueChange={async (val) => {
                                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                        setTimeEnabled(val);
                                        if (!val && !isCreateMode && habit?.id) {
                                            await updatePlanSchedule(habit.id, { start_time: null, end_time: null });
                                            setLocalHabit(prev => ({ ...prev, start_time: null, end_time: null }));
                                            onUpdate && onUpdate();
                                        }
                                    }}
                                    trackColor={{ false: ac.divider, true: '#34C759' }}
                                    thumbColor="#FFF"
                                    style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                                />
                            </View>

                            {/* 打卡频率——带开关 */}
                            <View style={styles.detailRow}>
                                <Ionicons name="repeat-outline" size={18} color={ac.text2} style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>频率</Text>
                                <View style={{ flex: 1 }} />
                                {freqEnabled && (
                                    <Bounceable onPress={() => setIsEditingFreq(!isEditingFreq)} style={{ marginRight: 8 }}>
                                        <Text style={[styles.detailValue, { color: ac.tint }]}>{getDetailedFreqText()}</Text>
                                    </Bounceable>
                                )}
                                {!freqEnabled && (
                                    <Text style={[styles.detailValue, { color: ac.text3, marginRight: 8 }]}>未设定</Text>
                                )}
                                <Switch
                                    value={freqEnabled}
                                    onValueChange={async (val) => {
                                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                                        setFreqEnabled(val);
                                        if (val) {
                                            setTempFreqType('daily');
                                            setIsEditingFreq(true);
                                            if (!isCreateMode && habit?.id) {
                                                await updatePlanFrequency(habit.id, 'daily', '');
                                            }
                                        } else {
                                            setTempFreqType('none');
                                            setTempFreqValue('');
                                            setIsEditingFreq(false);
                                            if (!isCreateMode && habit?.id) {
                                                await updatePlanFrequency(habit.id, 'none', '');
                                                onUpdate && onUpdate();
                                            }
                                        }
                                    }}
                                    trackColor={{ false: ac.divider, true: '#34C759' }}
                                    thumbColor="#FFF"
                                    style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                                />
                            </View>

                            {/* 地点 */}
                            <Bounceable
                                contentStyle={styles.detailRowNoBorder}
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
                                <Ionicons name="location-outline" size={18} color={ac.text3} style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>地点</Text>
                                <Text style={styles.detailValue}>{locationText || '未设置'}</Text>
                                <Ionicons name="chevron-forward" size={14} color={ac.text3} style={styles.detailChevron} />
                            </Bounceable>
                        </View>

                        {/* Freq Edit UI (Conditional — 只在开关开启时显示) */}
                        {freqEnabled && isEditingFreq && (
                            <View style={styles.freqEditContainer}>
                                {/* 频率类型选择器 */}
                                <View style={styles.freqTypeSegment}>
                                    {[
                                        { label: '待办', value: 'none' },
                                        { label: '每日', value: 'daily' },
                                        { label: '每周', value: 'weekly' },
                                        { label: '间隔', value: 'interval' }
                                    ].map((opt) => (
                                        <Bounceable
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
                                        </Bounceable>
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
                                                    <Bounceable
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
                                                    </Bounceable>
                                                );
                                            })}
                                        </View>
                                    </View>
                                )}

                                {/* 间隔：天数输入 */}
                                {tempFreqType === 'interval' && (
                                    <View style={styles.intervalRow}>
                                        <Text style={[styles.intervalText, { color: ac.text1, fontWeight: '600' }]}>每</Text>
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
                                            placeholderTextColor={ac.text3}
                                            maxLength={3}
                                        />
                                        <Text style={[styles.intervalText, { color: ac.text1, fontWeight: '600' }]}>天一次</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        {/* 打卡单位 */}
                        {/* ── 行动属性（融合：单位 + 次数 + 地点） ── */}
                        <View style={styles.detailBlock}>
                            {/* 打卡单位 */}
                            <Bounceable
                                contentStyle={styles.detailRow}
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
                                <Ionicons name="speedometer-outline" size={18} color={ac.text3} style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>单位</Text>
                                <Text style={styles.detailValue}>{tempUnit || '无 (仅打卡)'}</Text>
                                <Ionicons name="chevron-forward" size={14} color={ac.text3} style={styles.detailChevron} />
                            </Bounceable>

                            {/* 预计完成次数 */}
                            <View style={styles.detailRow}>
                                <Ionicons name="flag" size={16} color={ac.text2} style={styles.detailIcon} />
                                <Text style={styles.detailLabel}>次数</Text>
                                <Text style={styles.detailValueGreen}>{calculateTotalTimes()} 次</Text>
                            </View>

                            {/* 累计投入（有值才显示） */}
                            {!isCreateMode && totalHours > 0 && (
                                <View style={styles.detailRow}>
                                    <Ionicons name="time-outline" size={18} color={ac.text3} style={styles.detailIcon} />
                                    <Text style={styles.detailLabel}>累计投入</Text>
                                    <Text style={styles.detailValueGreen}>{totalHours}h</Text>
                                </View>
                            )}

                            {/* 连续天数（有值才显示） */}
                            {!isCreateMode && streak > 0 && (
                                <View style={styles.detailRow}>
                                    <Ionicons name="flame-outline" size={18} color={ac.text2} style={styles.detailIcon} />
                                    <Text style={styles.detailLabel}>连续</Text>
                                    <Text style={styles.detailValueGreen}>{streak} 天</Text>
                                </View>
                            )}
                        </View>


                        {/* Linked Items Section */}
                        <View style={styles.linkedSectionContainer}>
                            <View style={styles.linkedSectionHeader}>
                                <View style={styles.linkedSectionTitleRow}>
                                    <Ionicons name="cube" size={18} color={ac.text3} style={styles.badgeIcon} />
                                    <Text style={styles.cardHeaderTitle}>关联实体</Text>
                                </View>
                                <Bounceable onPress={() => {
                                    setPickerMode('item');
                                    setShowContextPicker(true);
                                }}>
                                    <Ionicons name="add-circle" size={24} color={ac.text3} />
                                </Bounceable>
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
                                                        <Image source={item.image} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                                                    ) : (
                                                        <Ionicons name="image-outline" size={20} color={ac.text3} />
                                                    )}
                                                </View>
                                                <View style={styles.linkedItemBody}>
                                                    <Text style={styles.linkedItemTitle}>{item.title}</Text>
                                                    {/* 显示当前单位 */}
                                                    <Bounceable
                                                        onPress={() => {
                                                            if (isCreateMode) return;
                                                            setShowUnitPicker(showUnitPicker === item.id ? null : item.id);
                                                        }}
                                                    >
                                                        <Text style={styles.linkedItemSubtitle}>
                                                            📏 单位: {item.link_unit || '次'}
                                                        </Text>
                                                    </Bounceable>
                                                </View>
                                                <Bounceable onPress={() => {
                                                    // Remove logic
                                                }}>
                                                    <Ionicons name="chevron-forward" size={16} color={ac.text3} />
                                                </Bounceable>
                                            </View>

                                            {/* 单位选择器 */}
                                            {showUnitPicker === item.id && !isCreateMode && (
                                                <View style={styles.unitPickerRow}>
                                                    {['次', 'km', 'h', 'min', '页', '千米'].map(u => (
                                                        <Bounceable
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
                                                        </Bounceable>
                                                    ))}
                                                    {/* 自定义单位 */}
                                                    <Bounceable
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
                                                    </Bounceable>
                                                </View>
                                            )}
                                        </View>
                                    ))
                                )}
                            </View>
                        </View>
                    </View>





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
                        <Bounceable style={{ flex: 1 }} onPress={() => setShowTimePicker(false)} />
                        <View style={styles.pickerContainer}>
                            <View style={styles.pickerHeader}>
                                <Text style={styles.pickerTitle}>
                                    {timeTarget === 'start' ? '开始时间' : '结束时间'}
                                </Text>
                                <Bounceable onPress={handleSaveTime}>
                                    <Text style={styles.pickerDone}>完成</Text>
                                </Bounceable>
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
                                <Bounceable onPress={() => setTimeTarget('start')} style={[styles.timePickerTab, { opacity: timeTarget === 'start' ? 1 : 0.5 }]}>
                                    <Text style={styles.timePickerTabText}>设置开始</Text>
                                </Bounceable>
                                <Bounceable onPress={() => setTimeTarget('end')} style={[styles.timePickerTab, { opacity: timeTarget === 'end' ? 1 : 0.5 }]}>
                                    <Text style={styles.timePickerTabText}>设置结束</Text>
                                </Bounceable>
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



            </View>
        </Modal>
    );
};


export default React.memo(ActionDetailModal);
