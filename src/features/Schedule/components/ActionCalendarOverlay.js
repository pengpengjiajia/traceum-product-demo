/**
 * ActionCalendarOverlay - 行动日历覆盖层组件
 * 
 * 从 ScheduleScreen.js 提取的行动日历二级页面覆盖层。
 * 包含日期显示、日/周/月视图切换分段控件、以及 ScheduleView 内容。
 */

import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScheduleView from './ScheduleView';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';

const screenHeight = Dimensions.get('window').height;

export default function ActionCalendarOverlay({
    overlayAnim,
    insets,
    actionSubView,
    onChangeSubView,
    scheduleData,
    onOpenCreateHabit,
    onOpenPlanDetail,
    onCreateAction,
    onEventTimeUpdate,
    onClose,
    navigation,
    COLORS,
}) {
    // 日视图选中日期（默认=今天）
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const [selectedDate, setSelectedDate] = useState(todayStr);
    const handleDateChange = useCallback((newDate) => setSelectedDate(newDate), []);
    const ac = useAdaptiveColors('schedule');

    // 左右箭头：按天切换
    const goToPrevDay = useCallback(() => {
        setSelectedDate(prev => {
            const d = new Date(prev + 'T00:00:00');
            d.setDate(d.getDate() - 1);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        });
    }, []);
    const goToNextDay = useCallback(() => {
        setSelectedDate(prev => {
            const d = new Date(prev + 'T00:00:00');
            d.setDate(d.getDate() + 1);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        });
    }, []);

    // 根据 selectedDate 计算显示的日期信息
    const displayDate = selectedDate ? new Date(selectedDate + 'T00:00:00') : new Date();
    const dayNum = displayDate.getDate();
    const monthText = `${displayDate.getMonth() + 1}月`;
    const weekdayText = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][displayDate.getDay()];

    return (
        <Animated.View
            style={{
                ...StyleSheet.absoluteFillObject,
                zIndex: 100,
                top: 0,
                overflow: 'hidden',
                opacity: overlayAnim.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0, 1, 1],
                }),
                transform: [{
                    scale: overlayAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.01, 1],
                    }),
                }, {
                    translateY: overlayAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-screenHeight * 0.2, 0],
                    }),
                }],
            }}
        >
            {/* Background */}
            <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: ac.pageBg }} />

            {/* Header Area */}
            <View style={{
                paddingHorizontal: 20,
                paddingTop: insets.top + 8,
                paddingBottom: 6,
            }}>
                {/* Single Row: Date + View Toggle + Close */}
                <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                }}>
                    {/* Date display with day navigation arrows */}
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Bounceable
                            onPress={goToPrevDay}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            style={{ padding: 4, marginRight: 2 }}
                        >
                            <Ionicons name="chevron-back" size={18} color={ac.text3} />
                        </Bounceable>

                        <Text style={{
                            fontSize: 42,
                            fontWeight: '200',
                            color: ac.text1,
                            lineHeight: 46,
                            letterSpacing: -2,
                        }}>
                            {dayNum}
                        </Text>
                        <View style={{ marginLeft: 8 }}>
                            <Text style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: ac.text2,
                                letterSpacing: -0.2,
                            }}>
                                {monthText}
                            </Text>
                            <Text style={{
                                fontSize: 12,
                                fontWeight: '400',
                                color: ac.text3,
                                marginTop: 1,
                            }}>
                                {weekdayText}
                            </Text>
                        </View>

                        <Bounceable
                            onPress={goToNextDay}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                            style={{ padding: 4, marginLeft: 4 }}
                        >
                            <Ionicons name="chevron-forward" size={18} color={ac.text3} />
                        </Bounceable>
                    </View>

                    {/* Compact segmented control: 日 / 周 / 月 */}
                    <View style={{
                        flexDirection: 'row',
                        backgroundColor: ac.divider,
                        borderRadius: 8,
                        padding: 2,
                    }}>
                        {[
                            { key: 'calendar', label: '日' },
                            { key: 'week', label: '周' },
                            { key: 'month', label: '月' },
                        ].map((tab) => {
                            const isActive = actionSubView === tab.key;
                            return (
                                <Bounceable
                                    key={tab.key}
                                    onPress={() => onChangeSubView(tab.key)}
                                    style={{
                                        paddingHorizontal: 14,
                                        paddingVertical: 6,
                                        borderRadius: 8,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        backgroundColor: isActive ? ac.cardBg : 'transparent',
                                        shadowColor: isActive ? '#000' : 'transparent',
                                        shadowOffset: { width: 0, height: 1 },
                                        shadowOpacity: isActive ? 0.08 : 0,
                                        shadowRadius: 3,
                                        elevation: isActive ? 2 : 0,
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 13,
                                        fontWeight: isActive ? '600' : '400',
                                        color: isActive ? ac.text1 : ac.text3,
                                    }}>
                                        {tab.label}
                                    </Text>
                                </Bounceable>
                            );
                        })}
                    </View>

                    {/* Close button */}
                    <Bounceable
                        onPress={onClose}
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: 16,
                            backgroundColor: ac.divider,
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Ionicons name="close" size={18} color={ac.text2} />
                    </Bounceable>
                </View>
            </View>



            {/* Content */}
            <View style={{ flex: 1, backgroundColor: ac.pageBg }}>
                <ScheduleView
                    viewMode={actionSubView}
                    actionSubView={actionSubView}
                    onChangeSubView={onChangeSubView}
                    scheduleData={scheduleData}
                    onOpenCreateHabit={onOpenCreateHabit}
                    onOpenPlanDetail={onOpenPlanDetail}
                    onCreateAction={onCreateAction}
                    onEventTimeUpdate={onEventTimeUpdate}
                    onSwitchToAction={onClose}
                    navigation={navigation}
                    COLORS={COLORS}
                    selectedDate={selectedDate}
                    onDateChange={handleDateChange}
                />
            </View>
        </Animated.View>
    );
}
